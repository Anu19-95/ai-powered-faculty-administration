from fastapi import APIRouter, HTTPException
from schemas import TrainingInput, TrainingOutput
from services.ai_engine import AIEngineService

router = APIRouter(prefix="/recommend-training", tags=["Professional Training"])

@router.post("", response_model=TrainingOutput)
async def recommend_training(payload: TrainingInput):
    try:
        return AIEngineService.recommend_training(payload)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
