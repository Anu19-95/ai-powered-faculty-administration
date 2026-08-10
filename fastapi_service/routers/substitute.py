from fastapi import APIRouter, HTTPException
from schemas import SubstituteRequest, SubstituteResponse
from services.ai_engine import AIEngineService

router = APIRouter(prefix="/suggest-substitute", tags=["Substitute Matching"])

@router.post("", response_model=SubstituteResponse)
async def suggest_substitute(payload: SubstituteRequest):
    try:
        return AIEngineService.recommend_substitute(payload)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
