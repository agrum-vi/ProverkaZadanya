from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import get_engine, Base
from app.routers import auth, assignments, submissions, groups, analytics, execute, ai

# Register models (import all models so SQLAlchemy knows about them)
import app.models.user
import app.models.group
import app.models.assignment
import app.models.submission


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create database tables
    Base.metadata.create_all(bind=get_engine())
    yield
    # Shutdown: cleanup if needed
    pass


application = FastAPI(title="Platform for DZ API", version="1.0.0", lifespan=lifespan)

application.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

application.include_router(auth.router)
application.include_router(assignments.router)
application.include_router(submissions.router)
application.include_router(groups.router)
application.include_router(analytics.router)
application.include_router(execute.router)


@application.get("/")
async def root():
    return {"message": "Platform for DZ API is running"}


@application.get("/health")
async def health_check():
    return {"status": "healthy"}
