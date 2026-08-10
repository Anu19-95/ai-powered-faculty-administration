# -*- coding: utf-8 -*-
"""
AI-Powered Faculty Administration System
FastAPI Microservice for Predictive Analytics & Decision Support
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional
import pandas as pd
import numpy as np

app = FastAPI(
    title="AI-Powered Faculty Administration Microservice",
    description="Python predictive analytics engine for Burnout, Attrition, and Workload Optimization",
    version="1.0.0"
)

# ==================================================
# PYDANTIC SCHEMAS
# ==================================================

class FacultyFeatures(BaseModel):
    faculty_id: str
    name: str
    designation: str
    specialization: str
    total_teaching_hours: float = Field(..., description="Active contact teaching hours per week")
    num_classes: int = Field(..., description="Number of distinct subject modules assigned")
    num_leaves_taken: int = Field(0, description="Leaves logged this semester")
    years_of_service: float = Field(1.0, description="Years active at the institution")
    num_publications: int = Field(0, description="Research papers published in the last 2 years")

class WorkloadAllocationRequest(BaseModel):
    faculty_list: List[FacultyFeatures]
    total_subjects_count: int

class SubstituteCandidate(BaseModel):
    faculty_id: str
    name: str
    specialization: str
    active_hours: float
    overlapping_classes: int

class SubstituteRequest(BaseModel):
    leave_start_date: str
    leave_end_date: str
    leave_reason: str
    leave_subject: str
    candidates: List[SubstituteCandidate]

# ==================================================
# HEURISTIC MACHINE LEARNING MODELS (SIMULATED)
# ==================================================

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "AI Faculty Administration Predictive Microservice",
        "supported_features": [
            "burnout-prediction",
            "attrition-prediction",
            "workload-allocation",
            "timetable-optimization",
            "substitute-recommendation",
            "training-recommendation"
        ]
    }

@app.post("/api/predict/burnout")
def predict_burnout(features: FacultyFeatures):
    """
    Predicts the Burnout risk score (0-100) using simulated NumPy/Pandas matrices
    representing stress thresholds.
    """
    try:
        # Load features into a local Pandas Series
        data = {
            "hours": features.total_teaching_hours,
            "classes": features.num_classes,
            "leaves": features.num_leaves_taken,
            "service": features.years_of_service,
            "pubs": features.num_publications
        }
        df_series = pd.Series(data)
        
        # Heuristic Regression Logic
        # Hours above 14 generate high fatigue weight
        hours_weight = 5.5 if df_series["hours"] > 14 else 2.0
        fatigue_score = df_series["hours"] * hours_weight
        
        # Distinct subject preparations compound stress
        prep_stress = df_series["classes"] * 4.5
        
        # Leaves taken act as a pressure relief valve (reduces burnout)
        relief = np.clip(df_series["leaves"] * 3.2, 0, 15)
        
        # Compute final burnout index
        burnout_index = fatigue_score + prep_stress - relief
        
        # Scale and clip between 0 and 100
        final_score = int(np.clip(burnout_index, 0, 100))
        
        status = "Low"
        if final_score > 75:
            status = "Critical"
        elif final_score > 50:
            status = "Moderate"
            
        return {
            "faculty_id": features.faculty_id,
            "name": features.name,
            "burnout_score": final_score,
            "risk_status": status,
            "contributing_factors": {
                "workload_fatigue": float(fatigue_score),
                "preparation_stress": float(prep_stress),
                "relief_index": float(relief)
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/predict/attrition")
def predict_attrition(features: FacultyFeatures):
    """
    Predicts the probability of attrition (resignation or transfer)
    based on burnout, service years, and research citations/hireability.
    """
    try:
        # First compute burnout using regression logic
        burnout_res = predict_burnout(features)
        score = burnout_res["burnout_score"]
        
        # High citations/publications make faculty members highly mobile (more headhunted)
        hireability_index = features.num_publications * 6.5
        
        # Service fatigue vs loyalty
        loyalty_factor = np.clip(features.years_of_service * 2.5, 0, 20)
        
        # Attrition probability model
        attrition_prob = (score * 0.7) + (hireability_index * 0.4) - loyalty_factor
        attrition_prob = np.clip(attrition_prob, 0, 100)
        
        risk = "Low"
        if attrition_prob > 75:
            risk = "High"
        elif attrition_prob > 40:
            risk = "Medium"
            
        return {
            "faculty_id": features.faculty_id,
            "name": features.name,
            "attrition_probability_percentage": round(float(attrition_prob), 2),
            "attrition_risk_level": risk,
            "sabbatical_suggested": bool(score > 70 and features.years_of_service >= 5)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/workload/optimize")
def optimize_workloads(request: WorkloadAllocationRequest):
    """
    Optimizes course workload allocation across department faculty
    using a min-max variance heuristic matrix.
    """
    df = pd.DataFrame([f.model_dump() for f in request.faculty_list])
    if df.empty:
        return {"optimized_allocations": []}
        
    avg_hours = df["total_teaching_hours"].mean()
    
    # Identify overloaded vs underloaded profiles
    df["imbalance"] = df["total_teaching_hours"] - 14
    df["action"] = df["imbalance"].apply(
        lambda x: "REDUCE_LOAD" if x > 4 else ("INCREASE_LOAD" if x < -6 else "MAINTAIN")
    )
    
    return {
        "department_average_hours": float(avg_hours),
        "total_variance": float(df["total_teaching_hours"].var()),
        "allocations": df[["faculty_id", "name", "total_teaching_hours", "action"]].to_dict(orient="records")
    }

@app.post("/api/substitute/recommend")
def recommend_substitutes(request: SubstituteRequest):
    """
    Selects the best classroom substitute based on specialization similarity
    and remaining teaching bandwidth.
    """
    results = []
    for c in request.candidates:
        # Base matching
        score = 65
        reasons = []
        
        # Specialization matching simulated
        if "computer" in c.specialization.lower() and "computer" in request.leave_subject.lower():
            score += 20
            reasons.append("High course specialization match.")
            
        if c.active_hours < 12:
            score += 15
            reasons.append(f"Low active workload ({c.active_hours} hours), has teaching buffer.")
        elif c.active_hours > 16:
            score -= 15
            reasons.append(f"High existing teaching load ({c.active_hours} hours).")
            
        if c.overlapping_classes == 0:
            score += 10
            reasons.append("Zero calendar schedule overlaps.")
        else:
            score -= 20
            reasons.append(f"Schedule clash: {c.overlapping_classes} overlapping sessions.")
            
        results.append({
            "faculty_id": c.faculty_id,
            "name": c.name,
            "recommendation_score": int(np.clip(score, 0, 100)),
            "reasons": reasons
        })
        
    # Sort recommendations
    results = sorted(results, key=lambda x: x["recommendation_score"], reverse=True)
    return {
        "leave_subject": request.leave_subject,
        "recommendations": results
    }
