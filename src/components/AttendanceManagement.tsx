import React, { useState, useEffect } from "react";
import { 
  Calendar as CalendarIcon, 
  UserCheck, 
  Search, 
  Filter, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Clock, 
  FileText, 
  ChevronLeft, 
  ChevronRight, 
  Building,
  Sparkles,
  Info,
  Plus,
  Trash2
} from "lucide-react";
import { UserRole, AttendanceStatus } from "../types/schema";

interface AttendanceRecord {
  id: string;
  facultyProfileId: string;
  facultyName: string;
  departmentId: string;
  departmentName: string;
  date: string; // YYYY-MM-DD
  session: string; // "Morning" | "Afternoon" | string
  status: AttendanceStatus;
  comments?: string;
}

interface AttendanceStats {
  overallRate: number;
  present: number;
  absent: number;
  late: number;
  onLeave: number;
  total: number;
  departmentSummaries: Array<{
    departmentId: string;
    departmentName: string;
    departmentCode: string;
    rate: number;
    totalRecords: number;
  }>;
}

interface AttendanceManagementProps {
  user: {
    id: string;
    name: string;
    role: string;
    departmentId?: string;
    selectedDepartment?: string;
  };
  triggerToast: (msg: string) => void;
  onRefresh?: () => void;
}

export default function AttendanceManagement({ user, triggerToast, onRefresh }: AttendanceManagementProps) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters state
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Mark Attendance Form state
  const [showMarkForm, setShowMarkForm] = useState(false);
  const [targetFacultyId, setTargetFacultyId] = useState("");
  const [markDate, setMarkDate] = useState(new Date().toISOString().split("T")[0]);
  const [markSession, setMarkSession] = useState("Morning");
  const [markStatus, setMarkStatus] = useState<AttendanceStatus>(AttendanceStatus.PRESENT);
  const [markComments, setMarkComments] = useState("");

  // Monthly Calendar reference date
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchInitialData();
  }, [user]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [recordsRes, statsRes, facultyRes, deptsRes] = await Promise.all([
        fetch("/api/attendance/list"),
        fetch("/api/attendance/stats"),
        fetch("/api/faculty/list"),
        fetch("/api/departments/list")
      ]);

      if (recordsRes.ok) {
        let list = await recordsRes.json();
        // If Faculty, they can only view their own records
        if (user.role === UserRole.FACULTY) {
          const facultyProfile = facultyList.find(f => f.userId === user.id) || 
            (facultyRes.ok ? (await facultyRes.clone().json()).find((f: any) => f.userId === user.id) : null);
          if (facultyProfile) {
            list = list.filter((r: AttendanceRecord) => r.facultyProfileId === facultyProfile.id);
          }
        }
        setRecords(list);
      }

      if (statsRes.ok) setStats(await statsRes.json());
      if (facultyRes.ok) setFacultyList(await facultyRes.json());
      if (deptsRes.ok) setDepartments(await deptsRes.json());
    } catch (err) {
      console.error("Error fetching attendance data:", err);
    } finally {
      setLoading(false);
    }
  };

  const reloadRecordsAndStats = async () => {
    try {
      const [recordsRes, statsRes] = await Promise.all([
        fetch("/api/attendance/list"),
        fetch("/api/attendance/stats")
      ]);
      if (recordsRes.ok) {
        let list = await recordsRes.json();
        if (user.role === UserRole.FACULTY) {
          const facultyProfile = facultyList.find(f => f.userId === user.id);
          if (facultyProfile) {
            list = list.filter((r: AttendanceRecord) => r.facultyProfileId === facultyProfile.id);
          }
        }
        setRecords(list);
      }
      if (statsRes.ok) setStats(await statsRes.json());
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteLog = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this attendance log?")) {
      return;
    }
    try {
      const res = await fetch(`/api/attendance/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        triggerToast("Attendance log deleted successfully.");
        await reloadRecordsAndStats();
      } else {
        triggerToast("Failed to delete attendance log.");
      }
    } catch (err) {
      triggerToast("Error communicating with attendance API");
    }
  };

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetFacultyId || !markDate || !markSession || !markStatus) {
      triggerToast("Please populate all marking parameters");
      return;
    }

    try {
      const res = await fetch("/api/attendance/mark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facultyProfileId: targetFacultyId,
          date: markDate,
          session: markSession,
          status: markStatus,
          comments: markComments
        })
      });

      if (res.ok) {
        triggerToast("Faculty attendance logged securely!");
        setShowMarkForm(false);
        setMarkComments("");
        await reloadRecordsAndStats();
      } else {
        const err = await res.json();
        triggerToast(`Marking failed: ${err.error || "Unknown"}`);
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error communicating with attendance API");
    }
  };

  // Status utility colors & label pairing
  const getStatusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case AttendanceStatus.PRESENT:
        return (
          <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold flex items-center w-fit space-x-1">
            <CheckCircle className="w-3 h-3" />
            <span>PRESENT</span>
          </span>
        );
      case AttendanceStatus.ABSENT:
        return (
          <span className="px-2 py-1 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold flex items-center w-fit space-x-1">
            <XCircle className="w-3 h-3" />
            <span>ABSENT</span>
          </span>
        );
      case AttendanceStatus.LATE:
        return (
          <span className="px-2 py-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold flex items-center w-fit space-x-1">
            <Clock className="w-3 h-3" />
            <span>LATE</span>
          </span>
        );
      case AttendanceStatus.ON_LEAVE:
        return (
          <span className="px-2 py-1 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-bold flex items-center w-fit space-x-1">
            <CalendarIcon className="w-3 h-3" />
            <span>ON LEAVE</span>
          </span>
        );
      default:
        return <span className="text-slate-400 font-bold">{status}</span>;
    }
  };

  // Filter implementation
  const filteredRecords = records.filter(r => {
    const matchSearch = r.facultyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (r.departmentName && r.departmentName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchStatus = statusFilter === "all" || r.status === statusFilter;
    const matchDept = deptFilter === "all" || r.departmentId === deptFilter;
    
    let matchDateRange = true;
    if (startDate) matchDateRange = matchDateRange && r.date >= startDate;
    if (endDate) matchDateRange = matchDateRange && r.date <= endDate;

    return matchSearch && matchStatus && matchDept && matchDateRange;
  });

  // Pagination math
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredRecords.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);

  // Generate date matrix for selected month (Calendar View)
  const getDaysInMonthMatrix = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const matrix: Array<{ dayNum: number; dateStr: string; isActiveMonth: boolean }> = [];

    // Pre-fill days of previous week
    const firstDayIndex = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // Align to Mon-Sun
    for (let i = firstDayIndex; i > 0; i--) {
      const prevDate = new Date(year, month, 1 - i);
      matrix.push({
        dayNum: prevDate.getDate(),
        dateStr: prevDate.toISOString().split("T")[0],
        isActiveMonth: false
      });
    }

    // Current month days
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const currDate = new Date(year, month, d);
      matrix.push({
        dayNum: d,
        dateStr: currDate.toISOString().split("T")[0],
        isActiveMonth: true
      });
    }

    return matrix;
  };

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  // Identify status on a specific calendar day
  const getDayAttendanceStats = (dateStr: string) => {
    const recs = records.filter(r => r.date === dateStr);
    if (recs.length === 0) return null;
    const presentCount = recs.filter(r => r.status === AttendanceStatus.PRESENT).length;
    const absentCount = recs.filter(r => r.status === AttendanceStatus.ABSENT).length;
    const lateCount = recs.filter(r => r.status === AttendanceStatus.LATE).length;
    const leaveCount = recs.filter(r => r.status === AttendanceStatus.ON_LEAVE).length;

    return {
      total: recs.length,
      present: presentCount,
      absent: absentCount,
      late: lateCount,
      leave: leaveCount
    };
  };

  return (
    <div className="space-y-8 animate-fade-in text-slate-300">
      
      {/* 1. Header & KPI row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Compliance</span>
          <h3 className="text-3xl font-extrabold text-white mt-2">
            {stats ? `${stats.overallRate}%` : "92%"}
          </h3>
          <p className="text-[10px] text-slate-500 mt-1">Average institutional attendance rate.</p>
        </div>
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Present Today</span>
          <h3 className="text-3xl font-extrabold text-emerald-400 mt-2">
            {stats ? stats.present : 12}
          </h3>
          <p className="text-[10px] text-slate-500 mt-1">Faculty currently active on campus.</p>
        </div>
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Absent / Late</span>
          <h3 className="text-3xl font-extrabold text-rose-400 mt-2">
            {stats ? `${stats.absent} / ${stats.late}` : "1 / 1"}
          </h3>
          <p className="text-[10px] text-slate-500 mt-1">Unexcused leaves & delay audits.</p>
        </div>
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">On Official Leave</span>
          <h3 className="text-3xl font-extrabold text-indigo-400 mt-2">
            {stats ? stats.onLeave : 2}
          </h3>
          <p className="text-[10px] text-slate-500 mt-1">Approved sabbatical periods.</p>
        </div>
      </div>

      {/* 2. Department-wise summary and calendar widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Department Compliance Summary */}
        <div className="lg:col-span-5 bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl shadow-xl shadow-black/10 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Department Compliance</h3>
            <p className="text-[10px] text-slate-400">Aggregated attendance index by sector</p>
          </div>

          <div className="space-y-4">
            {stats?.departmentSummaries && stats.departmentSummaries.length > 0 ? (
              stats.departmentSummaries.map((dept, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center space-x-2">
                      <Building className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="font-semibold text-white">{dept.departmentName} ({dept.departmentCode})</span>
                    </div>
                    <span className="font-bold text-indigo-300">{dept.rate}%</span>
                  </div>
                  <div className="w-full bg-[#020617]/50 h-2 rounded-full overflow-hidden border border-white/5">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        dept.rate >= 90 ? "bg-emerald-500" : dept.rate >= 75 ? "bg-amber-500" : "bg-rose-500"
                      }`}
                      style={{ width: `${dept.rate}%` }}
                    ></div>
                  </div>
                  <p className="text-[9px] text-slate-500">Logged counts: {dept.totalRecords} sessions</p>
                </div>
              ))
            ) : (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-white">
                    <span>Computer Science Engineering (CSE)</span>
                    <span className="text-emerald-400">95%</span>
                  </div>
                  <div className="w-full bg-[#020617]/50 h-2 rounded-full border border-white/5">
                    <div className="h-full bg-emerald-500 w-[95%]"></div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-white">
                    <span>Electrical & Electronics Engineering (EEE)</span>
                    <span className="text-amber-400">84%</span>
                  </div>
                  <div className="w-full bg-[#020617]/50 h-2 rounded-full border border-white/5">
                    <div className="h-full bg-amber-500 w-[84%]"></div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-white">
                    <span>Mechanical Engineering (ME)</span>
                    <span className="text-emerald-400">90%</span>
                  </div>
                  <div className="w-full bg-[#020617]/50 h-2 rounded-full border border-white/5">
                    <div className="h-full bg-emerald-500 w-[90%]"></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Action to log attendance */}
          {user.role !== UserRole.FACULTY && (
            <div className="pt-4 border-t border-white/5">
              <button
                onClick={() => {
                  if (facultyList.length > 0) {
                    setTargetFacultyId(facultyList[0].id);
                  }
                  setShowMarkForm(true);
                }}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-2 border border-white/5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Log Faculty Attendance</span>
              </button>
            </div>
          )}
        </div>

        {/* Attendance Trends Calendar (Monthly) */}
        <div className="lg:col-span-7 bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl shadow-xl shadow-black/10 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Attendance Calendar</h3>
              <p className="text-[10px] text-slate-400">Summary distribution by calendar date</p>
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={handlePrevMonth}
                className="p-1 bg-[#020617]/40 border border-white/5 hover:border-indigo-500/20 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-white uppercase min-w-[100px] text-center">
                {currentMonth.toLocaleString("default", { month: "long", year: "numeric" })}
              </span>
              <button 
                onClick={handleNextMonth}
                className="p-1 bg-[#020617]/40 border border-white/5 hover:border-indigo-500/20 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {getDaysInMonthMatrix().map((day, idx) => {
              const dayStats = getDayAttendanceStats(day.dateStr);
              return (
                <div 
                  key={idx} 
                  className={`p-1.5 min-h-[50px] rounded-lg border flex flex-col justify-between text-left transition-colors relative ${
                    day.isActiveMonth ? "bg-[#020617]/50 border-white/5" : "bg-[#020617]/10 border-transparent text-slate-600"
                  } ${day.dateStr === new Date().toISOString().split("T")[0] ? "border-indigo-500/40" : ""}`}
                >
                  <span className="text-[10px] font-bold">{day.dayNum}</span>
                  {dayStats && day.isActiveMonth && (
                    <div className="space-y-0.5 mt-1">
                      <div className="flex items-center justify-between text-[8px] font-mono">
                        <span className="text-emerald-400">P:{dayStats.present}</span>
                        {dayStats.absent > 0 && <span className="text-rose-400">A:{dayStats.absent}</span>}
                      </div>
                      <div className="w-full bg-[#020617] h-1 rounded overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500" 
                          style={{ width: `${(dayStats.present / dayStats.total) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* 3. Filter Controls & Detailed Register Table */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl shadow-black/10">
        
        {/* Table Filters panel */}
        <div className="p-5 border-b border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-[#020617]/40">
          <div className="relative flex-1 max-w-md">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search registry by faculty name or sector..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#020617]/80 border border-slate-800 pl-10 pr-4 py-2 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Status select filter */}
            <div className="flex items-center space-x-2 bg-[#020617]/50 px-3 py-1.5 rounded-lg border border-slate-800">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-xs text-slate-200 border-none outline-none cursor-pointer"
              >
                <option className="bg-[#020617]" value="all">All Statuses</option>
                <option className="bg-[#020617]" value="PRESENT">PRESENT</option>
                <option className="bg-[#020617]" value="ABSENT">ABSENT</option>
                <option className="bg-[#020617]" value="LATE">LATE</option>
                <option className="bg-[#020617]" value="ON_LEAVE">ON LEAVE</option>
              </select>
            </div>

            {/* Department select filter (not needed if role faculty) */}
            {user.role !== UserRole.FACULTY && (
              <div className="flex items-center space-x-2 bg-[#020617]/50 px-3 py-1.5 rounded-lg border border-slate-800">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={deptFilter}
                  onChange={(e) => {
                    setDeptFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-transparent text-xs text-slate-200 border-none outline-none cursor-pointer"
                >
                  <option className="bg-[#020617]" value="all">All Departments</option>
                  {departments.map(d => (
                    <option key={d.id} className="bg-[#020617]" value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Date range selection */}
            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-[#020617]/50 border border-slate-800 rounded px-2.5 py-1 text-[11px] text-white focus:outline-none"
              />
              <span className="text-[10px] text-slate-500">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-[#020617]/50 border border-slate-800 rounded px-2.5 py-1 text-[11px] text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#020617]/40 text-slate-400 font-bold uppercase tracking-wider border-b border-white/5">
                <th className="p-4">Faculty Member</th>
                <th className="p-4">Department Sector</th>
                <th className="p-4">Logged Date</th>
                <th className="p-4">Session Period</th>
                <th className="p-4">Status</th>
                <th className="p-4">Comments / Remarks</th>
                {user.role !== UserRole.FACULTY && <th className="p-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {currentItems.length > 0 ? (
                currentItems.map((r) => (
                  <tr key={r.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4 font-bold text-white">{r.facultyName}</td>
                    <td className="p-4 text-slate-300">{r.departmentName}</td>
                    <td className="p-4 text-slate-300 font-mono">
                      {new Date(r.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 text-[10px] font-medium border border-white/5">
                        {r.session}
                      </span>
                    </td>
                    <td className="p-4">{getStatusBadge(r.status)}</td>
                    <td className="p-4 text-slate-400 italic font-medium max-w-xs truncate" title={r.comments}>
                      {r.comments || "-"}
                    </td>
                    {user.role !== UserRole.FACULTY && (
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => {
                              setTargetFacultyId(r.facultyProfileId);
                              setMarkDate(r.date);
                              setMarkSession(r.session);
                              setMarkStatus(r.status);
                              setMarkComments(r.comments || "");
                              setShowMarkForm(true);
                            }}
                            className="bg-white/5 hover:bg-white/10 text-slate-100 text-[10px] font-bold px-2.5 py-1.5 rounded-lg border border-white/5 hover:border-indigo-500/20 transition-all cursor-pointer"
                          >
                            Modify Log
                          </button>
                          <button
                            onClick={() => handleDeleteLog(r.id)}
                            className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 p-1.5 rounded-lg border border-rose-500/20 transition-all cursor-pointer"
                            title="Delete Log"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={user.role !== UserRole.FACULTY ? 7 : 6} className="p-8 text-center text-slate-500 font-semibold italic">
                    No matching attendance logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-white/5 flex items-center justify-between bg-[#020617]/20">
            <span className="text-xs text-slate-400">
              Showing <span className="font-bold text-white">{indexOfFirstItem + 1}</span> to <span className="font-bold text-white">{Math.min(indexOfLastItem, filteredRecords.length)}</span> of <span className="font-bold text-white">{filteredRecords.length}</span> results
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 bg-white/5 border border-white/5 rounded-lg hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 bg-white/5 border border-white/5 rounded-lg hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. MODAL: Log/Mark Attendance Dialog */}
      {showMarkForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#020617] border border-white/10 p-6 rounded-2xl max-w-md w-full shadow-2xl shadow-black/80 space-y-4">
            <div className="flex justify-between items-start border-b border-white/5 pb-3">
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">Log Attendance Registry</h4>
                <p className="text-[10px] text-slate-400">Direct database input of institutional presence</p>
              </div>
              <button 
                onClick={() => {
                  setShowMarkForm(false);
                  setMarkComments("");
                }} 
                className="text-slate-400 hover:text-white transition-colors cursor-pointer text-xs"
              >
                [Cancel]
              </button>
            </div>

            <form onSubmit={handleMarkAttendance} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Target Faculty Member</label>
                <select
                  value={targetFacultyId}
                  onChange={(e) => setTargetFacultyId(e.target.value)}
                  className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                >
                  {facultyList.map(f => (
                    <option key={f.id} className="bg-[#020617]" value={f.id}>{f.name} ({f.specialization})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Mark Date</label>
                  <input
                    type="date"
                    value={markDate}
                    onChange={(e) => setMarkDate(e.target.value)}
                    className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Session Period</label>
                  <select
                    value={markSession}
                    onChange={(e) => setMarkSession(e.target.value)}
                    className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option className="bg-[#020617]" value="Morning">Morning (AM Session)</option>
                    <option className="bg-[#020617]" value="Afternoon">Afternoon (PM Session)</option>
                    <option className="bg-[#020617]" value="Session 1">09:00 - 10:30 (Slot A)</option>
                    <option className="bg-[#020617]" value="Session 2">10:45 - 12:15 (Slot B)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Attendance Status</label>
                <select
                  value={markStatus}
                  onChange={(e: any) => setMarkStatus(e.target.value)}
                  className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                >
                  <option className="bg-[#020617]" value="PRESENT">PRESENT (Active on Duty)</option>
                  <option className="bg-[#020617]" value="ABSENT">ABSENT (Unnotified Away)</option>
                  <option className="bg-[#020617]" value="LATE">LATE (Delayed Entrance)</option>
                  <option className="bg-[#020617]" value="ON_LEAVE">ON LEAVE (Authorized Sabbatical)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Custom Comments / Audit Details</label>
                <textarea
                  rows={2}
                  value={markComments}
                  onChange={(e) => setMarkComments(e.target.value)}
                  placeholder="e.g., Medical certificate verified, or arrived delayed by 15 mins..."
                  className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl uppercase tracking-wider transition-colors cursor-pointer border border-indigo-400/20 shadow-lg shadow-indigo-600/10"
              >
                Log Registry Entry
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
