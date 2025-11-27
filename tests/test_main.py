import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import Base, get_db

# Create a test database in memory
SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_urls.db"

engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    """Override the database dependency for testing"""
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


# Override the dependency
app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_database():
    """Create tables before each test and drop them after"""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def test_health_check():
    """Test the health check endpoint"""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_root_endpoint():
    """Test the root endpoint"""
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_shorten_and_redirect_flow():
    """Test the complete flow: shorten URL and redirect"""
    # Step 1: Create a shortened URL
    response = client.post(
        "/shorten",
        json={"long_url": "https://www.example.com/very/long/url"}
    )
    
    assert response.status_code == 200
    data = response.json()
    
    # Assert response contains required fields
    assert "short_code" in data
    assert "long_url" in data
    assert data["long_url"] == "https://www.example.com/very/long/url"
    assert "id" in data
    assert "created_at" in data
    assert data["visit_count"] == 0
    
    short_code = data["short_code"]
    
    # Step 2: Test redirect
    redirect_response = client.get(f"/r/{short_code}", follow_redirects=False)
    
    # Assert it's a redirect (307 or 302)
    assert redirect_response.status_code in [307, 302]
    assert redirect_response.headers["location"] == "https://www.example.com/very/long/url"


def test_stats_endpoint():
    """Test the stats endpoint after creating and accessing a URL"""
    # Create a shortened URL
    response = client.post(
        "/shorten",
        json={"long_url": "https://www.google.com"}
    )
    
    assert response.status_code == 200
    short_code = response.json()["short_code"]
    
    # Access the URL to increment visit count
    client.get(f"/r/{short_code}", follow_redirects=False)
    
    # Check stats
    stats_response = client.get(f"/stats/{short_code}")
    assert stats_response.status_code == 200
    
    stats_data = stats_response.json()
    assert stats_data["short_code"] == short_code
    assert stats_data["visit_count"] >= 1
    assert stats_data["long_url"] == "https://www.google.com"


def test_custom_code():
    """Test creating a URL with a custom short code"""
    response = client.post(
        "/shorten",
        json={
            "long_url": "https://www.example.com",
            "custom_code": "mycustom"
        }
    )
    
    assert response.status_code == 200
    data = response.json()
    assert data["short_code"] == "mycustom"


def test_duplicate_custom_code():
    """Test that duplicate custom codes are rejected"""
    # Create first URL with custom code
    client.post(
        "/shorten",
        json={
            "long_url": "https://www.example.com",
            "custom_code": "duplicate"
        }
    )
    
    # Try to create second URL with same custom code
    response = client.post(
        "/shorten",
        json={
            "long_url": "https://www.another-example.com",
            "custom_code": "duplicate"
        }
    )
    
    assert response.status_code == 400
    assert "already taken" in response.json()["detail"].lower()


def test_url_not_found():
    """Test accessing a non-existent short code"""
    response = client.get("/r/nonexistent", follow_redirects=False)
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_stats_not_found():
    """Test getting stats for a non-existent short code"""
    response = client.get("/stats/nonexistent")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()


def test_url_normalization():
    """Test that URLs without scheme are normalized"""
    response = client.post(
        "/shorten",
        json={"long_url": "www.example.com"}
    )
    
    assert response.status_code == 200
    data = response.json()
    # Should have https:// prefix added
    assert data["long_url"] == "https://www.example.com"
