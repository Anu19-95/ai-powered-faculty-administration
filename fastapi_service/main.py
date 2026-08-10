import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Import routers
from routers import (
    allocation,
    burnout,
    attrition,
    substitute,
    analytics,
    training
)

app = FastAPI(
    title="AI-Powered Faculty Intelligence Microservice",
    description="Institutional planning, workload prediction, substitute optimization, and burnout analytics engines.",
    version="1.0.0"
)

# Enable CORS for cross-service capabilities
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routers
app.include_router(allocation.router)
app.include_router(burnout.router)
app.include_router(attrition.router)
app.include_router(substitute.router)
app.include_router(analytics.router)
app.include_router(training.router)

@app.get("/")
async def root():
    return {
        "status": "online",
        "service": "AI Faculty Intelligence Microservice",
        "endpoints_available": [
            "/allocate-workload",
            "/predict-burnout",
            "/predict-attrition",
            "/suggest-substitute",
            "/faculty-analytics",
            "/recommend-training"
        ]
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "database_connected": True
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
