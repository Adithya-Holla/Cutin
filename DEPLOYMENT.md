# URL Shortener - Production Deployment Guide

## Overview
This is a production-ready URL shortener service built with FastAPI, React, and PostgreSQL. It supports custom short codes, visit tracking, and is containerized with Docker.

## Features
- ✅ Custom short codes
- ✅ Visit count tracking  
- ✅ PostgreSQL database with connection pooling
- ✅ Rate limiting (30 requests/minute by default)
- ✅ Environment-based configuration
- ✅ Comprehensive logging
- ✅ Docker containerization
- ✅ Health checks
- ✅ CORS configuration
- ✅ Production-ready with Gunicorn

## Prerequisites
- Docker and Docker Compose (recommended)
- OR Python 3.11+, PostgreSQL, Node.js 18+ (for manual setup)

---

## Quick Start with Docker (Recommended)

### 1. Clone and Configure

```bash
cd url-shortener

# Copy environment file and edit with your values
cp .env.docker .env
```

### 2. Edit `.env` file

```env
POSTGRES_USER=urlshortener
POSTGRES_PASSWORD=your_secure_password_here
POSTGRES_DB=urlshortener

ENVIRONMENT=production
DEBUG=False
ALLOWED_ORIGINS=https://yourdomain.com
SHORT_URL_DOMAIN=https://cutin.link
RATE_LIMIT_PER_MINUTE=30
LOG_LEVEL=INFO
```

### 3. Start Services

```bash
# Start database and API
docker-compose up -d

# Check logs
docker-compose logs -f api

# Check health
curl http://localhost:8000/health
```

### 4. Stop Services

```bash
docker-compose down          # Stop services
docker-compose down -v       # Stop and remove volumes (deletes data!)
```

---

## Manual Production Setup

### 1. Database Setup

```bash
# Install PostgreSQL
# Create database
createdb urlshortener

# Create user
psql -c "CREATE USER urlshortener WITH PASSWORD 'your_password';"
psql -c "GRANT ALL PRIVILEGES ON DATABASE urlshortener TO urlshortener;"
```

### 2. Backend Setup

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Edit .env with your configuration

# Run with Gunicorn (production)
gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  --timeout 120 \
  --log-level info
```

### 3. Frontend Setup

```bash
cd cutin-frontend

# Install dependencies
npm install

# Create production build
npm run build

# Serve with a static file server
npx serve -s dist -p 3000
```

---

## Environment Variables

### Backend Configuration

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | `sqlite:///./urls.db` | Yes (prod) |
| `ENVIRONMENT` | Environment name | `production` | No |
| `DEBUG` | Enable debug mode | `False` | No |
| `ALLOWED_ORIGINS` | CORS allowed origins (comma-separated) | `http://localhost:5173` | Yes |
| `SHORT_URL_DOMAIN` | Domain for short URLs | `http://cutin.link` | Yes |
| `RATE_LIMIT_PER_MINUTE` | API rate limit | `30` | No |
| `LOG_LEVEL` | Logging level | `INFO` | No |
| `DATABASE_POOL_SIZE` | DB connection pool size | `5` | No |
| `DATABASE_MAX_OVERFLOW` | Max overflow connections | `10` | No |
| `SHORT_CODE_LENGTH` | Length of generated codes | `7` | No |

### Frontend Configuration

Update `cutin-frontend/src/api/urlShortener.ts`:

```typescript
const BASE_URL = import.meta.env.VITE_API_URL || 'https://api.yourdomain.com'
```

Create `cutin-frontend/.env.production`:

```env
VITE_API_URL=https://api.yourdomain.com
```

---

## Production Deployment Options

### Option 1: Docker on Cloud Platform

#### AWS ECS / Google Cloud Run / Azure Container Instances

1. Build and push Docker image:
```bash
docker build -t your-registry/url-shortener:latest .
docker push your-registry/url-shortener:latest
```

2. Deploy container with environment variables
3. Set up managed PostgreSQL (RDS, Cloud SQL, etc.)
4. Configure load balancer and domain

#### DigitalOcean App Platform / Render / Railway

1. Connect GitHub repository
2. Configure environment variables in dashboard
3. Deploy automatically on push

### Option 2: Traditional VPS (Ubuntu/Debian)

```bash
# Install requirements
sudo apt update
sudo apt install -y python3-pip python3-venv postgresql nginx

# Set up application (see Manual Setup above)

# Configure Nginx as reverse proxy
sudo nano /etc/nginx/sites-available/urlshortener

# Add configuration (see nginx.conf)

# Enable site
sudo ln -s /etc/nginx/sites-available/urlshortener /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Set up systemd service
sudo nano /etc/systemd/system/urlshortener.service
```

**systemd service file:**

```ini
[Unit]
Description=URL Shortener API
After=network.target postgresql.service

[Service]
Type=notify
User=www-data
WorkingDirectory=/opt/urlshortener
Environment="PATH=/opt/urlshortener/venv/bin"
ExecStart=/opt/urlshortener/venv/bin/gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 127.0.0.1:8000
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable urlshortener
sudo systemctl start urlshortener
```

### Option 3: Kubernetes

Use the provided Dockerfile and create Kubernetes manifests:

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: urlshortener
spec:
  replicas: 3
  selector:
    matchLabels:
      app: urlshortener
  template:
    metadata:
      labels:
        app: urlshortener
    spec:
      containers:
      - name: api
        image: your-registry/url-shortener:latest
        ports:
        - containerPort: 8000
        envFrom:
        - configMapRef:
            name: urlshortener-config
        - secretRef:
            name: urlshortener-secrets
```

---

## Domain Configuration

### DNS Setup for cutin.link

Point your domain to your server:

```
A     cutin.link      -> YOUR_SERVER_IP
CNAME www.cutin.link -> cutin.link
```

### SSL Certificate (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d cutin.link -d www.cutin.link
```

---

## Monitoring and Maintenance

### Health Checks

```bash
# API health
curl https://cutin.link/health

# Database connection
docker exec urlshortener_db pg_isready
```

### View Logs

```bash
# Docker
docker-compose logs -f api
docker-compose logs -f db

# Systemd
sudo journalctl -u urlshortener -f

# Application logs
tail -f /opt/urlshortener/app.log
```

### Database Backups

```bash
# Backup
docker exec urlshortener_db pg_dump -U urlshortener urlshortener > backup.sql

# Restore
docker exec -i urlshortener_db psql -U urlshortener urlshortener < backup.sql
```

### Monitoring Metrics

- Response times (Prometheus + Grafana)
- Error rates
- Database connection pool usage
- Rate limit violations
- Disk space for logs and database

---

## Security Checklist

- ✅ Use strong database passwords
- ✅ Enable HTTPS with valid SSL certificates
- ✅ Configure firewall (only ports 80, 443 open)
- ✅ Keep dependencies updated
- ✅ Set appropriate CORS origins
- ✅ Use environment variables for secrets
- ✅ Enable rate limiting
- ✅ Regular database backups
- ✅ Monitor logs for suspicious activity
- ✅ Disable API docs in production (`/docs`, `/redoc`)

---

## Performance Tuning

### Database

```sql
-- Add indexes for better performance
CREATE INDEX idx_short_code ON urls(short_code);
CREATE INDEX idx_created_at ON urls(created_at);
```

### Application

- Increase Gunicorn workers: `--workers (2 * CPU_cores + 1)`
- Tune connection pool: `DATABASE_POOL_SIZE=20`
- Enable caching for frequent lookups

### Nginx

- Enable gzip compression
- Configure caching headers
- Increase worker processes

---

## Scaling

### Horizontal Scaling

1. Deploy multiple API instances behind load balancer
2. Use managed PostgreSQL with read replicas
3. Add Redis for caching and rate limiting
4. Use CDN for static assets

### Vertical Scaling

1. Increase server resources
2. Optimize database with larger connection pool
3. Increase Gunicorn workers

---

## Troubleshooting

### API not starting

```bash
# Check logs
docker-compose logs api

# Common issues:
# - Database not ready: Wait for health check
# - Port conflict: Change port in docker-compose.yml
# - Missing env vars: Check .env file
```

### Database connection errors

```bash
# Check database is running
docker-compose ps db

# Test connection
docker exec -it urlshortener_db psql -U urlshortener
```

### High memory usage

- Reduce worker count
- Decrease database pool size
- Enable query logging to find slow queries

---

## API Endpoints

- `GET /` - Service status
- `GET /health` - Health check
- `POST /shorten` - Create short URL
- `GET /r/{code}` - Redirect to long URL
- `GET /stats/{code}` - Get URL statistics

---

## Support

For issues and questions:
1. Check logs first
2. Review environment variables
3. Verify database connectivity
4. Check CORS configuration

---

## License

[Add your license here]
