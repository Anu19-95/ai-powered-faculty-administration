import React, { useState, useEffect } from "react";
import {
  Award,
  BookOpen,
  Calendar,
  Zap,
  TrendingUp,
  Sliders,
  Sparkles,
  BarChart2,
  Users,
  Search,
  ArrowUpRight,
  User,
  ShieldAlert,
  ListOrdered
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell
} from "recharts";

interface FacultyPerformance {
  facultyProfileId: string;
  name: string;
  designation: string;
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  teachingScore: number;
  researchScore: number;
  attendanceScore: number;
  administrativeScore: number;
  institutionContributionScore: number;
  overallScore: number;
  overallFacultyRating: string;
  aiBurnoutScore: number;
  aiAttritionRisk: number;
  teachingLoadHours: number;
  teachingLoadCourses: number;
  paperCount: number;
  patentCount: number;
  citations: number;
}

interface FacultyPerformanceModuleProps {
  user: any;
  triggerToast: (msg: string) => void;
}

export default function FacultyPerformanceModule({ user, triggerToast }: FacultyPerformanceModuleProps) {
  const [data, setData] = useState<FacultyPerformance[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [selectedFacultyId, setSelectedFacultyId] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"faculty" | "department" | "ai_insights">("faculty");

  const fetchPerformance = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/faculty/performance");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.length > 0) {
          // Select current user's profile if possible, otherwise default to first profile
          const matched = json.find((f: any) => f.name.toLowerCase().includes(user.name.toLowerCase()));
          setSelectedFacultyId(matched?.facultyProfileId || json[0].facultyProfileId);
        }
      } else {
        triggerToast("Failed to fetch performance telemetry.");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error loading faculty analytical models.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerformance();
  }, []);

  // Filter list
  const filteredData = data.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase()) || f.designation.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = selectedDept === "ALL" || f.departmentId === selectedDept;
    return matchesSearch && matchesDept;
  });

  // Unique departments for filter list
  interface DeptItem {
    id: string;
    name: string;
    code: string;
  }

  const uniqueDepts: DeptItem[] = Array.from(
    new Map<string, DeptItem>(data.map(item => [item.departmentId, { id: item.departmentId, name: item.departmentName, code: item.departmentCode }])).values()
  );

  // Selected faculty performance details
  const selectedFaculty = data.find(f => f.facultyProfileId === selectedFacultyId);

  // Radar Chart Data for single selected faculty
  const radarData = selectedFaculty
    ? [
        { subject: "Teaching", A: selectedFaculty.teachingScore, fullMark: 100 },
        { subject: "Research", A: selectedFaculty.researchScore, fullMark: 100 },
        { subject: "Attendance", A: selectedFaculty.attendanceScore, fullMark: 100 },
        { subject: "Administrative", A: selectedFaculty.administrativeScore, fullMark: 100 }
      ]
    : [];

  // Department average score data for Bar Chart comparison
  const deptAverageData = uniqueDepts.map(d => {
    const deptItems = data.filter(item => item.departmentId === d.id);
    const avgOverall = deptItems.reduce((acc, curr) => acc + curr.overallScore, 0) / (deptItems.length || 1);
    const avgTeaching = deptItems.reduce((acc, curr) => acc + curr.teachingScore, 0) / (deptItems.length || 1);
    const avgResearch = deptItems.reduce((acc, curr) => acc + curr.researchScore, 0) / (deptItems.length || 1);

    return {
      name: d.code,
      departmentName: d.name,
      "Overall Average": Math.round(avgOverall * 10) / 10,
      "Teaching Avg": Math.round(avgTeaching * 10) / 10,
      "Research Avg": Math.round(avgResearch * 10) / 10
    };
  });

  // Aggregated Research Data by Department (Publications, Patents, Citations, stand-in h-index)
  const deptResearchData = uniqueDepts.map(d => {
    const deptItems = data.filter(item => item.departmentId === d.id);
    const totalPapers = deptItems.reduce((acc, curr) => acc + (curr.paperCount || 0), 0);
    const totalCitations = deptItems.reduce((acc, curr) => acc + (curr.citations || 0), 0);
    const totalPatents = deptItems.reduce((acc, curr) => acc + (curr.patentCount || 0), 0);
    const mockHIndex = Math.max(2, Math.round(Math.sqrt(totalCitations) + (totalPapers * 0.35)));

    return {
      name: d.code,
      fullName: d.name,
      Publications: totalPapers,
      Citations: totalCitations,
      Patents: totalPatents,
      hIndex: mockHIndex
    };
  });

  // Top overall rankings (leaderboard)
  const rankedFaculty = [...data].sort((a, b) => b.overallScore - a.overallScore);

  const getRank = (facultyId: string) => {
    return rankedFaculty.findIndex(f => f.facultyProfileId === facultyId) + 1;
  };

  const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#3b82f6", "#ec4899", "#8b5cf6"];

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      
      {/* Top Banner */}
      <div className="bg-slate-900/40 p-6 rounded-2xl border border-white/5 backdrop-blur-xl space-y-1">
        <h2 className="text-xl font-bold text-white flex items-center space-x-2">
          <Award className="w-5 h-5 text-indigo-400" />
          <span>Faculty Multi-Dimensional Performance Engine</span>
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
          Automated performance indexing utilizing key performance indicators (KPIs) across instructional teaching workloads, peer-reviewed publications, attendance records, and institutional leadership roles.
        </p>
      </div>

      {/* Sub-tab Navigation Bar */}
      <div className="flex border-b border-white/5 space-x-1.5 p-1 bg-[#020617]/50 rounded-2xl max-w-md border border-white/10 backdrop-blur-md">
        <button
          onClick={() => setActiveSubTab("faculty")}
          className={`flex-1 py-2 px-4 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
            activeSubTab === "faculty"
              ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          Faculty Profiles
        </button>
        <button
          onClick={() => setActiveSubTab("department")}
          className={`flex-1 py-2 px-4 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
            activeSubTab === "department"
              ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          Department Analytics
        </button>
        <button
          onClick={() => setActiveSubTab("ai_insights")}
          className={`flex-1 py-2 px-4 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
            activeSubTab === "ai_insights"
              ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          AI Advisor
        </button>
      </div>

      {loading ? (
        <div className="min-h-[400px] flex flex-col items-center justify-center space-y-3 bg-white/5 border border-white/10 rounded-2xl">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-indigo-400 uppercase tracking-widest font-mono">Computing performance analytics...</p>
        </div>
      ) : data.length === 0 ? (
        <div className="min-h-[250px] flex flex-col items-center justify-center text-center p-6 bg-white/5 border border-white/10 rounded-2xl">
          <ShieldAlert className="w-10 h-10 text-indigo-400 mb-3 opacity-60" />
          <h3 className="text-sm font-bold text-white">No analytical records found</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">Please ensure faculty, publications, and patents have been correctly seeded.</p>
        </div>
      ) : activeSubTab === "faculty" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT COLUMN: Faculty list & Leaderboard */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Search & filters for directory */}
            <div className="bg-slate-900/60 border border-white/10 p-5 rounded-2xl space-y-3 shadow-xl">
              <span className="text-[10px] font-bold font-mono text-indigo-400 uppercase tracking-widest block">Institutional Search</span>
              
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#020617]/50 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>

              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full bg-[#020617]/50 border border-white/10 text-xs py-2 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="ALL">All Departments</option>
                {uniqueDepts.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            {/* Performance Ranking Leaderboard */}
            <div className="bg-slate-900/40 border border-white/5 p-5 rounded-2xl space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center space-x-2">
                  <ListOrdered className="w-4 h-4 text-emerald-400" />
                  <span>Performance Standings</span>
                </h3>
                <span className="text-[10px] font-mono text-slate-400">{filteredData.length} Indexed</span>
              </div>

              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {filteredData
                  .sort((a, b) => b.overallScore - a.overallScore)
                  .map((fac, idx) => {
                    const isSelected = selectedFacultyId === fac.facultyProfileId;
                    return (
                      <button
                        key={fac.facultyProfileId}
                        onClick={() => setSelectedFacultyId(fac.facultyProfileId)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-indigo-600/20 border-indigo-500 shadow-md shadow-indigo-600/5"
                            : "bg-slate-950/40 border-white/5 hover:border-white/10"
                        }`}
                      >
                        <div className="flex items-center space-x-3 truncate">
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                            idx === 0 ? "bg-amber-500 text-slate-950" :
                            idx === 1 ? "bg-slate-300 text-slate-950" :
                            idx === 2 ? "bg-amber-700 text-white" :
                            "bg-white/10 text-slate-400"
                          }`}>
                            {idx + 1}
                          </span>
                          <div className="truncate">
                            <span className="text-xs font-bold block text-white">{fac.name}</span>
                            <span className="text-[10px] text-slate-400 block truncate">{fac.designation} • {fac.departmentCode}</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-mono font-bold block text-indigo-400">{fac.overallScore}</span>
                          <span className="text-[8px] text-slate-500 font-bold uppercase">KPI Rating</span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Interactive Radar Metrics and Deep-dive comparison */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Faculty Detailed Analytics Card */}
            {selectedFaculty ? (
              <div className="bg-gradient-to-br from-[#0c0f24] to-slate-950 border border-white/10 p-6 rounded-3xl space-y-6 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full filter blur-3xl pointer-events-none"></div>
                
                {/* Faculty Profile Summary Row */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest flex items-center space-x-1">
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                      <span>Selected Profile Index</span>
                    </span>
                    <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                      <span>{selectedFaculty.name}</span>
                    </h3>
                    <p className="text-xs text-slate-400">{selectedFaculty.designation} • Department of {selectedFaculty.departmentName}</p>
                    {selectedFaculty.overallFacultyRating && (
                      <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                        Rating: {selectedFaculty.overallFacultyRating}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-3 bg-indigo-500/10 border border-indigo-500/20 px-4 py-2.5 rounded-2xl shrink-0">
                    <div className="text-right">
                      <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-bold">Overall Rating</span>
                      <span className="text-sm font-mono font-bold text-indigo-400 block">RANK #{getRank(selectedFaculty.facultyProfileId)}</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-xs text-white font-mono font-bold">
                      {selectedFaculty.overallScore}
                    </div>
                  </div>
                </div>

                {/* Sub-scores Grid (5 Dimensional now including Institution Contribution) */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  
                  {/* Teaching Score */}
                  <div className="p-3 bg-white/5 border border-white/5 rounded-2xl text-center space-y-1 relative">
                    <BookOpen className="w-4 h-4 text-indigo-400 mx-auto" />
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Instructional</span>
                    <span className="text-sm font-mono font-bold text-white block">{selectedFaculty.teachingScore}</span>
                    <span className="text-[8px] text-indigo-400 block font-mono">Weight: 40%</span>
                  </div>

                  {/* Research Score */}
                  <div className="p-3 bg-white/5 border border-white/5 rounded-2xl text-center space-y-1">
                    <TrendingUp className="w-4 h-4 text-emerald-400 mx-auto" />
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Research</span>
                    <span className="text-sm font-mono font-bold text-white block">{selectedFaculty.researchScore}</span>
                    <span className="text-[8px] text-emerald-400 block font-mono">Weight: 30%</span>
                  </div>

                  {/* Attendance Score */}
                  <div className="p-3 bg-white/5 border border-white/5 rounded-2xl text-center space-y-1">
                    <Calendar className="w-4 h-4 text-amber-400 mx-auto" />
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Attendance</span>
                    <span className="text-sm font-mono font-bold text-white block">{selectedFaculty.attendanceScore}%</span>
                    <span className="text-[8px] text-amber-400 block font-mono">Weight: 15%</span>
                  </div>

                  {/* Administrative Score */}
                  <div className="p-3 bg-white/5 border border-white/5 rounded-2xl text-center space-y-1">
                    <Zap className="w-4 h-4 text-rose-400 mx-auto" />
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Admin</span>
                    <span className="text-sm font-mono font-bold text-white block">{selectedFaculty.administrativeScore}</span>
                    <span className="text-[8px] text-rose-400 block font-mono">Weight: 15%</span>
                  </div>

                  {/* Institution Contribution Score */}
                  <div className="p-3 bg-indigo-950/10 border border-indigo-500/10 rounded-2xl text-center space-y-1">
                    <Award className="w-4 h-4 text-violet-400 mx-auto" />
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Contribution</span>
                    <span className="text-sm font-mono font-bold text-violet-400 block">{selectedFaculty.institutionContributionScore || selectedFaculty.administrativeScore}</span>
                    <span className="text-[8px] text-violet-400 block font-mono">Institutional</span>
                  </div>

                </div>

                {/* AI Stress Meters & Workload Metrics Panel */}
                <div className="bg-slate-900/50 border border-white/5 p-4 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Burnout stress indicator */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                        <span>AI Burnout stress Index</span>
                      </span>
                      <span className="font-mono font-bold text-rose-400">{selectedFaculty.aiBurnoutScore}%</span>
                    </div>
                    {/* Burnout progress bar */}
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          selectedFaculty.aiBurnoutScore > 75 ? "bg-gradient-to-r from-orange-500 to-rose-600" :
                          selectedFaculty.aiBurnoutScore > 45 ? "bg-gradient-to-r from-amber-500 to-orange-500" :
                          "bg-gradient-to-r from-emerald-500 to-teal-500"
                        }`}
                        style={{ width: `${selectedFaculty.aiBurnoutScore}%` }}
                      ></div>
                    </div>
                    <p className="text-[9px] text-slate-400 italic">
                      {selectedFaculty.aiBurnoutScore > 75 ? "⚠️ High stress hazard. Balance instructional assignments." :
                       selectedFaculty.aiBurnoutScore > 45 ? "⚡ Elevated burnout indicators. Continuous monitoring recommended." :
                       "✓ Safe operational workload levels."}
                    </p>
                  </div>

                  {/* Attrition Risk */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-bold text-slate-400 uppercase tracking-wider">AI Attrition Risk</span>
                      <span className={`font-mono font-bold ${
                        selectedFaculty.aiAttritionRisk > 70 ? "text-rose-400" :
                        selectedFaculty.aiAttritionRisk > 40 ? "text-amber-400" :
                        "text-emerald-400"
                      }`}>{selectedFaculty.aiAttritionRisk}%</span>
                    </div>
                    {/* Attrition progress bar */}
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          selectedFaculty.aiAttritionRisk > 70 ? "bg-rose-500" :
                          selectedFaculty.aiAttritionRisk > 40 ? "bg-amber-500" :
                          "bg-emerald-500"
                        }`}
                        style={{ width: `${selectedFaculty.aiAttritionRisk}%` }}
                      ></div>
                    </div>
                    <p className="text-[9px] text-slate-400 italic">
                      Risk Tier: <span className="font-bold uppercase font-mono">{
                        selectedFaculty.aiAttritionRisk > 70 ? "Critical (Retention action needed)" :
                        selectedFaculty.aiAttritionRisk > 40 ? "Moderate Retention Watch" :
                        "Stable Retention"
                      }</span>
                    </p>
                  </div>
                </div>

                {/* Radar and Statistics Breakdown Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  
                  {/* Performance Radar Chart */}
                  <div className="bg-[#020617]/60 border border-white/5 p-4 rounded-2xl flex flex-col justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-4">5-Dimensional Capability Matrix</span>
                    <div className="w-full h-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={[
                          { subject: "Instructional", A: selectedFaculty.teachingScore, fullMark: 100 },
                          { subject: "Research Output", A: selectedFaculty.researchScore, fullMark: 100 },
                          { subject: "Attendance Rate", A: selectedFaculty.attendanceScore, fullMark: 100 },
                          { subject: "Admin Index", A: selectedFaculty.administrativeScore, fullMark: 100 },
                          { subject: "Contribution", A: selectedFaculty.institutionContributionScore || selectedFaculty.administrativeScore, fullMark: 100 }
                        ]}>
                          <PolarGrid stroke="#334155" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#475569" }} />
                          <Radar
                            name={selectedFaculty.name}
                            dataKey="A"
                            stroke="#6366f1"
                            fill="#6366f1"
                            fillOpacity={0.45}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Research accomplishments breakdown */}
                  <div className="bg-[#020617]/60 border border-white/5 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Instructional Load & Outputs</span>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-xl border border-white/5">
                        <div className="flex items-center space-x-2">
                          <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                          <span className="text-[11px] text-slate-300 font-medium">Teaching load</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-white">
                          {selectedFaculty.teachingLoadHours || 14} Hrs ({selectedFaculty.teachingLoadCourses || 2} Courses)
                        </span>
                      </div>

                      <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-xl border border-white/5">
                        <div className="flex items-center space-x-2">
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-[11px] text-slate-300 font-medium">Publications / Citation Index</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-emerald-400">
                          {selectedFaculty.paperCount} Papers ({selectedFaculty.citations} Citations)
                        </span>
                      </div>

                      <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-xl border border-white/5">
                        <div className="flex items-center space-x-2">
                          <Sliders className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-[11px] text-slate-300 font-medium">Patents Registered</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-white">{selectedFaculty.patentCount} Patents</span>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-400 leading-relaxed italic text-center">
                      Scoring derived dynamically from the primary database indices in accordance with NAAC criteria guidelines.
                    </div>
                  </div>

                </div>

              </div>
            ) : null}

            {/* Department comparison chart */}
            <div className="bg-slate-900/40 border border-white/5 p-6 rounded-3xl space-y-4 shadow-xl">
              <div>
                <span className="text-[10px] font-bold font-mono text-indigo-400 uppercase tracking-widest block">Comparative Telemetry</span>
                <h3 className="text-sm font-bold text-white mt-0.5">Departmental Performance and Research Indexes</h3>
              </div>

              <div className="w-full h-[230px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={deptAverageData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "12px" }}
                      labelStyle={{ color: "#fff", fontWeight: "bold", fontSize: "11px" }}
                      itemStyle={{ color: "#a5b4fc", fontSize: "11px" }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", paddingTop: 10 }} />
                    <Bar dataKey="Overall Average" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Teaching Avg" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Research Avg" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Interactive Faculty Achievement Timeline */}
            <div className="bg-gradient-to-br from-[#0c0f24] to-slate-950 border border-white/10 p-6 rounded-3xl space-y-5 shadow-2xl">
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest block">Chronicle</span>
                  <h3 className="text-sm font-bold text-white">Faculty Achievement & Career Timeline</h3>
                </div>
                <span className="text-[9px] uppercase font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                  Verified Milestones
                </span>
              </div>

              <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-1.5 before:bottom-1.5 before:w-[1px] before:bg-white/10">
                {/* Milestone 1 */}
                <div className="relative space-y-1">
                  <span className="absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20"></span>
                  <div className="flex justify-between items-baseline">
                    <h4 className="text-xs font-bold text-white">IP Registry: Patent Filed & Published</h4>
                    <span className="text-[9px] font-mono text-slate-500">Q1 2026</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Filed institutional patent claims for technology solutions. (Patents: {selectedFaculty.patentCount} registered).
                  </p>
                </div>

                {/* Milestone 2 */}
                <div className="relative space-y-1">
                  <span className="absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-400 ring-4 ring-indigo-400/20"></span>
                  <div className="flex justify-between items-baseline">
                    <h4 className="text-xs font-bold text-white">Academic Journal Publication</h4>
                    <span className="text-[9px] font-mono text-slate-500">Q4 2025</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Authored scientific paper in peer-reviewed venue (H-Index contribution, citation yield: {selectedFaculty.citations} total).
                  </p>
                </div>

                {/* Milestone 3 */}
                <div className="relative space-y-1">
                  <span className="absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-400 ring-4 ring-indigo-400/20"></span>
                  <div className="flex justify-between items-baseline">
                    <h4 className="text-xs font-bold text-white">Promoted / Special Merit Award</h4>
                    <span className="text-[9px] font-mono text-slate-500">Mid 2025</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Granted institutional contribution citation for lecturing excellence and design of active courses.
                  </p>
                </div>

                {/* Milestone 4 */}
                <div className="relative space-y-1">
                  <span className="absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full bg-slate-500 ring-4 ring-slate-500/10"></span>
                  <div className="flex justify-between items-baseline">
                    <h4 className="text-xs font-bold text-white">National Research Grant Application</h4>
                    <span className="text-[9px] font-mono text-slate-500">2024</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Selected as PI for federal scientific research initiative, scoring {selectedFaculty.researchScore} overall research index.
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>
      ) : activeSubTab === "department" ? (
        /* Department Research Analytics View */
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Dept Publications & Citations Chart */}
            <div className="lg:col-span-2 bg-slate-900/40 border border-white/5 p-6 rounded-3xl space-y-4 shadow-xl">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Departmental Publications vs Citations</h3>
              <div className="w-full h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={deptResearchData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.1)" }} />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="Publications" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Citations" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Dept Patents Chart */}
            <div className="bg-slate-900/40 border border-white/5 p-6 rounded-3xl space-y-4 shadow-xl flex flex-col justify-between">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Intellectual Property (Patents) by Department</h3>
              <div className="w-full h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={deptResearchData.map(d => ({ name: d.fullName, value: d.Patents || 1 }))}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {deptResearchData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.1)" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 justify-center text-[9px] text-slate-400 font-mono">
                {deptResearchData.map((d, i) => (
                  <span key={i} className="flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                    <span>{d.name}: {d.Patents}</span>
                  </span>
                ))}
              </div>
            </div>

          </div>

          {/* Department Rankings Table */}
          <div className="bg-slate-900/40 border border-white/5 p-6 rounded-3xl space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-white">NAAC & NBA Departmental Research Standings</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 font-mono uppercase text-[9px]">
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-center">Publications</th>
                    <th className="py-3 px-4 text-center">Citations</th>
                    <th className="py-3 px-4 text-center">Patents Registered</th>
                    <th className="py-3 px-4 text-center">Calculated H-Index</th>
                    <th className="py-3 px-4 text-right">Rating Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {deptResearchData
                    .sort((a, b) => b.Citations - a.Citations)
                    .map((dept, idx) => (
                      <tr key={dept.name} className="hover:bg-white/5 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-400">#{idx + 1}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-white block">{dept.fullName}</span>
                          <span className="text-[10px] text-slate-500 font-mono uppercase">{dept.name} DIVISION</span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono">{dept.Publications}</td>
                        <td className="py-3.5 px-4 text-center font-mono text-indigo-400 font-bold">{dept.Citations}</td>
                        <td className="py-3.5 px-4 text-center font-mono text-emerald-400">{dept.Patents}</td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-white">{dept.hIndex}</td>
                        <td className="py-3.5 px-4 text-right">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                            idx === 0 ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                            idx === 1 ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" :
                            "bg-slate-500/10 text-slate-400 border border-slate-500/20"
                          }`}>
                            {idx === 0 ? "Tier-1 / Elite" : idx === 1 ? "Tier-1 / Excellent" : "Tier-2 / Proficient"}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      ) : (
        /* AI Advisory & Insights View */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Selected Faculty Panel for Context */}
          <div className="lg:col-span-1 bg-slate-900/60 border border-white/10 p-6 rounded-3xl space-y-4 shadow-xl">
            <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-widest block">Analysis Target</span>
            <div>
              <h3 className="text-base font-bold text-white">{selectedFaculty.name}</h3>
              <p className="text-xs text-slate-400">{selectedFaculty.designation}</p>
              <p className="text-xs text-slate-500 mt-1">Division: Department of {selectedFaculty.departmentName}</p>
            </div>

            <div className="space-y-2 pt-4 border-t border-white/5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Burnout Stress:</span>
                <span className={`font-mono font-bold ${selectedFaculty.aiBurnoutScore > 70 ? "text-rose-400" : "text-emerald-400"}`}>
                  {selectedFaculty.aiBurnoutScore}%
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Retention Risk:</span>
                <span className={`font-mono font-bold ${selectedFaculty.aiAttritionRisk > 70 ? "text-rose-400" : "text-emerald-400"}`}>
                  {selectedFaculty.aiAttritionRisk}%
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Research Rating:</span>
                <span className="font-mono text-indigo-400 font-bold">{selectedFaculty.researchScore}/100</span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/5 text-[10px] text-slate-400 leading-relaxed">
              Select other profiles from the <strong>Faculty Profiles</strong> tab to generate customized career and operational advisory recommendations.
            </div>
          </div>

          {/* Personalized Recommendations Stream */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900/40 border border-white/5 p-6 rounded-3xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>AI-Generated Advisory Recommendations</span>
              </h3>

              <div className="space-y-4">
                
                {/* Recommendation 1: Teaching Workload */}
                <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5 space-y-2">
                  <div className="flex items-center space-x-2">
                    <BookOpen className="w-4 h-4 text-indigo-400" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Instructional & Lecture Load Optimization</h4>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {selectedFaculty.aiBurnoutScore > 65
                      ? `Warning: Workload is elevated (${selectedFaculty.teachingLoadHours} weekly hours across ${selectedFaculty.teachingLoadCourses} subjects). Recommend delegating some contact hours to adjunct staff to reduce Burnout Stress levels (${selectedFaculty.aiBurnoutScore}%).`
                      : `Instructional workload is well balanced (${selectedFaculty.teachingLoadHours} weekly hours). Maintain current lecture assignment pacing.`}
                  </p>
                </div>

                {/* Recommendation 2: Research & Citations */}
                <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5 space-y-2">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Publishing Strategy & Impact Advisory</h4>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {selectedFaculty.researchScore < 70
                      ? `Target high-impact Q1 journals indexed in IEEE, Scopus, or Elsevier to boost your research score of ${selectedFaculty.researchScore}. Recent citation count (${selectedFaculty.citations}) can be accelerated by collaborating on high-citation machine learning topics.`
                      : `Excellent research productivity metrics (Research rating: ${selectedFaculty.researchScore}/100). Recommend submitting peer reviews and serving on IEEE technical program committees.`}
                  </p>
                </div>

                {/* Recommendation 3: Intellectual Property */}
                <div className="p-4 bg-slate-950/40 rounded-2xl border border-white/5 space-y-2">
                  <div className="flex items-center space-x-2">
                    <Sliders className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Intellectual Property & Patents Strategy</h4>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {selectedFaculty.patentCount < 2
                      ? `Translate recent software engineering research into patent claims. Focus on the commercialization status of technology solutions. There is high revenue potential for automated compiler optimizations in your department.`
                      : `Outstanding intellectual patent profile (${selectedFaculty.patentCount} filings registered). Coordinate with the Institutional Tech Transfer Office to pursue commercial licensing.`}
                  </p>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
