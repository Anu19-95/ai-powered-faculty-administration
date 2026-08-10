from fastapi import APIRouter, HTTPException
from schemas import BurnoutInput, BurnoutOutput
from services.ai_engine import AIEngineService

router = APIRouter(prefix="/predict-burnout", tags=["Burnout Prediction"])

@router.post("", response_model=BurnoutOutput)
async def predict_burnout(payload: BurnoutInput):
    try:
        return AIEngineService.predict_burnout(payload)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
