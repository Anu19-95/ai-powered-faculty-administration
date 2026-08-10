from fastapi import APIRouter, HTTPException
from schemas import WorkloadInput, WorkloadOutput
from services.ai_engine import AIEngineService

router = APIRouter(prefix="/allocate-workload", tags=["Workload Allocation"])

@router.post("", response_model=WorkloadOutput)
async def allocate_workload(payload: WorkloadInput):
    try:
        return AIEngineService.calculate_workload_score(payload)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
