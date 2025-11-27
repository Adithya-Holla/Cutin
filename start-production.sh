#!/bin/bash
# Production startup script for URL Shortener

set -e

echo "Starting URL Shortener in production mode..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "Error: .env file not found!"
    echo "Copy .env.example to .env and configure it first."
    exit 1
fi

# Load environment variables
export $(cat .env | xargs)

# Check database connection
echo "Checking database connection..."
python -c "from app.database import engine; engine.connect()" || {
    echo "Error: Cannot connect to database!"
    exit 1
}

# Run database migrations (if using Alembic)
# alembic upgrade head

echo "Starting Gunicorn server..."
exec gunicorn app.main:app \
    --workers "${WORKERS:-4}" \
    --worker-class uvicorn.workers.UvicornWorker \
    --bind "${HOST:-0.0.0.0}:${PORT:-8000}" \
    --timeout "${TIMEOUT:-120}" \
    --keep-alive 5 \
    --log-level "${LOG_LEVEL:-info}" \
    --access-logfile - \
    --error-logfile -
