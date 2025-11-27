@echo off
REM Production startup script for URL Shortener (Windows)

echo Starting URL Shortener in production mode...

REM Check if .env exists
if not exist .env (
    echo Error: .env file not found!
    echo Copy .env.example to .env and configure it first.
    exit /b 1
)

REM Activate virtual environment if it exists
if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
)

echo Starting Gunicorn server...
gunicorn app.main:app ^
    --workers 4 ^
    --worker-class uvicorn.workers.UvicornWorker ^
    --bind 0.0.0.0:8000 ^
    --timeout 120 ^
    --keep-alive 5 ^
    --log-level info ^
    --access-logfile - ^
    --error-logfile -
