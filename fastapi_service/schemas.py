from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any

# 1. Workload Allocation
class WorkloadInput(BaseModel):
    experience: int = Field(..., description="Years of experience")
    subject_credits: int = Field(..., description="Subject credit hours")
    theory_hours: int = Field(..., description="Theory contact hours per week")
    lab_hours: int = Field(..., description="Lab contact hours per week")
    current_weekly_workload: int = Field(..., description="Current weekly teaching hours")
    department: str = Field(..., description="Department code")
    specialization: str = Field(..., description="Faculty specialization")

class RedistributionOption(BaseModel):
    faculty_id: str
    faculty_name: str
    current_workload: int
    new_workload: int
    reason: str

class WorkloadOutput(BaseModel):
    recommended_faculty_id: Optional[str] = None
    weekly_workload_score: float
    utilization_percentage: float
    workload_distribution: Dict[str, float]
    overload_warning: bool
    suggested_redistribution: List[RedistributionOption]

# 2. Burnout Prediction
class BurnoutInput(BaseModel):
    weekly_teaching_hours: int
    consecutive_working_days: int
    leave_history_count: int
    research_load: int # Active papers/projects
    administrative_duties: int # 1 = low, 5 = high
    attendance_rate: float # 0 to 100
    extra_classes_count: int

class BurnoutOutput(BaseModel):
    risk_level: str # LOW, MEDIUM, HIGH, CRITICAL
    burnout_score: float # 0 to 100
    risk_factors: List[str]
    recommendations: List[str]

# 3. Attrition Risk
class AttritionInput(BaseModel):
    years_of_service: int
    workload_hours: int
    performance_score: float # 0 to 100
    attendance_rate: float # 0 to 100
    leave_frequency: int
    research_activity_score: float # citations / publications index

class AttritionOutput(BaseModel):
    risk_percentage: float
    risk_level: str # LOW, MEDIUM, HIGH
    suggested_interventions: List[str]

# 4. Substitute Recommendation
class SubstituteRequest(BaseModel):
    faculty_id: str
    department_id: str
    subject_id: str
    subject_expertise: str
    day_of_week: str
    start_time: str
    end_time: str
    experience: int
    qualification: str

class SubstituteCandidate(BaseModel):
    faculty_profile_id: str
    faculty_name: str
    confidence_score: float
    reason_for_recommendation: str
    current_workload: int

class SubstituteResponse(BaseModel):
    recommended_substitute: SubstituteCandidate
    alternative_options: List[SubstituteCandidate]

# 5. Faculty Analytics
class AnalyticsInput(BaseModel):
    faculty_id: str
    teaching_performance: float # 0 to 100
    research_performance: float # 0 to 100
    attendance_score: float # 0 to 100
    peer_review_score: Optional[float] = 90.0

class AnalyticsOutput(BaseModel):
    efficiency_score: float
    teaching_performance: float
    research_performance: float
    attendance_score: float
    overall_performance: float
    department_comparison_percentile: float
    status_label: str # Top Performer / On Track / Needs Attention

class DepartmentComparison(BaseModel):
    department_code: str
    average_performance: float
    top_performers: List[str]
    needs_attention: List[str]

# 6. Training Recommendation
class TrainingInput(BaseModel):
    faculty_id: str
    specialization: str
    publications_count: int
    patents_count: int
    average_teaching_rating: float

class TrainingOutput(BaseModel):
    recommended_courses: List[str]
    suggested_collaborations: List[str]
    wellness_suggestions: List[str]
