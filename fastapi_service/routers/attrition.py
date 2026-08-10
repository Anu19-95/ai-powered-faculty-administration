from fastapi import APIRouter, HTTPException
from schemas import AttritionInput, AttritionOutput
from services.ai_engine import AIEngineService

router = APIRouter(prefix="/predict-attrition", tags=["Attrition Analysis"])

@router.post("", response_model=AttritionOutput)
async def predict_attrition(payload: AttritionInput):
    try:
        return AIEngineService.predict_attrition(payload)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
