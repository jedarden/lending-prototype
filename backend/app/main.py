from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os

app = FastAPI(
    title="Lending Portfolio Analysis Tool",
    description="Loan portfolio investment analysis with analytics, cash flow projections, and scenario analysis",
    version=os.getenv("APP_VERSION", "0.1.0"),
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "name": "Lending Portfolio Analysis Tool",
        "version": os.getenv("APP_VERSION", "0.1.0"),
        "status": "running",
        "endpoints": {
            "health": "/api/health",
            "analytics": "/api/analytics/summary (coming soon)",
            "cashflow": "/api/cashflow/project (coming soon)",
            "scenarios": "/api/scenarios/compare (coming soon)",
        },
    }


@app.get("/api/health")
async def health():
    return {"status": "healthy"}


@app.get("/api/analytics/summary")
async def analytics_summary():
    return JSONResponse(
        status_code=501,
        content={
            "status": "not_implemented",
            "message": "Portfolio analytics coming soon",
        },
    )


@app.get("/api/cashflow/project")
async def cashflow_project():
    return JSONResponse(
        status_code=501,
        content={
            "status": "not_implemented",
            "message": "Cash flow projection coming soon",
        },
    )


@app.get("/api/scenarios/compare")
async def scenarios_compare():
    return JSONResponse(
        status_code=501,
        content={
            "status": "not_implemented",
            "message": "Scenario analysis coming soon",
        },
    )
