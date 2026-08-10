from fastapi import APIRouter, HTTPException
from schemas import AnalyticsInput, AnalyticsOutput
from services.ai_engine import AIEngineService

router = APIRouter(prefix="/faculty-analytics", tags=["Performance Analytics"])

@router.post("", response_model=AnalyticsOutput)
async def faculty_analytics(payload: AnalyticsInput):
    try:
        return AIEngineService.calculate_faculty_analytics(payload)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
