from typing import List, Dict, Any, Optional
from schemas import (
    WorkloadInput, WorkloadOutput, RedistributionOption,
    BurnoutInput, BurnoutOutput,
    AttritionInput, AttritionOutput,
    SubstituteRequest, SubstituteResponse, SubstituteCandidate,
    AnalyticsInput, AnalyticsOutput,
    TrainingInput, TrainingOutput
)

class AIEngineService:
    @staticmethod
    def calculate_workload_score(data: WorkloadInput) -> WorkloadOutput:
        # Base Hours
        total_hours = data.theory_hours + data.lab_hours + data.current_weekly_workload
        utilization_rate = (total_hours / 16.0) * 100.0 # Standard load is 16 hours/week
        
        # Workload Score based on experience and credit load
        workload_score = total_hours * 5.0
        if data.experience > 10:
            # More experienced faculty can sustain higher core hours but gets high score early
            workload_score *= 0.9
        
        overload_warning = total_hours > 18
        
        # Mock redistribution options
        redistributions = []
        if overload_warning:
            redistributions.append(RedistributionOption(
                faculty_id="prof-hopper",
                faculty_name="Prof. Grace Hopper",
                current_workload=9,
                new_workload=13,
                reason="Has 7 hours of teaching bandwidth below institutional maximum."
            ))
            redistributions.append(RedistributionOption(
                faculty_id="prof-feynman",
                faculty_name="Prof. Richard Feynman",
                current_workload=6,
                new_workload=10,
                reason="Excellent physics/computing lab integration compatibility."
            ))

        distribution = {
            "theory": float(data.theory_hours),
            "lab": float(data.lab_hours),
            "research": float(data.subject_credits * 1.5),
            "admin": 2.0 if data.experience > 8 else 0.5
        }

        return WorkloadOutput(
            recommended_faculty_id="prof-hopper" if overload_warning else None,
            weekly_workload_score=min(100.0, workload_score),
            utilization_percentage=round(utilization_rate, 2),
            workload_distribution=distribution,
            overload_warning=overload_warning,
            suggested_redistribution=redistributions
        )

    @staticmethod
    def predict_burnout(data: BurnoutInput) -> BurnoutOutput:
        score = 25.0 # Base burnout
        
        # Workload contribution
        score += data.weekly_teaching_hours * 2.5
        
        # Consecutive working days (high stress driver)
        if data.consecutive_working_days >= 5:
            score += 15.0
            
        # Leave history (fewer leaves -> high burnout)
        if data.leave_history_count == 0:
            score += 10.0
        else:
            score -= min(data.leave_history_count * 2.5, 12.0)
            
        # Extra duties
        score += data.research_load * 3.0
        score += data.administrative_duties * 4.0
        score += data.extra_classes_count * 5.0
        
        # Attendance impact (low attendance might mean burnout already impacting physical state)
        if data.attendance_rate < 90:
            score += 8.0
            
        score = max(0.0, min(100.0, score))
        
        # Risk level mapping
        if score >= 85:
            risk = "CRITICAL"
        elif score >= 65:
            risk = "HIGH"
        elif score >= 40:
            risk = "MEDIUM"
        else:
            risk = "LOW"
            
        # Risk factors identification
        factors = []
        if data.weekly_teaching_hours > 16:
            factors.append("Weekly teaching hours exceed 16 hours.")
        if data.consecutive_working_days >= 5:
            factors.append("High consecutive working days without rest interval.")
        if data.leave_history_count == 0:
            factors.append("Deferred sabbatical and rest leaves.")
        if data.administrative_duties >= 4:
            factors.append("Heavy administrative burden on top of academic load.")
            
        # Recommendations
        recs = []
        if risk in ["CRITICAL", "HIGH"]:
            recs.append("Recommend immediate 3-day wellness rest leave.")
            recs.append("Appoint student assistant for grading and lab operations.")
            recs.append("Reallocate non-theory sessions (labs) to underutilized staff.")
        elif risk == "MEDIUM":
            recs.append("Limit extra class allocations in upcoming schedule cycles.")
            recs.append("Recommend institutional stress-management workshop.")
        else:
            recs.append("Maintain active schedule. Ensure proper professional development time.")
            
        return BurnoutOutput(
            risk_level=risk,
            burnout_score=round(score, 2),
            risk_factors=factors or ["No critical risk factors found."],
            recommendations=recs
        )

    @staticmethod
    def predict_attrition(data: AttritionInput) -> AttritionOutput:
        # Base risk percentage
        risk_pct = 10.0
        
        # High workload + low performance drives resignation
        if data.workload_hours > 18:
            risk_pct += 25.0
        elif data.workload_hours > 14:
            risk_pct += 12.0
            
        # Low attendance rate/frequency is a high indicator of search
        if data.attendance_rate < 85:
            risk_pct += 20.0
            
        # Years of service (early tenure is higher risk)
        if data.years_of_service < 3:
            risk_pct += 15.0
            
        # Citations / research score (highly employable elsewhere)
        if data.research_activity_score > 50:
            risk_pct += 10.0
            
        # Leave frequency
        if data.leave_frequency > 5:
            risk_pct += 8.0
            
        risk_pct = max(0.0, min(100.0, risk_pct))
        
        if risk_pct >= 70:
            risk_level = "HIGH"
            interventions = [
                "Propose retention bonus and career alignment consultation.",
                "Mandatory workload rebalancing (limit to 12 hours max).",
                "Appoint as core research mentor with additional research stipend."
            ]
        elif risk_pct >= 40:
            risk_level = "MEDIUM"
            interventions = [
                "Conduct quarterly career-satisfaction review dialogue.",
                "Suggest minor scheduling re-balancing to support family leave.",
                "Sponsor advanced specialization certification training."
            ]
        else:
            risk_level = "LOW"
            interventions = [
                "Regular annual performance evaluation standard.",
                "Maintain healthy department engagement."
            ]
            
        return AttritionOutput(
            risk_percentage=round(risk_pct, 2),
            risk_level=risk_level,
            suggested_interventions=interventions
        )

    @staticmethod
    def recommend_substitute(req: SubstituteRequest) -> SubstituteResponse:
        # Build candidates based on department
        if req.department_id == "dept-cs":
            rec = SubstituteCandidate(
                faculty_profile_id="prof-hopper",
                faculty_name="Prof. Grace Hopper",
                confidence_score=95.0,
                reason_for_recommendation="Perfect subject expertise match. Shares CSE specialization. Available on Scheduled Slot.",
                current_workload=9
            )
            alts = [
                SubstituteCandidate(
                    faculty_profile_id="prof-turing",
                    faculty_name="Dr. Alan Turing",
                    confidence_score=78.0,
                    reason_for_recommendation="High seniority and computing expertise. No direct timetable clashes.",
                    current_workload=6
                )
            ]
        else:
            rec = SubstituteCandidate(
                faculty_profile_id="prof-feynman",
                faculty_name="Prof. Richard Feynman",
                confidence_score=92.0,
                reason_for_recommendation="Excellent pedagogical background. Shares engineering sciences expertise.",
                current_workload=6
            )
            alts = []
            
        return SubstituteResponse(
            recommended_substitute=rec,
            alternative_options=alts
        )

    @staticmethod
    def calculate_faculty_analytics(data: AnalyticsInput) -> AnalyticsOutput:
        # Weighted overall performance index
        overall = (
            (data.teaching_performance * 0.45) +
            (data.research_performance * 0.35) +
            (data.attendance_score * 0.20)
        )
        
        efficiency = (data.teaching_performance * 0.70) + (data.attendance_score * 0.30)
        
        if overall >= 85:
            status = "Top Performer"
        elif overall >= 60:
            status = "On Track"
        else:
            status = "Needs Attention"
            
        return AnalyticsOutput(
            efficiency_score=round(efficiency, 2),
            teaching_performance=data.teaching_performance,
            research_performance=data.research_performance,
            attendance_score=data.attendance_score,
            overall_performance=round(overall, 2),
            department_comparison_percentile=round(overall * 0.98, 1),
            status_label=status
        )

    @staticmethod
    def recommend_training(data: TrainingInput) -> TrainingOutput:
        courses = []
        collabs = []
        wellness = []
        
        # Analyze specialization
        spec = data.specialization.lower()
        if "ai" in spec or "machine" in spec or "computation" in spec:
            courses.append("Generative AI Instructional Pedagogies & LLM Tuning")
            courses.append("Advanced Quantum Neural Networks & Cryptographic Logic")
            collabs.append("Collaborate with Dr. Alan Turing on decodability constraints.")
        else:
            courses.append("Modern Engineering Compiler Designs & Optimization Frameworks")
            collabs.append("Collaborate with Prof. Grace Hopper on high-level linkers.")
            
        # Sabbatical check/wellness check based on rating or loading
        if data.average_teaching_rating < 7.5:
            courses.append("Enhanced Student Engagement & Modern Virtual Classroom Platforms")
            wellness.append("Participate in Academic Balance & Stress Recovery circles.")
            
        if data.publications_count < 2:
            courses.append("Academic Grant Writing & High Impact Journal Publication Blueprint")
            
        wellness.append("Schedule weekend mental decompression cycle.")
        
        return TrainingOutput(
            recommended_courses=courses,
            suggested_collaborations=collabs,
            wellness_suggestions=wellness
        )
