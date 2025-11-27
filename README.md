# URL Shortener Service

A production-ready URL shortener service built with FastAPI, React, and PostgreSQL. Features custom short codes, visit tracking, rate limiting, and Docker deployment.

## Features

- ✨ Shorten long URLs to compact codes with "cutin" prefix
- 🎯 Optional custom short codes
- 📊 Visit count tracking and statistics
- 🔒 Rate limiting (configurable, default 30 req/min)
- 🐳 Docker & Docker Compose support
- 🔐 Environment-based configuration
- 📝 Comprehensive logging
- 🚀 Production-ready with Gunicorn
- 💾 PostgreSQL support with connection pooling
- 🌐 React frontend with TypeScript
- ✅ Comprehensive test suite

## Tech Stack

### Backend
- **FastAPI**: Modern, fast web framework for building APIs
- **PostgreSQL/SQLite**: Flexible database support
- **SQLAlchemy**: SQL toolkit and ORM with connection pooling
- **Pydantic**: Data validation using Python type annotations
- **Gunicorn + Uvicorn**: Production ASGI server
- **Pytest**: Testing framework

### Frontend
- **React 19**: Modern UI library
- **TypeScript**: Type-safe JavaScript
- **Vite**: Fast build tool
- **Axios**: HTTP client

## Quick Start (Development)

### Prerequisites

- Python 3.11+
- Node.js 18+
- Docker & Docker Compose (optional)

### Option 1: Docker (Recommended)

```bash
# Clone repository
cd url-shortener

# Copy environment file
cp .env.docker .env

# Edit .env with your configuration

# Start services
docker-compose up -d

# Check health
curl http://localhost:8000/health
```

### Option 2: Manual Setup

#### Backend Setup

1. Create and activate a virtual environment:
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Linux/Mac
python -m venv venv
source venv/bin/activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Create `.env` file:
```bash
cp .env.example .env
# Edit .env with your settings
```

4. Run development server:
```bash
uvicorn app.main:app --reload
```

#### Frontend Setup

```bash
cd cutin-frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local

# Start development server
npm run dev
```

## Running the Application

Start the server with uvicorn:
```bash
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`

### Interactive API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check

**GET /**
```bash
curl http://localhost:8000/
```

Response:
```json
{
  "status": "ok"
}
```

**GET /health**
```bash
curl http://localhost:8000/health
```

Response:
```json
{
  "status": "healthy"
}
```

### Create Short URL

**POST /shorten**

Create a shortened URL with an auto-generated code:
```bash
curl -X POST http://localhost:8000/shorten \
  -H "Content-Type: application/json" \
  -d '{"long_url": "https://www.example.com/very/long/url/path"}'
```

Create a shortened URL with a custom code:
```bash
curl -X POST http://localhost:8000/shorten \
  -H "Content-Type: application/json" \
  -d '{"long_url": "https://www.example.com", "custom_code": "mylink"}'
```

Response:
```json
{
  "id": 1,
  "short_code": "abc123X",
  "long_url": "https://www.example.com/very/long/url/path",
  "created_at": "2025-11-21T10:30:00.123456",
  "visit_count": 0
}
```

### Redirect to Original URL

**GET /r/{short_code}**

Access the shortened URL to be redirected:
```bash
curl -L http://localhost:8000/r/abc123X
```

This will redirect (HTTP 307) to the original long URL and increment the visit count.

### Get URL Statistics

**GET /stats/{short_code}**

Retrieve statistics for a shortened URL:
```bash
curl http://localhost:8000/stats/abc123X
```

Response:
```json
{
  "id": 1,
  "short_code": "abc123X",
  "long_url": "https://www.example.com/very/long/url/path",
  "created_at": "2025-11-21T10:30:00.123456",
  "visit_count": 42
}
```

## Running Tests

Execute the test suite with pytest:
```bash
pytest tests/
```

Run with coverage:
```bash
pytest tests/ --cov=app
```

## Design Overview

### Database Schema

The application uses a single `urls` table with the following structure:

| Column | Type | Description |
|--------|------|-------------|
| `id` | Integer | Primary key, auto-increment |
| `short_code` | String | Unique short code (indexed) |
| `long_url` | String | Original URL |
| `created_at` | DateTime | Timestamp of creation (UTC) |
| `visit_count` | Integer | Number of times the short URL was accessed |

### Short Code Generation

Short codes are generated using a random combination of:
- Uppercase letters (A-Z): 26 characters
- Lowercase letters (a-z): 26 characters  
- Digits (0-9): 10 characters

**Total possible characters**: 62

With a default length of **7 characters**, this provides:
- **62^7 = 3.5 trillion** possible combinations
- Collision probability is extremely low for typical use cases
- If a collision occurs, the system generates a new code automatically
- Custom codes are checked for uniqueness before creation

### Rate Limiting

The service implements a simple **in-memory rate limiter** with the following characteristics:

**Configuration**:
- Default limit: 30 requests per minute per IP address
- Time window: 60 seconds (sliding window)

**How it works**:
1. Tracks requests per client IP in a dictionary
2. Stores request count and window start time for each IP
3. Resets counter after 60 seconds
4. Returns HTTP 429 (Too Many Requests) when limit exceeded
5. Applied to the `/shorten` endpoint to prevent abuse

**Note**: This is an in-memory implementation suitable for single-server deployments. Data is lost on server restart.

### URL Normalization

URLs without a scheme (http:// or https://) are automatically prefixed with `https://` to ensure proper redirection.

## Project Structure

```
url-shortener/
├── app/
│   ├── __init__.py
│   ├── main.py          # FastAPI app and endpoints
│   ├── database.py      # Database configuration
│   ├── models.py        # SQLAlchemy models
│   ├── schemas.py       # Pydantic schemas
│   ├── crud.py          # Database operations
│   └── utils.py         # Helper functions
├── tests/
│   └── test_main.py     # Test suite
├── requirements.txt     # Python dependencies
└── README.md           # This file
```

## Limitations and Future Work

### Current Limitations

1. **In-Memory Rate Limiting**: Rate limits reset when the server restarts and don't work across multiple server instances
2. **Single Database File**: SQLite is not ideal for high-concurrency scenarios
3. **No Authentication**: Anyone can create short URLs
4. **No URL Validation**: Limited validation of input URLs
5. **No Expiration**: Short URLs never expire
6. **No Analytics**: Only basic visit count tracking

### Future Enhancements

**Short-term improvements**:
- [ ] Add URL validation and sanitization
- [ ] Implement URL expiration dates
- [ ] Add bulk URL shortening
- [ ] Support for QR code generation
- [ ] Enhanced analytics (referrers, geographic data, timestamps)

**Medium-term improvements**:
- [ ] User authentication and API keys
- [ ] Per-user URL management dashboard
- [ ] Redis-based rate limiting for distributed systems
- [ ] PostgreSQL support for production use
- [ ] URL preview before redirect
- [ ] Custom domains support

**Long-term improvements**:
- [ ] Admin panel with statistics dashboard
- [ ] A/B testing for URLs
- [ ] Link rotation and load balancing
- [ ] Malicious URL detection and blocking
- [ ] CDN integration for global performance
- [ ] Blockchain-based immutable short URLs

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is provided as-is for educational and demonstration purposes.

## Acknowledgments

Built with FastAPI, inspired by services like bit.ly and TinyURL.
