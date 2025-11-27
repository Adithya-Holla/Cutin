from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from sqlalchemy.orm import Session
from app.database import engine, get_db, Base
from app.schemas import URLCreate, URLInfo
from app import crud
from app.utils import strip_prefix, PREFIX
from app.config import settings
from datetime import datetime, timedelta
from typing import Dict
import logging
import qrcode
from io import BytesIO

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.log_level.upper()),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('app.log') if settings.environment == 'production' else logging.NullHandler()
    ]
)
logger = logging.getLogger(__name__)

# Create database tables
try:
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created successfully")
except Exception as e:
    logger.error(f"Failed to create database tables: {e}")
    raise

app = FastAPI(
    title=settings.app_name,
    debug=settings.debug,
    docs_url="/docs" if settings.environment != "production" else None,
    redoc_url="/redoc" if settings.environment != "production" else None
)

# Configure CORS with environment-based origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# In-memory rate limiter
class RateLimiter:
    """Simple in-memory rate limiter for demonstration purposes."""
    
    def __init__(self, requests_per_minute: int = 30):
        self.requests_per_minute = requests_per_minute
        self.client_requests: Dict[str, Dict] = {}
    
    def check_rate_limit(self, client_ip: str) -> None:
        """
        Check if a client has exceeded the rate limit.
        
        Args:
            client_ip: The IP address of the client
        
        Raises:
            HTTPException: If rate limit is exceeded
        """
        now = datetime.utcnow()
        
        if client_ip not in self.client_requests:
            # First request from this IP
            self.client_requests[client_ip] = {
                "count": 1,
                "window_start": now
            }
            return
        
        client_data = self.client_requests[client_ip]
        window_start = client_data["window_start"]
        time_elapsed = (now - window_start).total_seconds()
        
        # Reset window if more than 60 seconds have passed
        if time_elapsed > 60:
            self.client_requests[client_ip] = {
                "count": 1,
                "window_start": now
            }
            return
        
        # Check if limit exceeded
        if client_data["count"] >= self.requests_per_minute:
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded. Maximum {self.requests_per_minute} requests per minute."
            )
        
        # Increment count
        client_data["count"] += 1


# Create rate limiter instance with config
rate_limiter = RateLimiter(requests_per_minute=settings.rate_limit_per_minute)


async def rate_limit_dependency(request: Request):
    """
    FastAPI dependency for rate limiting.
    
    Args:
        request: FastAPI request object to extract client IP
    
    Raises:
        HTTPException: If rate limit is exceeded
    """
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check_rate_limit(client_ip)



@app.get("/")
async def root():
    """Root endpoint"""
    logger.info("Root endpoint accessed")
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.environment
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


@app.post("/shorten", response_model=URLInfo, dependencies=[Depends(rate_limit_dependency)])
async def shorten_url(url_data: URLCreate, request: Request, db: Session = Depends(get_db)):
    """
    Create a shortened URL.
    
    Args:
        url_data: The URL creation data (long_url and optional custom_code)
        request: FastAPI request object for building full URLs
        db: Database session
    
    Returns:
        URLInfo with the created short URL details and full short_url
    
    Raises:
        HTTPException: If custom code is already taken
    """
    try:
        db_url = crud.create_short_url(
            db=db,
            long_url=url_data.long_url,
            custom_code=url_data.custom_code
        )
        
        # Build the short URL using configured domain
        short_url = f"{settings.short_url_domain}/{db_url.short_code}"
        
        # Create response with the short URL included
        response = URLInfo.model_validate(db_url)
        response.short_url = short_url
        
        logger.info(f"Created short URL: {db_url.short_code} -> {url_data.long_url}")
        return response
    except ValueError as e:
        logger.warning(f"Failed to create short URL: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Unexpected error creating short URL: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/r/{short_code}")
async def redirect_to_long_url(short_code: str, db: Session = Depends(get_db)):
    """
    Redirect to the original long URL.
    
    Accepts codes with or without the 'cutin' prefix.
    Examples: /r/cutinq7dh92 or /r/q7dh92 both work.
    
    Args:
        short_code: The short code to look up (with or without prefix)
        db: Database session
    
    Returns:
        RedirectResponse to the original URL
    
    Raises:
        HTTPException: If short code not found
    """
    # Normalize the code: strip prefix and add it back for DB lookup
    normalized_code = strip_prefix(short_code)
    full_code = f"{PREFIX}{normalized_code}"
    
    db_url = crud.get_url_by_code(db, full_code)
    
    if not db_url:
        logger.warning(f"Short code not found: {short_code}")
        raise HTTPException(status_code=404, detail="Short URL not found")
    
    # Increment visit count
    crud.increment_visit_count(db, full_code)
    logger.info(f"Redirecting {short_code} -> {db_url.long_url}")
    
    return RedirectResponse(url=db_url.long_url)


@app.get("/stats/{short_code}", response_model=URLInfo)
async def get_url_stats(short_code: str, db: Session = Depends(get_db)):
    """
    Get statistics for a shortened URL.
    
    Args:
        short_code: The short code to look up
        db: Database session
    
    Returns:
        URLInfo with the URL details and statistics
    
    Raises:
        HTTPException: If short code not found
    """
    db_url = crud.get_url_by_code(db, short_code)
    
    if not db_url:
        logger.warning(f"Stats requested for non-existent code: {short_code}")
        raise HTTPException(status_code=404, detail="Short URL not found")
    
    logger.info(f"Stats retrieved for: {short_code}")
    return db_url


@app.get("/api/qr/{short_code}")
async def generate_qr_code(short_code: str, db: Session = Depends(get_db)):
    """
    Generate a QR code for a shortened URL.
    
    Args:
        short_code: The short code to generate QR code for (with or without prefix)
        db: Database session
    
    Returns:
        StreamingResponse with PNG image of QR code
    
    Raises:
        HTTPException: If short code not found
    """
    # Normalize the code
    normalized_code = strip_prefix(short_code)
    full_code = f"{PREFIX}{normalized_code}"
    
    db_url = crud.get_url_by_code(db, full_code)
    
    if not db_url:
        logger.warning(f"Short code not found for QR generation: {short_code}")
        raise HTTPException(status_code=404, detail="Short URL not found")
    
    # Build the short URL
    short_url = f"{settings.short_url_domain}/{db_url.short_code}"
    
    # Generate QR code
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(short_url)
    qr.make(fit=True)
    
    # Create image
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Save to bytes buffer
    buf = BytesIO()
    img.save(buf, format='PNG')
    buf.seek(0)
    
    logger.info(f"Generated QR code for: {short_code}")
    
    return StreamingResponse(buf, media_type="image/png")


# Catch-all route for short codes directly at root (e.g., /cutiny2mYE3P)
# This must be the last route to avoid conflicts with other endpoints
@app.get("/{short_code}")
async def redirect_short_code(short_code: str, db: Session = Depends(get_db)):
    """
    Redirect to the original long URL using short code at root path.
    
    This allows URLs like http://domain.com/cutiny2mYE3P to work.
    Accepts codes with or without the 'cutin' prefix.
    
    Args:
        short_code: The short code to look up (with or without prefix)
        db: Database session
    
    Returns:
        RedirectResponse to the original URL
    
    Raises:
        HTTPException: If short code not found
    """
    # Normalize the code: strip prefix and add it back for DB lookup
    normalized_code = strip_prefix(short_code)
    full_code = f"{PREFIX}{normalized_code}"
    
    db_url = crud.get_url_by_code(db, full_code)
    
    if not db_url:
        logger.warning(f"Short code not found: {short_code}")
        raise HTTPException(status_code=404, detail="Short URL not found")
    
    # Increment visit count
    crud.increment_visit_count(db, full_code)
    logger.info(f"Redirecting {short_code} -> {db_url.long_url}")
    
    return RedirectResponse(url=db_url.long_url)
