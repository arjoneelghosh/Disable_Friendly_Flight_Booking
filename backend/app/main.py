from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routes import auth_routes, chat_routes, flight_routes, trip_routes, asl_routes
from app.config import settings
import logging
import time

# Configure logging
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create database tables
logger.info("Creating database tables...")
Base.metadata.create_all(bind=engine)
logger.info("Database tables created successfully")

app = FastAPI(
    title="FlightFinder AI",
    description="AI-powered accessible flight booking system",
    version="1.0.0"
)

# Add request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    print(f"\n{'='*60}")
    print(f">>> {request.method} {request.url.path}")
    logger.info(f">>> {request.method} {request.url.path}")
    
    # Log headers (hide sensitive data)
    auth_header = request.headers.get("authorization", "None")
    if auth_header != "None":
        print(f"Authorization: Bearer {auth_header[7:37]}...")
        logger.debug(f"Authorization: Bearer {auth_header[7:27]}...")
    
    try:
        response = await call_next(request)
        process_time = time.time() - start_time
        print(f"<<< Status: {response.status_code} - Time: {process_time:.2f}s")
        print(f"{'='*60}\n")
        logger.info(f"<<< {request.method} {request.url.path} - Status: {response.status_code} - Time: {process_time:.2f}s")
        return response
    except Exception as e:
        print(f"!!! EXCEPTION: {str(e)}")
        print(f"{'='*60}\n")
        logger.error(f"!!! Exception in {request.method} {request.url.path}: {str(e)}", exc_info=True)
        raise

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_routes.router)
app.include_router(chat_routes.router)
app.include_router(flight_routes.router)
app.include_router(trip_routes.router)
app.include_router(asl_routes.router)

@app.get("/")
async def root():
    return {
        "message": "FlightFinder AI API",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=settings.backend_port)
