from sqlalchemy.orm import Session
from typing import Optional
from app.models import URL
from app.utils import generate_short_code, normalize_url, PREFIX


def get_url_by_code(db: Session, short_code: str) -> Optional[URL]:
    """
    Query the database for a URL by its short_code.
    
    Args:
        db: Database session
        short_code: The short code to search for
    
    Returns:
        The URL object if found, None otherwise
    """
    return db.query(URL).filter(URL.short_code == short_code).first()


def create_short_url(db: Session, long_url: str, custom_code: Optional[str] = None) -> URL:
    """
    Create a new short URL in the database.
    
    Args:
        db: Database session
        long_url: The original long URL to shorten
        custom_code: Optional custom short code (will be prefixed with 'cutin' if not already)
    
    Returns:
        The created URL object
    
    Raises:
        ValueError: If the custom_code is already taken
    """
    # Normalize the URL
    normalized_url = normalize_url(long_url)
    
    # Handle custom code
    if custom_code:
        # Add prefix to custom code if not already present
        if not custom_code.startswith(PREFIX):
            custom_code = f"{PREFIX}{custom_code}"
        
        # Check if custom code is already taken
        existing = get_url_by_code(db, custom_code)
        if existing:
            raise ValueError(f"Custom code '{custom_code}' is already taken")
        short_code = custom_code
    else:
        # Generate a unique short code (already includes prefix)
        while True:
            short_code = generate_short_code()
            if not get_url_by_code(db, short_code):
                break
    
    # Create the URL object (short_code is always fully prefixed)
    db_url = URL(
        short_code=short_code,
        long_url=normalized_url,
        visit_count=0
    )
    
    db.add(db_url)
    db.commit()
    db.refresh(db_url)
    
    return db_url


def increment_visit_count(db: Session, short_code: str) -> Optional[URL]:
    """
    Increment the visit count for a URL.
    
    Args:
        db: Database session
        short_code: The short code of the URL to increment
    
    Returns:
        The updated URL object if found, None otherwise
    """
    db_url = get_url_by_code(db, short_code)
    
    if db_url:
        db_url.visit_count += 1
        db.commit()
        db.refresh(db_url)
    
    return db_url
