import React, { useState, useEffect } from "react";
import {
  Brain,
  AlertTriangle,
  Activity,
  UserCheck,
  TrendingUp,
  Award,
  RefreshCw,
  Sparkles,
  BookOpen,
  Calendar,
  HelpCircle,
  Clock,
  Heart,
  Briefcase,
  ShieldAlert,
  GraduationCap
} from "lucide-react";

interface FacultyMember {
  id: string;
  name: string;
  designation: string;
  departmentName: string;
  departmentId: string;
  qualification: string;
  specialization: string;
  totalHours: number;
  burnoutScore: number;
  attritionRisk: string;
}

export default function AiIntelligenceModule({ user, triggerToast }: { user: any; triggerToast: (msg: string) => void }) {
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  // Sub-module specific states
  const [burnoutResult, setBurnoutResult] = useState<any>(null);
  const [workloadResult, setWorkloadResult] = useState<any>(null);
  const [attritionResult, setAttritionResult] = useState<any>(null);
  const [analyticsResult, setAnalyticsResult] = useState<any>(null);
  const [trainingResult, setTrainingResult] = useState<any>(null);
  const [historyResult, setHistoryResult] = useState<any[]>([]);

  // Substitute match search states
  const [subSubject, setSubSubject] = useState<string>("CS101");
  const [subExpertise, setSubExpertise] = useState<string>("Programming");
  const [subDay, setSubDay] = useState<string>("Wednesday");
  const [subTime, setSubTime] = useState<string>("13:00 - 15:00");
  const [subResult, setSubResult] = useState<any>(null);
  const [loadingSub, setLoadingSub] = useState<boolean>(false);

  // Active sub-tab inside AI Intelligence
  const [activeSubTab, setActiveSubTab] = useState<"burnout" | "workload" | "attrition" | "substitute" | "analytics" | "training">("burnout");

  // Load faculty list
  const fetchFacultyList = async () => {
    try {
      const res = await fetch("/api/faculty/list");
      if (res.ok) {
        const data = await res.json();
        setFaculty(data);
        if (data.length > 0) {
          // Default to Neumann or first faculty
          const neumann = data.find((f: any) => f.name.includes("Neumann")) || data[0];
          setSelectedFacultyId(neumann.id);
        }
      }
    } catch (err) {
      console.error("Failed to load faculty for AI module", err);
    }
  };

  useEffect(() => {
    fetchFacultyList();
  }, []);

  // Run all AI predictions when selected faculty changes
  const runAllPredictions = async (facultyId: string) => {
    if (!facultyId) return;
    setLoading(true);
    setError("");
    try {
      const selectedFac = faculty.find(f => f.id === facultyId);
      if (!selectedFac) return;

      // 1. Predict Burnout
      const boRes = await fetch("/api/ai/predict-burnout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facultyProfileId: selectedFac.id,
          weeklyTeachingHours: selectedFac.totalHours || 14,
          consecutiveWorkingDays: selectedFac.totalHours > 16 ? 5 : 4,
          leaveHistoryCount: selectedFac.name.includes("Neumann") ? 0 : 2,
          researchLoad: selectedFac.name.includes("Turing") ? 5 : 2,
          administrativeDuties: selectedFac.name.includes("Neumann") ? 4 : 2,
          attendanceRate: 96.5,
          extraClassesCount: selectedFac.totalHours > 18 ? 2 : 0
        })
      });
      const boData = boRes.ok ? await boRes.json() : null;
      setBurnoutResult(boData);

      // 2. Workload Allocation
      const wlRes = await fetch("/api/ai/allocate-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experience: selectedFac.name.includes("Turing") ? 15 : 6,
          subject_credits: 4,
          theory_hours: Math.max(2, Math.round((selectedFac.totalHours || 12) * 0.6)),
          lab_hours: Math.max(2, Math.round((selectedFac.totalHours || 12) * 0.4)),
          current_weekly_workload: selectedFac.totalHours || 12,
          department: selectedFac.departmentName || "CSE",
          specialization: selectedFac.specialization
        })
      });
      const wlData = wlRes.ok ? await wlRes.json() : null;
      setWorkloadResult(wlData);

      // 3. Predict Attrition
      const attRes = await fetch("/api/ai/predict-attrition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facultyProfileId: selectedFac.id,
          years_of_service: selectedFac.name.includes("Turing") ? 12 : 3,
          workload_hours: selectedFac.totalHours || 12,
          performance_score: selectedFac.name.includes("Turing") ? 98.0 : 85.0,
          attendance_rate: 96.5,
          leave_frequency: selectedFac.name.includes("Neumann") ? 6 : 2,
          research_activity_score: selectedFac.name.includes("Turing") ? 92.5 : 45.0
        })
      });
      const attData = attRes.ok ? await attRes.json() : null;
      setAttritionResult(attData);

      // 4. Faculty Analytics
      const analyticsRes = await fetch("/api/ai/faculty-analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facultyId: selectedFac.id,
          teaching_performance: selectedFac.name.includes("Neumann") ? 92 : selectedFac.name.includes("Turing") ? 95 : 88,
          research_performance: selectedFac.name.includes("Turing") ? 99 : selectedFac.name.includes("Neumann") ? 78 : 82,
          attendance_score: selectedFac.name.includes("Neumann") ? 98 : 95
        })
      });
      const anaData = analyticsRes.ok ? await analyticsRes.json() : null;
      setAnalyticsResult(anaData);

      // 5. Training Recommendations
      const trainRes = await fetch("/api/ai/recommend-training", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faculty_id: selectedFac.id,
          specialization: selectedFac.specialization,
          publications_count: selectedFac.name.includes("Turing") ? 12 : 2,
          patents_count: selectedFac.name.includes("Hopper") ? 2 : 0,
          average_teaching_rating: selectedFac.name.includes("Feynman") ? 9.8 : 8.2
        })
      });
      const trainData = trainRes.ok ? await trainRes.json() : null;
      setTrainingResult(trainData);

      // Add to prediction history locally for UI display
      const newHistoryItem = {
        id: `h-${Date.now()}`,
        facultyName: selectedFac.name,
        timestamp: new Date().toLocaleTimeString(),
        burnoutScore: boData ? boData.burnout_score : "N/A",
        attritionRisk: attData ? attData.risk_level : "N/A",
        overallPerf: anaData ? anaData.overall_performance : "N/A"
      };
      setHistoryResult(prev => [newHistoryItem, ...prev.slice(0, 9)]);

    } catch (err: any) {
      setError("AI analysis timed out. Retrying pipeline calculations in 3s...");
      setTimeout(() => runAllPredictions(facultyId), 3000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedFacultyId && faculty.length > 0) {
      runAllPredictions(selectedFacultyId);
    }
  }, [selectedFacultyId, faculty]);

  // Handle manual Substitute recommendation
  const calculateSubstituteMatch = async () => {
    if (!selectedFacultyId) return;
    setLoadingSub(true);
    try {
      const selectedFac = faculty.find(f => f.id === selectedFacultyId);
      if (!selectedFac) return;

      const res = await fetch("/api/ai/suggest-substitute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faculty_id: selectedFac.id,
          department_id: selectedFac.departmentId || "dept-cs",
          subject_id: "sub-101",
          subject_expertise: subExpertise,
          day_of_week: subDay,
          start_time: subTime.split("-")[0].trim(),
          end_time: subTime.split("-")[1].trim(),
          experience: 5,
          qualification: "PhD"
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSubResult(data);
        triggerToast("AI Substitute models converged successfully!");
      }
    } catch (err) {
      triggerToast("Failed to compute substitute matches. Please check network.");
    } finally {
      setLoadingSub(false);
    }
  };

  const selectedFac = faculty.find(f => f.id === selectedFacultyId);

  return (
    <div className="space-y-8 animate-fade-in text-slate-100 font-sans">
      
      {/* Upper selector & overall health banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gradient-to-br from-indigo-950/20 to-slate-950/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl shadow-black/10">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <Brain className="w-5 h-5 text-indigo-400 animate-pulse" />
              <span>Cognitive Faculty Intelligence Hub</span>
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-lg">
              Analyze teaching capacity schedules, predict burnout thresholds before fatigue manifests, pre-calculate replacement matches, and audit career retention indicators.
            </p>
          </div>

          <div className="space-y-1.5 shrink-0">
            <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">Target Faculty Profile</label>
            <select
              value={selectedFacultyId}
              onChange={(e) => setSelectedFacultyId(e.target.value)}
              className="bg-slate-900 border border-white/10 text-slate-200 text-xs py-2 px-4 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            >
              {faculty.map((f) => (
                <option key={f.id} value={f.id} className="bg-slate-950">
                  {f.name} ({f.departmentName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Faculty quick details card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex items-center space-x-4 shadow-xl shadow-black/10">
          <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center rounded-2xl font-bold uppercase shrink-0 text-lg">
            {selectedFac?.name.split(" ").pop()?.substring(0, 2) || "FA"}
          </div>
          <div className="overflow-hidden space-y-1">
            <h3 className="text-sm font-bold text-white truncate">{selectedFac?.name}</h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{selectedFac?.designation}</span>
            <span className="text-[10px] text-indigo-400 font-mono tracking-wider block bg-indigo-500/5 border border-indigo-500/10 px-2 py-0.5 rounded-full w-max">
              {selectedFac?.qualification} | {selectedFac?.specialization.split(",")[0]}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-nav block */}
      <div className="flex flex-wrap gap-2 border-b border-white/5 pb-2">
        {[
          { id: "burnout", label: "Burnout Predictor", icon: Heart },
          { id: "workload", label: "Workload balancing", icon: Briefcase },
          { id: "attrition", label: "Attrition Risk", icon: ShieldAlert },
          { id: "substitute", label: "Substitute Matcher", icon: UserCheck },
          { id: "analytics", label: "Performance analytics", icon: TrendingUp },
          { id: "training", label: "Training recommendation", icon: GraduationCap }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${
                activeSubTab === tab.id
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10 border border-indigo-400/20"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Sub-module Switchboard */}
      {loading ? (
        <div className="min-h-[250px] bg-white/5 border border-white/10 rounded-2xl flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
          <span className="text-xs font-semibold text-indigo-400 tracking-widest uppercase">Executing AI modeling pipeline...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            
            {/* 1. BURNOUT PREDICTOR TAB */}
            {activeSubTab === "burnout" && burnoutResult && (
              <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-6 shadow-xl shadow-black/10 animate-fade-in">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">Predictive Burnout Risk Model</h3>
                  <span className={`px-3 py-1 text-[10px] font-bold rounded-full border ${
                    burnoutResult.risk_level === "CRITICAL" ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                    burnoutResult.risk_level === "HIGH" ? "bg-orange-500/10 text-orange-400 border-orange-500/20" :
                    burnoutResult.risk_level === "MEDIUM" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                    "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  }`}>
                    Risk Status: {burnoutResult.risk_level}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                  {/* Gauge representation */}
                  <div className="flex flex-col items-center justify-center text-center space-y-2 p-4 bg-slate-950/20 border border-white/5 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Fatigue Score</span>
                    <div className="relative w-28 h-28 flex items-center justify-center">
                      {/* SVG circular track */}
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="56" cy="56" r="48" fill="transparent" stroke="#1e293b" strokeWidth="8" />
                        <circle
                          cx="56"
                          cy="56"
                          r="48"
                          fill="transparent"
                          stroke={burnoutResult.burnout_score > 75 ? "#f43f5e" : burnoutResult.burnout_score > 50 ? "#f97316" : "#10b981"}
                          strokeWidth="8"
                          strokeDasharray={301.6}
                          strokeDashoffset={301.6 - (301.6 * burnoutResult.burnout_score) / 100}
                          className="transition-all duration-1000"
                        />
                      </svg>
                      <span className="absolute text-2xl font-extrabold text-white">{burnoutResult.burnout_score}%</span>
                    </div>
                  </div>

                  <div className="md:col-span-2 space-y-4">
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider block">Risk Vectors Identified</span>
                      <ul className="space-y-1.5">
                        {burnoutResult.risk_factors.map((factor: string, i: number) => (
                          <li key={i} className="text-xs text-slate-300 flex items-start space-x-2">
                            <span className="w-1.5 h-1.5 bg-rose-500 rounded-full mt-1.5 shrink-0"></span>
                            <span>{factor}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">AI Mitigating Actions</span>
                      <ul className="space-y-1.5">
                        {burnoutResult.recommendations.map((rec: string, i: number) => (
                          <li key={i} className="text-xs text-slate-300 flex items-start space-x-2">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mt-1.5 shrink-0"></span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. WORKLOAD ALLOCATION TAB */}
            {activeSubTab === "workload" && workloadResult && (
              <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-6 shadow-xl shadow-black/10 animate-fade-in">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">Dynamic Workload & Capacity Optimizer</h3>
                  <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                    workloadResult.overload_warning ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  }`}>
                    {workloadResult.overload_warning ? "Overload Alarm Triggered" : "Load Balance OK"}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Distribution list */}
                  <div className="space-y-4">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">Core Schedule Utilization Ratio</span>
                    
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Theory Lectures</span>
                        <span className="text-white font-semibold">{workloadResult.workload_distribution.theory} hours</span>
                      </div>
                      <div className="w-full bg-[#020617]/40 h-2 rounded-full overflow-hidden border border-white/5">
                        <div style={{ width: `${Math.min(100, (workloadResult.workload_distribution.theory / 16) * 100)}%` }} className="bg-indigo-500 h-full"></div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Practical & Laboratory periods</span>
                        <span className="text-white font-semibold">{workloadResult.workload_distribution.lab} hours</span>
                      </div>
                      <div className="w-full bg-[#020617]/40 h-2 rounded-full overflow-hidden border border-white/5">
                        <div style={{ width: `${Math.min(100, (workloadResult.workload_distribution.lab / 16) * 100)}%` }} className="bg-sky-500 h-full"></div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Supervised Academic Research</span>
                        <span className="text-white font-semibold">{workloadResult.workload_distribution.research} hours</span>
                      </div>
                      <div className="w-full bg-[#020617]/40 h-2 rounded-full overflow-hidden border border-white/5">
                        <div style={{ width: `${Math.min(100, (workloadResult.workload_distribution.research / 16) * 100)}%` }} className="bg-emerald-500 h-full"></div>
                      </div>
                    </div>
                  </div>

                  {/* Redistribution card */}
                  <div className="bg-slate-950/20 border border-white/5 p-4 rounded-xl space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">AI-Powered Redistribution Plan</span>
                    {workloadResult.suggested_redistribution.length > 0 ? (
                      workloadResult.suggested_redistribution.map((option: any, i: number) => (
                        <div key={i} className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-xl space-y-1.5">
                          <h4 className="text-xs font-bold text-white">Delegate to {option.faculty_name}</h4>
                          <p className="text-[11px] text-slate-400 leading-relaxed">{option.reason}</p>
                          <div className="flex items-center justify-between text-[10px] font-mono text-indigo-400 pt-1">
                            <span>Current: {option.current_workload} hrs</span>
                            <span>Target: {option.new_workload} hrs</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs text-slate-400 leading-relaxed text-center py-6">
                        No active load reallocations are required. Faculty member schedule parameters are healthy.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 3. ATTRITION RISK TAB */}
            {activeSubTab === "attrition" && attritionResult && (
              <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-6 shadow-xl shadow-black/10 animate-fade-in">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">Attrition & Talent Retention Predictor</h3>
                  <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                    attritionResult.risk_level === "HIGH" ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" :
                    attritionResult.risk_level === "MEDIUM" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                    "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  }`}>
                    Risk Level: {attritionResult.risk_level}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-slate-950/20 border border-white/5 p-4 rounded-xl flex flex-col justify-center space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block text-center">Talent Resignation Index</span>
                    <div className="text-center">
                      <h4 className="text-5xl font-extrabold text-white">{attritionResult.risk_percentage}%</h4>
                      <p className="text-[11px] text-slate-400 mt-1">Computed probability of tenure exit next 30 days.</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">Suggested Retention Dialogues</span>
                    <div className="space-y-2">
                      {attritionResult.suggested_interventions.map((item: string, i: number) => (
                        <div key={i} className="text-xs p-3 bg-white/5 border border-white/5 rounded-xl text-slate-300 leading-relaxed">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. SUBSTITUTE MATCHER TAB */}
            {activeSubTab === "substitute" && (
              <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-6 shadow-xl shadow-black/10 animate-fade-in">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">AI Substitute Routing Engine</h3>
                  <span className="text-[10px] text-indigo-400 font-mono tracking-widest">Active Matrix Analysis</span>
                </div>

                {/* Criteria input */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-950/20 p-4 rounded-xl border border-white/5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Syllabus Subject</label>
                    <input
                      type="text"
                      value={subSubject}
                      onChange={(e) => setSubSubject(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 text-xs py-2 px-3 rounded-lg text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Expertise Core</label>
                    <input
                      type="text"
                      value={subExpertise}
                      onChange={(e) => setSubExpertise(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 text-xs py-2 px-3 rounded-lg text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Target Day</label>
                    <select
                      value={subDay}
                      onChange={(e) => setSubDay(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 text-xs py-2 px-3 rounded-lg text-white"
                    >
                      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      onClick={calculateSubstituteMatch}
                      disabled={loadingSub}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl uppercase transition-colors"
                    >
                      {loadingSub ? "Calculating..." : "Find Substitute"}
                    </button>
                  </div>
                </div>

                {/* Substitute Output */}
                {subResult ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="bg-emerald-500/5 border border-emerald-500/15 p-4 rounded-xl space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Recommended replacement</span>
                        <span className="text-xs font-mono font-bold text-emerald-400">{subResult.recommended_substitute.confidence_score}% Match</span>
                      </div>
                      <h4 className="text-sm font-bold text-white">{subResult.recommended_substitute.faculty_name}</h4>
                      <p className="text-xs text-slate-300 leading-relaxed">{subResult.recommended_substitute.reason_for_recommendation}</p>
                      <span className="text-[10px] font-mono text-slate-400 block pt-1">Current teaching workload: {subResult.recommended_substitute.current_workload} hrs/week</span>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Secondary Alternatives</span>
                      {subResult.alternative_options.map((alt: any, i: number) => (
                        <div key={i} className="p-3 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between">
                          <div className="space-y-0.5">
                            <h4 className="text-xs font-bold text-white">{alt.faculty_name}</h4>
                            <p className="text-[10px] text-slate-400">{alt.reason_for_recommendation}</p>
                          </div>
                          <span className="text-xs font-bold text-indigo-400">{alt.confidence_score}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 text-center py-6 leading-relaxed">
                    Adjust criteria parameters and execute replacement match.
                  </div>
                )}
              </div>
            )}

            {/* 5. FACULTY ANALYTICS TAB */}
            {activeSubTab === "analytics" && analyticsResult && (
              <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-6 shadow-xl shadow-black/10 animate-fade-in">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">Faculty Analytics & Competency Scorecard</h3>
                  <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    Status: {analyticsResult.status_label}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Scores */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-950/20 rounded-xl border border-white/5">
                      <span className="text-xs text-slate-400">Weighted Performance Index</span>
                      <span className="text-sm font-extrabold text-white">{analyticsResult.overall_performance}/100</span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-slate-950/20 rounded-xl border border-white/5">
                      <span className="text-xs text-slate-400">Classroom Teaching Index</span>
                      <span className="text-sm font-extrabold text-white">{analyticsResult.teaching_performance}/100</span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-slate-950/20 rounded-xl border border-white/5">
                      <span className="text-xs text-slate-400">Supervised Academic Research</span>
                      <span className="text-sm font-extrabold text-white">{analyticsResult.research_performance}/100</span>
                    </div>
                  </div>

                  {/* Summary performance circle gauge */}
                  <div className="flex flex-col items-center justify-center p-4 bg-slate-950/20 rounded-xl border border-white/5 text-center space-y-2">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Efficiency index</span>
                    <h4 className="text-4xl font-extrabold text-white">{analyticsResult.efficiency_score}%</h4>
                    <p className="text-[10px] text-slate-500">Percentile relative to department matrix: {analyticsResult.department_comparison_percentile}%</p>
                  </div>
                </div>
              </div>
            )}

            {/* 6. TRAINING RECOMMENDATIONS TAB */}
            {activeSubTab === "training" && trainingResult && (
              <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-6 shadow-xl shadow-black/10 animate-fade-in">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">Professional Development Curriculum recommendations</h3>
                  <span className="text-[10px] text-slate-500 font-mono">Pedagogical Alignment Engine</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">Recommended Course Curriculum</span>
                    <div className="space-y-2">
                      {trainingResult.recommended_courses.map((course: string, i: number) => (
                        <div key={i} className="p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-xl text-xs text-slate-300 leading-relaxed font-semibold">
                          {course}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Suggested Faculty Collaborators</span>
                      {trainingResult.suggested_collaborations.map((item: string, i: number) => (
                        <div key={i} className="text-xs p-3 bg-white/5 border border-white/5 rounded-xl text-slate-300 leading-relaxed">
                          {item}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block">Wellness and Stress Recovery</span>
                      {trainingResult.wellness_suggestions.map((item: string, i: number) => (
                        <div key={i} className="text-xs p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl text-emerald-300 leading-relaxed">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Sidebar metrics & History logs */}
          <div className="space-y-6">
            
            {/* Quick stats panel */}
            <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">Institutional stress bounds</span>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-950/20 border border-white/5 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 uppercase">CSE average</span>
                  <h4 className="text-xl font-bold text-white mt-1">45%</h4>
                </div>
                <div className="p-3 bg-slate-950/20 border border-white/5 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 uppercase">EEE average</span>
                  <h4 className="text-xl font-bold text-white mt-1">38%</h4>
                </div>
              </div>
            </div>

            {/* Prediction execution log */}
            <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">AI Inference Log</span>
              {historyResult.length > 0 ? (
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto">
                  {historyResult.map((item) => (
                    <div key={item.id} className="p-3 bg-slate-950/30 border border-white/5 rounded-xl text-xs space-y-1">
                      <div className="flex justify-between font-semibold">
                        <span className="text-white truncate max-w-[130px]">{item.facultyName}</span>
                        <span className="text-[10px] text-slate-500">{item.timestamp}</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                        <span>Burnout: {item.burnoutScore}%</span>
                        <span>Risk: {item.attritionRisk}</span>
                        <span>Perf: {item.overallPerf}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-slate-500 text-center py-8 leading-relaxed">
                  No prediction runs in active session. Select a target profile to trigger pipeline.
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
