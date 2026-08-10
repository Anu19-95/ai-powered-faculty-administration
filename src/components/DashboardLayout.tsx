/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import necnLogo from "../assets/images/necn_logo_1783319252513.jpg";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import {
  LogOut,
  LayoutDashboard,
  Users,
  Calendar,
  Ticket,
  MessageSquare,
  ShieldCheck,
  Brain,
  AlertTriangle,
  CheckCircle,
  PlusCircle,
  XCircle,
  Search,
  Filter,
  User,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Award,
  BellRing,
  Building,
  BookOpen,
  Plus,
  Trash2,
  RefreshCw,
  Settings,
  Activity,
  Server
} from "lucide-react";
import { UserRole, LeaveStatus, ServiceNowStatus, ServiceNowPriority } from "../types/schema";
import DepartmentManagement from "./DepartmentManagement";
import SubjectManagement from "./SubjectManagement";
import ProfileManagement from "./ProfileManagement";
import AttendanceManagement from "./AttendanceManagement";
import TimetableManagement from "./TimetableManagement";
import AiIntelligenceModule from "./AiIntelligenceModule";
import ResearchPaperManagement from "./ResearchPaperManagement";
import PatentManagement from "./PatentManagement";
import FacultyPerformanceModule from "./FacultyPerformanceModule";

interface DashboardLayoutProps {
  user: any;
  onLogout: () => void;
}

type ActiveTab = 
  | "dashboard" 
  | "departments" 
  | "faculty" 
  | "subjects" 
  | "leaves" 
  | "servicenow" 
  | "chatbot" 
  | "audits" 
  | "profile"
  | "attendance"
  | "timetable"
  | "ai_intelligence"
  | "research"
  | "patents"
  | "performance";

export default function DashboardLayout({ user, onLogout }: DashboardLayoutProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [stats, setStats] = useState<any>(null);
  const [faculty, setFaculty] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [attendanceStats, setAttendanceStats] = useState<any>(null);
  const [timetables, setTimetables] = useState<any[]>([]);
  const [researchPapers, setResearchPapers] = useState<any[]>([]);
  const [patentsList, setPatentsList] = useState<any[]>([]);
  const [facultyPerformance, setFacultyPerformance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters
  const [facultySearch, setFacultySearch] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("all");

  // ServiceNow Incident Search & Filters
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketFilter, setTicketFilter] = useState("all"); // "all", "open", "in_progress", "resolved", "closed", "high", "critical"

  const filteredTickets = React.useMemo(() => {
    return tickets.filter(t => {
      // Apply Filter Chip
      if (ticketFilter === "open" && t.status !== ServiceNowStatus.NEW) {
        return false;
      }
      if (ticketFilter === "in_progress" && t.status !== ServiceNowStatus.IN_PROGRESS) {
        return false;
      }
      if (ticketFilter === "resolved" && t.status !== ServiceNowStatus.RESOLVED) {
        return false;
      }
      if (ticketFilter === "closed" && t.status !== ServiceNowStatus.CLOSED) {
        return false;
      }
      if (ticketFilter === "high" && t.priority !== ServiceNowPriority.HIGH) {
        return false;
      }
      if (ticketFilter === "critical" && t.priority !== ServiceNowPriority.CRITICAL) {
        return false;
      }

      // Apply Search Text (case-insensitive)
      if (ticketSearch.trim()) {
        const query = ticketSearch.toLowerCase();
        
        // Incident Number
        const matchNum = t.ticketNumber?.toLowerCase().includes(query);
        // Title (Short Description)
        const matchTitle = t.title?.toLowerCase().includes(query);
        // Description
        const matchDesc = t.description?.toLowerCase().includes(query);
        // State (Status)
        const matchState = t.status?.toLowerCase().includes(query);
        // Priority
        const matchPriority = t.priority?.toLowerCase().includes(query);
        // Submitter (Caller)
        const matchCaller = t.submitterName?.toLowerCase().includes(query);
        
        // Category can be checked from comments, title, description
        const matchInComments = Array.isArray(t.comments) && t.comments.some(c => typeof c === "string" && c.toLowerCase().includes(query));
        const matchCategory = query.length >= 3 && (
          matchInComments ||
          t.description?.toLowerCase().includes(query) ||
          t.title?.toLowerCase().includes(query)
        );

        return matchNum || matchTitle || matchDesc || matchState || matchPriority || matchCaller || matchCategory;
      }

      return true;
    });
  }, [tickets, ticketSearch, ticketFilter]);

  // ServiceNow configuration & sync state
  const [serviceNowConfig, setServiceNowConfig] = useState<any>(null);
  const [testingConnection, setTestingConnection] = useState(false);
  const [syncingDatabase, setSyncingDatabase] = useState(false);
  const [configResult, setConfigResult] = useState<{ success: boolean; message: string } | null>(null);

  // ServiceNow ticket creation form state
  const [showNewTicketDialog, setShowNewTicketDialog] = useState(false);
  const [newTicketTitle, setNewTicketTitle] = useState("");
  const [newTicketDesc, setNewTicketDesc] = useState("");
  const [newTicketPriority, setNewTicketPriority] = useState<ServiceNowPriority>(ServiceNowPriority.MEDIUM);

  // Leave Request creation form state (Faculty)
  const [showNewLeaveDialog, setShowNewLeaveDialog] = useState(false);
  const [newLeaveStart, setNewLeaveStart] = useState("");
  const [newLeaveEnd, setNewLeaveEnd] = useState("");
  const [newLeaveReason, setNewLeaveReason] = useState("");
  const [newLeaveType, setNewLeaveType] = useState<"CASUAL" | "SICK" | "DUTY_LEAVE">("SICK");

  // Selected leave request for AI Substitute recommendations
  const [selectedLeaveForAi, setSelectedLeaveForAi] = useState<any>(null);

  // Faculty CRUD form states (Admin)
  const [showFacultyForm, setShowFacultyForm] = useState(false);
  const [facultyFormMode, setFacultyFormMode] = useState<"create" | "edit">("create");
  const [editingFacultyId, setEditingFacultyId] = useState<string | null>(null);

  const [facFormEmployeeId, setFacFormEmployeeId] = useState("");
  const [facFormName, setFacFormName] = useState("");
  const [facFormEmail, setFacFormEmail] = useState("");
  const [facFormPhone, setFacFormPhone] = useState("");
  const [facFormGender, setFacFormGender] = useState("Other");
  const [facFormDesignation, setFacFormDesignation] = useState("");
  const [facFormQualification, setFacFormQualification] = useState("");
  const [facFormSpecialization, setFacFormSpecialization] = useState("");
  const [facFormExperience, setFacFormExperience] = useState(0);
  const [facFormDateOfJoining, setFacFormDateOfJoining] = useState("");
  const [facFormStatus, setFacFormStatus] = useState("ACTIVE");
  const [facFormDeptId, setFacFormDeptId] = useState("");
  const [aiSubstitutes, setAiSubstitutes] = useState<any[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  // Selected ServiceNow Ticket Detail panel state
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [newCommentText, setNewCommentText] = useState("");

  // AI Chatbot State
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<any[]>([
    {
      role: "model",
      parts: [{ text: `Hello ${user.name}! I am your AI Administrative Assistant. How can I assist you with faculty burnout analytics, workload allocation planning, or substitute scheduling recommendations?` }]
    }
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // Success notifications toast state
  const [toastMessage, setToastMessage] = useState("");

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage("");
    }, 4000);
  };

  const [hasInitialLoaded, setHasInitialLoaded] = useState(false);

  const fetchAllData = async (background = false) => {
    if (!background && !hasInitialLoaded) {
      setLoading(true);
    }
    try {
      const [
        statsRes,
        facultyRes,
        deptsRes,
        subjectsRes,
        leavesRes,
        ticketsRes,
        announcementsRes,
        attStatsRes,
        timetablesRes,
        researchRes,
        patentsRes,
        performanceRes
      ] = await Promise.all([
        fetch("/api/analytics/dashboard-stats"),
        fetch("/api/faculty/list"),
        fetch("/api/departments/list"),
        fetch("/api/subjects/list"),
        fetch("/api/leaves/list"),
        fetch("/api/servicenow/tickets"),
        fetch("/api/announcements/list"),
        fetch("/api/attendance/stats"),
        fetch("/api/timetables/list"),
        fetch("/api/research/list"),
        fetch("/api/patents/list"),
        fetch("/api/faculty/performance")
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (facultyRes.ok) setFaculty(await facultyRes.json());
      if (deptsRes.ok) setDepartments(await deptsRes.json());
      if (subjectsRes.ok) setSubjects(await subjectsRes.json());
      if (leavesRes.ok) {
        const leavesData = await leavesRes.json();
        setLeaves(Array.isArray(leavesData) ? leavesData : (leavesData.data || []));
      }
      if (ticketsRes.ok) setTickets(await ticketsRes.json());
      if (announcementsRes.ok) setAnnouncements(await announcementsRes.json());
      if (attStatsRes.ok) setAttendanceStats(await attStatsRes.json());
      if (timetablesRes.ok) setTimetables(await timetablesRes.json());
      if (researchRes.ok) setResearchPapers(await researchRes.json());
      if (patentsRes.ok) setPatentsList(await patentsRes.json());
      if (performanceRes.ok) setFacultyPerformance(await performanceRes.json());

      // If administrator or principal, fetch audit logs too
      if (user.role === UserRole.ADMIN || user.role === UserRole.PRINCIPAL) {
        const auditRes = await fetch("/api/audit-logs/list");
        if (auditRes.ok) setAudits(await auditRes.json());
      }
      
      // Fetch ServiceNow connection settings configuration
      await fetchServiceNowConfig();

      setHasInitialLoaded(true);
    } catch (err) {
      console.error("Error loading dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [user]);

  // Handle leave request submission (Faculty role)
  const [editingLeaveId, setEditingLeaveId] = useState<string | null>(null);

  const submitLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeaveStart || !newLeaveEnd || !newLeaveReason) {
      triggerToast("Please fill in all details");
      return;
    }

    try {
      const url = editingLeaveId ? `/api/leaves/${editingLeaveId}` : "/api/leaves/request";
      const method = editingLeaveId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: newLeaveStart,
          endDate: newLeaveEnd,
          reason: newLeaveReason,
          type: newLeaveType
        })
      });

      if (res.ok) {
        triggerToast(editingLeaveId ? "Leave request updated successfully!" : "Leave request filed successfully. AI substitute pre-routing scheduled!");
        setShowNewLeaveDialog(false);
        setNewLeaveStart("");
        setNewLeaveEnd("");
        setNewLeaveReason("");
        setEditingLeaveId(null);
        fetchAllData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "Failed to submit request.");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error communicating with leave requests API");
    }
  };

  const handleCancelLeave = async (id: string) => {
    if (!window.confirm("Are you sure you want to cancel this leave request?")) {
      return;
    }
    try {
      const res = await fetch(`/api/leaves/${id}/cancel`, {
        method: "POST"
      });
      if (res.ok) {
        triggerToast("Leave request cancelled successfully.");
        fetchAllData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "Failed to cancel request.");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error communicating with leave requests API");
    }
  };

  // Handle leave approval/rejection (HOD/Principal/Admin role)
  const processLeave = async (leaveRequestId: string, status: LeaveStatus, comments: string = "") => {
    try {
      const res = await fetch("/api/leaves/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leaveRequestId, status, comments })
      });

      if (res.ok) {
        triggerToast(`Leave request successfully ${status.toLowerCase()}!`);
        setSelectedLeaveForAi(null);
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch AI substitutes recommendations
  const getAiRecommendations = async (leave: any) => {
    setSelectedLeaveForAi(leave);
    setLoadingSubs(true);
    try {
      const res = await fetch(`/api/ai/substitutes/${leave.id}`);
      if (res.ok) {
        setAiSubstitutes(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSubs(false);
    }
  };

  // Submit ServiceNow Ticket (Any role)
  const submitServiceNowTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketTitle || !newTicketDesc) {
      alert("Please provide a title and description");
      return;
    }

    try {
      const res = await fetch("/api/servicenow/tickets/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTicketTitle,
          description: newTicketDesc,
          priority: newTicketPriority
        })
      });

      if (res.ok) {
        const created = await res.json();
        triggerToast(`ServiceNow ticket ${created.ticketNumber} opened successfully!`);
        setShowNewTicketDialog(false);
        setNewTicketTitle("");
        setNewTicketDesc("");
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchServiceNowConfig = async () => {
    try {
      const res = await fetch("/api/servicenow/config");
      if (res.ok) {
        setServiceNowConfig(await res.json());
      }
    } catch (err) {
      console.error("Error fetching ServiceNow config", err);
    }
  };

  const handleTestServiceNowConnection = async () => {
    setTestingConnection(true);
    setConfigResult(null);
    try {
      const res = await fetch("/api/servicenow/config/test", { method: "POST" });
      const result = await res.json();
      setConfigResult({ success: result.success, message: result.message });
      fetchServiceNowConfig();
      triggerToast(result.success ? "ServiceNow Connection Test Successful!" : "ServiceNow Connection Failed.");
      fetchAllData(true);
    } catch (err: any) {
      console.error(err);
      setConfigResult({ success: false, message: "Network error trying to connect to backend server." });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSyncServiceNowDatabase = async () => {
    setSyncingDatabase(true);
    try {
      const res = await fetch("/api/servicenow/config/sync", { method: "POST" });
      const result = await res.json();
      triggerToast(result.success ? `Successfully synced ${result.syncedCount} tickets!` : "Sync failed.");
      fetchServiceNowConfig();
      fetchAllData(true);
    } catch (err) {
      console.error(err);
      triggerToast("Error synchronizing ServiceNow database.");
    } finally {
      setSyncingDatabase(false);
    }
  };

  const handleSaveFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facFormName || !facFormEmail || !facFormDesignation || !facFormQualification) {
      triggerToast("Please populate all required fields (Name, Email, Designation, Qualification)");
      return;
    }

    const payload = {
      employeeId: facFormEmployeeId,
      name: facFormName,
      email: facFormEmail,
      phone: facFormPhone,
      gender: facFormGender,
      designation: facFormDesignation,
      qualification: facFormQualification,
      specialization: facFormSpecialization,
      experience: Number(facFormExperience) || 0,
      dateOfJoining: facFormDateOfJoining || new Date().toISOString().split("T")[0],
      status: facFormStatus,
      departmentId: facFormDeptId
    };

    try {
      const url = facultyFormMode === "create" ? "/api/faculty" : `/api/faculty/${editingFacultyId}`;
      const method = facultyFormMode === "create" ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        triggerToast(facultyFormMode === "create" ? "Faculty member created successfully!" : "Faculty member updated successfully!");
        setShowFacultyForm(false);
        // Clear state
        setFacFormEmployeeId("");
        setFacFormName("");
        setFacFormEmail("");
        setFacFormPhone("");
        setFacFormGender("Other");
        setFacFormDesignation("");
        setFacFormQualification("");
        setFacFormSpecialization("");
        setFacFormExperience(0);
        setFacFormDateOfJoining("");
        setFacFormStatus("ACTIVE");
        setFacFormDeptId("");
        fetchAllData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "Failed to save faculty member.");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error communicating with faculty API");
    }
  };

  const handleDeleteFaculty = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete Prof. ${name}? This action is soft-delete but will deactivate their user record.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/faculty/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        triggerToast(`Prof. ${name} deleted successfully.`);
        fetchAllData();
      } else {
        const err = await res.json();
        triggerToast(err.error || "Failed to delete faculty member.");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Error communicating with faculty API");
    }
  };

  // Add Comment on Ticket Detail panel
  const addTicketComment = async () => {
    if (!newCommentText.trim()) return;

    try {
      const res = await fetch("/api/servicenow/tickets/comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          comment: newCommentText
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setSelectedTicket(updated);
        setNewCommentText("");
        triggerToast("Technician comment logged.");
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Progress ticket status (Staff or Admin only)
  const advanceTicketStatus = async (status: ServiceNowStatus) => {
    try {
      const res = await fetch("/api/servicenow/tickets/update-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          status
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setSelectedTicket(updated);
        triggerToast(`Ticket status progressed to: ${status}`);
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Chatbot submit
  const sendChatMessage = async (e?: React.FormEvent, customQuery?: string) => {
    if (e) e.preventDefault();
    const query = customQuery || chatInput;
    if (!query.trim()) return;

    const userMessage = {
      role: "user",
      parts: [{ text: query }]
    };

    setChatHistory(prev => [...prev, userMessage]);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/ai/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          chatHistory: chatHistory
        })
      });

      if (res.ok) {
        const data = await res.json();
        setChatHistory(prev => [...prev, {
          role: "model",
          parts: [{ text: data.responseText }]
        }]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setChatLoading(false);
    }
  };

  // Filtered faculty list
  const filteredFacultyList = faculty.filter(f => {
    const sMatch = f.name.toLowerCase().includes(facultySearch.toLowerCase()) || 
                   f.specialization.toLowerCase().includes(facultySearch.toLowerCase());
    
    if (facultyFilter === "all") return sMatch;
    if (facultyFilter === "overloaded") return sMatch && f.totalHours >= 15;
    if (facultyFilter === "burnout") return sMatch && f.burnoutScore >= 60;
    return sMatch;
  });

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900/90 border-l-4 border-emerald-500 text-slate-100 px-4 py-3 rounded shadow-2xl flex items-center space-x-3 animate-bounce backdrop-blur">
          <BellRing className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Navigation Sidebar */}
      <aside className="w-64 bg-slate-950/40 border-r border-white/5 flex flex-col justify-between shrink-0 backdrop-blur-md">
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-8">
            <img 
              src={necnLogo} 
              alt="NECN Logo" 
              className="w-10 h-10 object-contain rounded-lg bg-white/5 p-0.5 border border-white/10"
              referrerPolicy="no-referrer"
            />
            <div>
              <h2 className="text-xs font-bold text-white tracking-wide uppercase leading-tight">Narayana Engineering College</h2>
              <span className="text-[9px] text-indigo-400 font-semibold tracking-wider uppercase font-mono mt-0.5 block">NECN Faculty Administration</span>
            </div>
          </div>

          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "dashboard"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Core Analytics</span>
            </button>

            <button
              onClick={() => setActiveTab("departments")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "departments"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Building className="w-4 h-4" />
              <span>Department Sectors</span>
            </button>

            <button
              onClick={() => setActiveTab("faculty")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "faculty"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Faculty Portfolios</span>
            </button>

            <button
              onClick={() => setActiveTab("subjects")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "subjects"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Course Syllabus</span>
            </button>

            <button
              onClick={() => setActiveTab("leaves")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "leaves"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Leave & Substitutes</span>
              {leaves.filter(l => l.status === "PENDING").length > 0 && (
                <span className="ml-auto bg-amber-500 text-slate-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                  {leaves.filter(l => l.status === "PENDING").length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("attendance")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "attendance"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Attendance Tracker</span>
            </button>

            <button
              onClick={() => setActiveTab("timetable")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "timetable"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Timetable Scheduler</span>
            </button>

            <button
              onClick={() => setActiveTab("servicenow")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "servicenow"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Ticket className="w-4 h-4" />
              <span>ServiceNow ITSM</span>
            </button>

            <button
              onClick={() => setActiveTab("chatbot")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "chatbot"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>AI Admin Chatbot</span>
            </button>

            <button
              onClick={() => setActiveTab("ai_intelligence")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "ai_intelligence"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Brain className="w-4 h-4 text-indigo-400" />
              <span className="flex items-center space-x-1.5">
                <span>AI Faculty Intel</span>
                <span className="bg-indigo-500 text-white text-[9px] px-1 py-0.2 rounded font-bold animate-pulse">PRO</span>
              </span>
            </button>

            <button
              onClick={() => setActiveTab("research")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "research"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              <span>Research Papers</span>
            </button>

            <button
              onClick={() => setActiveTab("patents")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "patents"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <TrendingUp className="w-4 h-4 text-amber-400" />
              <span>Patents & IP</span>
            </button>

            <button
              onClick={() => setActiveTab("performance")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === "performance"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
              }`}
            >
              <Award className="w-4 h-4 text-rose-400" />
              <span>Faculty Performance</span>
            </button>

            {(user.role === UserRole.ADMIN || user.role === UserRole.PRINCIPAL) && (
              <button
                onClick={() => setActiveTab("audits")}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  activeTab === "audits"
                    ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Audit Trail Logs</span>
              </button>
            )}
          </nav>
        </div>

        {/* User profile footer */}
        <div 
          onClick={() => setActiveTab("profile")}
          className={`p-6 border-t border-white/5 bg-[#020617]/40 cursor-pointer hover:bg-white/5 transition-all group ${
            activeTab === "profile" ? "bg-indigo-500/5 border-l-2 border-l-indigo-500" : ""
          }`}
          title="Configure Portfolio"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400 font-bold uppercase text-sm group-hover:border-indigo-400 transition-colors">
              {user.name.substring(0, 2)}
            </div>
            <div className="overflow-hidden">
              <h4 className="text-xs font-bold text-white truncate group-hover:text-indigo-300 transition-colors">{user.name}</h4>
              <p className="text-[10px] text-slate-400 tracking-wider font-semibold uppercase">{user.role}</p>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onLogout();
            }}
            className="mt-4 w-full flex items-center justify-center space-x-2 bg-white/5 hover:bg-white/10 text-slate-300 py-2 rounded-lg text-xs font-semibold transition-colors border border-white/5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Terminate Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content Stage */}
      <main className="flex-1 overflow-y-auto p-8 relative bg-gradient-to-b from-slate-950 to-[#020617]">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 mb-8 border-b border-white/5 gap-4">
          <div className="flex items-center space-x-4">
            <img 
              src={necnLogo} 
              alt="NECN Logo" 
              className="w-12 h-12 object-contain rounded-xl bg-white/5 p-1 border border-white/10 shadow-lg shadow-indigo-500/5 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[9px] bg-indigo-500/10 border border-indigo-400/20 text-indigo-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">
                  Autonomous
                </span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                  Narayana Engineering College Faculty Administration System
                </span>
              </div>
              <h1 className="text-2xl font-extrabold text-white uppercase tracking-tight mt-1">
                {activeTab === "dashboard" && "Institutional Analytics Dashboard"}
                {activeTab === "departments" && "Department Sectors Directory"}
                {activeTab === "faculty" && "Faculty Portfolios & Capacity Planning"}
                {activeTab === "subjects" && "Course Syllabus Catalog"}
                {activeTab === "leaves" && "Sabbatical & Substitute Scheduling"}
                {activeTab === "servicenow" && "ServiceNow Integration Desk"}
                {activeTab === "chatbot" && "AI Executive Administrative Copilot"}
                {activeTab === "audits" && "System Audit Log & Security Trail"}
                {activeTab === "profile" && "Institutional Portfolio & Security Configuration"}
                {activeTab === "research" && "Peer-Reviewed Research Publications Registry"}
                {activeTab === "patents" && "Institutional Patents & Intellectual Property Registry"}
                {activeTab === "performance" && "Faculty Multi-Dimensional Performance Analytics"}
              </h1>
              <p className="text-xs text-slate-400 mt-1.5">
                Active Session: <span className="text-indigo-400 font-semibold">{user.name}</span> | Institution Role: <span className="text-indigo-400 font-semibold uppercase">{user.role}</span>
                {user.role === UserRole.HOD && user.selectedDepartment && (
                  <> | Department Sector: <span className="text-emerald-400 font-bold uppercase">{user.selectedDepartment}</span></>
                )}
              </p>
            </div>
          </div>

          {/* Quick Info pills */}
          <div className="mt-4 md:mt-0 flex items-center space-x-3">
            <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-400/20 text-emerald-400 text-[10px] font-bold rounded-full uppercase tracking-wider">
              ● System Online
            </span>
            <span className="px-3 py-1 bg-white/5 border border-white/10 text-slate-300 text-[10px] font-mono rounded-full uppercase tracking-wider">
              SDK: Google-GenAI ^2.4.0
            </span>
          </div>
        </header>

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 bg-white/5 border border-white/10 rounded-2xl animate-pulse"></div>
              ))}
            </div>
            <div className="h-64 bg-white/5 border border-white/10 rounded-2xl animate-pulse"></div>
          </div>
        ) : (
          <>
            {/* ==================================================
                TAB 1: CORE ANALYTICS DASHBOARD
                ================================================== */}
            {activeTab === "dashboard" && stats && (
              <div className="space-y-8 animate-fade-in">
                
                {/* Announcements Banner */}
                {announcements.length > 0 && (
                  <div className="bg-gradient-to-r from-indigo-950/40 to-slate-950/40 border border-indigo-500/10 p-5 rounded-2xl flex items-start space-x-4">
                    <div className="p-2 bg-indigo-500/10 border border-white/5 text-indigo-400 rounded-xl mt-0.5">
                      <BellRing className="w-5 h-5 animate-bounce" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white uppercase tracking-wider">Institutional Bulletin Board</h4>
                      <div className="mt-2 space-y-3">
                        {announcements.map(ann => (
                          <div key={ann.id} className="text-xs text-slate-300 leading-relaxed border-l-2 border-indigo-500/50 pl-3">
                            <span className="font-semibold text-white block">{ann.title}</span>
                            {ann.content}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}                 {/* Cognitive KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {user.role === UserRole.ADMIN && (
                    <>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Departments</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{departments.length}</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Active academic sectors.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Active Faculty</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{stats.totalFaculty}</h3>
                        <p className="text-[10px] text-slate-500 mt-1">CSE, EEE & ME engineering.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Subjects</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{subjects.length || 12}</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Course syllabus listings.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Avg Institution Burnout</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{stats.avgBurnout}%</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Heuristic institute average.</p>
                      </div>
                    </>
                  )}

                  {user.role === UserRole.PRINCIPAL && (
                    <>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Department Overview</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{departments.length} Sectors</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Active academic structures.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Faculty Distribution</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{stats.totalFaculty} Chairs</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Assigned staff members.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Research Publications</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{stats.publications}</h3>
                        <p className="text-[10px] text-emerald-400 font-semibold mt-1 flex items-center">+{stats.patents} Patents granted.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Institutional Burnout</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{stats.avgBurnout}%</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Average fatigue coefficient.</p>
                      </div>
                    </>
                  )}

                  {user.role === UserRole.HOD && (
                    <>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Faculty Count</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">
                          {faculty.filter(f => f.departmentId === user.departmentId || f.departmentName === user.selectedDepartment).length || 3}
                        </h3>
                        <p className="text-[10px] text-slate-500 mt-1">Personnel inside your department.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Department Courses</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">
                          {subjects.filter(s => s.departmentId === user.departmentId).length || 4}
                        </h3>
                        <p className="text-[10px] text-slate-500 mt-1">Active syllabus items.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Leaves</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">
                          {leaves.filter(l => l.status === "PENDING").length}
                        </h3>
                        <p className="text-[10px] text-slate-500 mt-1">Requires substitute routing.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sector Stress Index</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">42%</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Current departmental average.</p>
                      </div>
                    </>
                  )}

                  {user.role === UserRole.FACULTY && (
                    <>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assigned Subjects</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">
                          {subjects.filter(s => s.assignedFacultyId === user.id || s.assignedFacultyName === user.name).length || 2}
                        </h3>
                        <p className="text-[10px] text-slate-500 mt-1">Syllabus loads assigned to you.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Weekly Lectures</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{stats.personalStats?.teachingHours || 12} hrs</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Total weekly contact periods.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">My Burnout Index</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{stats.personalStats?.burnoutScore || 25}/100</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Predicted health stress rating.</p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sabbaticals Filed</span>
                        <h3 className="text-3xl font-extrabold text-white mt-2">{leaves.length}</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Leave applications processed.</p>
                      </div>
                    </>
                  )}
                </div>

                {/* ==================================================
                    PHASE 4: OPERATIONAL METRICS & SCHEDULING STATUS
                    ================================================== */}
                <div className="space-y-3 animate-fade-in">
                  <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Operational Trackers & Scheduling Status</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* ADMIN DASHBOARD VIEW */}
                    {user.role === UserRole.ADMIN && (
                      <>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Leave Applications</span>
                          <h3 className="text-3xl font-extrabold text-white mt-2">
                            {leaves.filter(l => l.status === "PENDING").length} Requests
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Awaiting substitute routing and validation.</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Daily Attendance Summary</span>
                          <h3 className="text-3xl font-extrabold text-emerald-400 mt-2">
                            {attendanceStats ? `${attendanceStats.overallRate}%` : "92%"}
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Average institutional daily compliance rate.</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Timetable Scheduled Slots</span>
                          <h3 className="text-3xl font-extrabold text-indigo-400 mt-2">
                            {timetables.length} Active Slots
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Classrooms booked on weekly schedule matrix.</p>
                        </div>
                      </>
                    )}

                    {/* PRINCIPAL DASHBOARD VIEW */}
                    {user.role === UserRole.PRINCIPAL && (
                      <>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Institution Attendance Index</span>
                          <h3 className="text-3xl font-extrabold text-emerald-400 mt-2">
                            {attendanceStats ? `${attendanceStats.overallRate}%` : "92%"}
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Active compliance monitoring indicator.</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Leave Approval Queue</span>
                          <h3 className="text-3xl font-extrabold text-white mt-2">
                            {leaves.filter(l => l.status === "PENDING").length} Awaiting
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Sabbatical requests needing executive attention.</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Timetable Overview</span>
                          <h3 className="text-3xl font-extrabold text-indigo-400 mt-2">
                            {timetables.length} Allocated
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Total periods scheduled across all sectors.</p>
                        </div>
                      </>
                    )}

                    {/* HOD DASHBOARD VIEW */}
                    {user.role === UserRole.HOD && (
                      <>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Department Attendance Rate</span>
                          <h3 className="text-3xl font-extrabold text-emerald-400 mt-2">
                            {(() => {
                              const deptSummary = attendanceStats?.departmentSummaries?.find((d: any) => d.departmentId === user.departmentId);
                              return deptSummary ? `${deptSummary.rate}%` : "90%";
                            })()}
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Compliance average within your department sector.</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Faculty Leaves</span>
                          <h3 className="text-3xl font-extrabold text-white mt-2">
                            {leaves.filter(l => l.status === "PENDING" && l.departmentId === user.departmentId).length} Pending
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Requires local substitution evaluation.</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Department Timetable Slots</span>
                          <h3 className="text-3xl font-extrabold text-indigo-400 mt-2">
                            {timetables.filter(t => t.departmentId === user.departmentId).length} Slots
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Allocated class hours in current term schedule.</p>
                        </div>
                      </>
                    )}

                    {/* FACULTY DASHBOARD VIEW */}
                    {user.role === UserRole.FACULTY && (
                      <>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">My Attendance Compliance</span>
                          <h3 className="text-3xl font-extrabold text-emerald-400 mt-2">
                            96%
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Excellent compliance coefficient maintained.</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">My Leave Requests Status</span>
                          <h3 className="text-xl font-extrabold text-white mt-2.5 truncate">
                            {(() => {
                              const myProf = faculty.find(f => f.userId === user.id);
                              const myRequests = leaves.filter(l => l.facultyProfileId === myProf?.id);
                              if (myRequests.length === 0) return "No Leaves Filed";
                              const latest = myRequests[myRequests.length - 1];
                              return `${latest.type}: ${latest.status}`;
                            })()}
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Status audit of latest submitted request.</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-black/10">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">My Weekly Scheduled Classes</span>
                          <h3 className="text-3xl font-extrabold text-indigo-400 mt-2">
                            {(() => {
                              const myProf = faculty.find(f => f.userId === user.id);
                              return timetables.filter(t => t.facultyProfileId === myProf?.id).length;
                            })()} Lectures
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-1">Current teaching sessions on calendar.</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Dynamic AI warning panel */}
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl space-y-4 shadow-xl shadow-black/10">
                  <div className="flex items-center space-x-2.5 text-amber-400">
                    <Brain className="w-5 h-5 animate-pulse" />
                    <span className="text-xs font-bold tracking-wider uppercase">AI Cognitive Alerts & Decision Support</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-rose-500/5 border border-rose-500/20 rounded-xl space-y-2">
                      <div className="flex items-center space-x-2 text-rose-400 text-xs font-bold uppercase tracking-wider">
                        <AlertTriangle className="w-4 h-4 animate-bounce" />
                        <span>Critical Burnout & Attrition Threat</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        **Dr. John von Neumann** teaches 20 contact hours/week with zero sabbatical periods. 
                        Burnout Coefficient is **82/100** with a predicted **85% Attrition Risk** within the 
                        next 30 days. Action: Relieve CS101 lab classes.
                      </p>
                    </div>

                    <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl space-y-2">
                      <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                        <CheckCircle className="w-4 h-4" />
                        <span>Workload Recommendation Engine</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        **Prof. Grace Hopper** is currently teaching 9 hours/week. She has high specialization 
                        compatibility (98% match) with Neumann's CS101 curriculum and 7 hours of spare scheduling capacity.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Simulated Custom Visual Workload Chart */}
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl space-y-4 shadow-xl shadow-black/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider">Workload Hours Allocation by Department</h3>
                      <p className="text-[10px] text-slate-400 mt-0.5">Automated distribution audits of teaching contact load</p>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">Matrix Variance: 3.42</span>
                  </div>

                  {/* SVG Chart */}
                  <div className="h-64 flex flex-col justify-end">
                    <div className="grid grid-cols-4 gap-6 items-end h-48 px-8">
                      {/* Turing */}
                      <div className="flex flex-col items-center group">
                        <div className="w-full bg-[#020617]/40 rounded-t-lg h-full flex flex-col justify-end overflow-hidden border border-white/5">
                          <div className="bg-indigo-500 w-full h-[30%] transition-all group-hover:bg-indigo-400"></div>
                        </div>
                        <span className="text-xs font-semibold text-white mt-2">Dr. Turing</span>
                        <span className="text-[10px] text-slate-500">6 hrs (Optimal)</span>
                      </div>
                      {/* Hopper */}
                      <div className="flex flex-col items-center group">
                        <div className="w-full bg-[#020617]/40 rounded-t-lg h-full flex flex-col justify-end overflow-hidden border border-white/5">
                          <div className="bg-indigo-500 w-full h-[45%] transition-all group-hover:bg-indigo-400"></div>
                        </div>
                        <span className="text-xs font-semibold text-white mt-2">Prof. Hopper</span>
                        <span className="text-[10px] text-slate-500">9 hrs (Optimal)</span>
                      </div>
                      {/* John von Neumann */}
                      <div className="flex flex-col items-center group">
                        <div className="w-full bg-[#020617]/40 rounded-t-lg h-full flex flex-col justify-end overflow-hidden border border-white/5">
                          <div className="bg-rose-500 w-full h-[100%] transition-all group-hover:bg-rose-400 animate-pulse"></div>
                        </div>
                        <span className="text-xs font-semibold text-white mt-2">Dr. von Neumann</span>
                        <span className="text-[10px] text-rose-400 font-semibold">20 hrs (Critical)</span>
                      </div>
                      {/* Richard Feynman */}
                      <div className="flex flex-col items-center group">
                        <div className="w-full bg-[#020617]/40 rounded-t-lg h-full flex flex-col justify-end overflow-hidden border border-white/5">
                          <div className="bg-indigo-500 w-full h-[30%] transition-all group-hover:bg-indigo-400"></div>
                        </div>
                        <span className="text-xs font-semibold text-white mt-2">Prof. Feynman</span>
                        <span className="text-[10px] text-slate-500">6 hrs (Optimal)</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ==================================================
                    PHASE 6: RESEARCH, PATENTS & PERFORMANCE STANDINGS
                    ================================================== */}
                <div className="space-y-4 animate-fade-in border-t border-white/5 pt-6">
                  <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center space-x-2">
                    <Award className="w-4 h-4 text-indigo-400" />
                    <span>AI-Powered Research, Patents & Institutional Standings</span>
                  </h3>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Column 1: Research & Patent Stats */}
                    <div className="bg-gradient-to-br from-[#0c0f24] to-slate-950 border border-white/10 p-5 rounded-2xl flex flex-col justify-between shadow-xl space-y-4">
                      <div>
                        <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-widest">Invention Portfolio</span>
                        <h4 className="text-sm font-bold text-white mt-0.5">Publications & Patents Telemetry</h4>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-center">
                          <span className="text-[10px] text-slate-400 uppercase block font-bold">Research Papers</span>
                          <span className="text-xl font-mono font-bold text-white">{researchPapers.length}</span>
                        </div>
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-center">
                          <span className="text-[10px] text-slate-400 uppercase block font-bold">Patents Registered</span>
                          <span className="text-xl font-mono font-bold text-emerald-400">{patentsList.length}</span>
                        </div>
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 col-span-2 text-center">
                          <span className="text-[10px] text-slate-400 uppercase block font-bold">Total Citations Index</span>
                          <span className="text-base font-mono font-bold text-amber-400">
                            {researchPapers.reduce((acc, curr) => acc + (curr.citationCount || 0), 0)} Citations
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-1 text-xs">
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-300 font-medium">Scopus Indexed Ratio</span>
                          <span className="font-mono text-indigo-300 font-bold">
                            {Math.round((researchPapers.filter(p => p.scopusIndexed).length / (researchPapers.length || 1)) * 100)}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-300 font-medium">SCI Indexed Publications</span>
                          <span className="font-mono text-indigo-300 font-bold">
                            {researchPapers.filter(p => p.sci).length} Papers
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Column 2: Department Research Index Chart */}
                    <div className="bg-slate-900/40 border border-white/5 p-5 rounded-2xl flex flex-col justify-between shadow-xl">
                      <div>
                        <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-widest">Comparative Index</span>
                        <h4 className="text-sm font-bold text-white mt-0.5">Departmental Citations & Output</h4>
                      </div>

                      <div className="h-44 w-full mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            layout="vertical"
                            data={departments.map(d => {
                              const deptPapers = researchPapers.filter(p => p.departmentId === d.id);
                              const deptCitations = deptPapers.reduce((acc, curr) => acc + (curr.citationCount || 0), 0);
                              return {
                                name: d.code || d.name.substring(0, 4).toUpperCase(),
                                Citations: deptCitations,
                                Papers: deptPapers.length
                              };
                            })}
                            margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                          >
                            <XAxis type="number" tick={{ fill: "#94a3b8", fontSize: 9 }} axisLine={false} />
                            <YAxis dataKey="name" type="category" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} />
                            <Tooltip
                              contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px" }}
                              labelStyle={{ fontSize: "10px", color: "#fff" }}
                              itemStyle={{ fontSize: "10px" }}
                            />
                            <Bar dataKey="Citations" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={12} />
                            <Bar dataKey="Papers" fill="#10b981" radius={[0, 4, 4, 0]} barSize={6} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Column 3: Top Researchers & Performance Rankings */}
                    <div className="bg-slate-900/40 border border-white/5 p-5 rounded-2xl flex flex-col justify-between shadow-xl">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <div>
                          <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-widest">Standing Leaderboard</span>
                          <h4 className="text-sm font-bold text-white">Top Researcher Standings</h4>
                        </div>
                        <button
                          onClick={() => setActiveTab("performance")}
                          className="text-[10px] text-indigo-400 font-semibold hover:underline"
                        >
                          View All
                        </button>
                      </div>

                      <div className="space-y-2.5 mt-3 max-h-[160px] overflow-y-auto pr-1">
                        {facultyPerformance
                          .sort((a, b) => b.researchScore - a.researchScore)
                          .slice(0, 3)
                          .map((fac, idx) => (
                            <div key={fac.facultyProfileId} className="flex items-center justify-between p-2 bg-[#020617]/40 rounded-xl border border-white/5">
                              <div className="flex items-center space-x-2 truncate">
                                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-mono font-bold shrink-0 ${
                                  idx === 0 ? "bg-amber-500 text-slate-950" :
                                  idx === 1 ? "bg-slate-300 text-slate-950" :
                                  "bg-amber-700 text-white"
                                }`}>
                                  {idx + 1}
                                </span>
                                <div className="truncate">
                                  <span className="text-xs font-semibold text-white block truncate">{fac.name}</span>
                                  <span className="text-[9px] text-slate-400 block truncate">{fac.departmentCode} • {fac.designation}</span>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-xs font-mono font-bold text-emerald-400 block">{fac.researchScore}</span>
                                <span className="text-[8px] text-slate-500 font-semibold uppercase block">Research Score</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* ==================================================
                TAB: DEPARTMENT SECTORS
                ================================================== */}
            {activeTab === "departments" && (
              <DepartmentManagement user={user} triggerToast={triggerToast} onRefresh={fetchAllData} />
            )}

            {/* ==================================================
                TAB 2: FACULTY PORTFOLIOS
                ================================================== */}
            {activeTab === "faculty" && (
              <div className="space-y-6 animate-fade-in">
                
                {/* Filters Row */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={facultySearch}
                      onChange={(e) => setFacultySearch(e.target.value)}
                      placeholder="Search specialization or faculty name..."
                      className="w-full bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 placeholder-slate-500"
                    />
                  </div>

                  <div className="flex items-center space-x-3 shrink-0">
                    <Filter className="w-4 h-4 text-slate-400" />
                    <select
                      value={facultyFilter}
                      onChange={(e) => setFacultyFilter(e.target.value)}
                      className="bg-white/5 border border-white/10 text-xs py-2 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
                    >
                      <option className="bg-[#020617] text-slate-200" value="all">All Faculty Status</option>
                      <option className="bg-[#020617] text-slate-200" value="overloaded">Teaching Burden (Overloaded)</option>
                      <option className="bg-[#020617] text-slate-200" value="burnout">Critical Stress (Burnout &gt; 60)</option>
                    </select>

                    {user.role === "ADMIN" && (
                      <button
                        onClick={() => {
                          setFacultyFormMode("create");
                          setEditingFacultyId(null);
                          setFacFormEmployeeId("");
                          setFacFormName("");
                          setFacFormEmail("");
                          setFacFormPhone("");
                          setFacFormGender("Other");
                          setFacFormDesignation("");
                          setFacFormQualification("");
                          setFacFormSpecialization("");
                          setFacFormExperience(0);
                          setFacFormDateOfJoining(new Date().toISOString().split("T")[0]);
                          setFacFormStatus("ACTIVE");
                          setFacFormDeptId(departments[0]?.id || "");
                          setShowFacultyForm(true);
                        }}
                        className="bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold py-2 px-3.5 rounded-xl flex items-center space-x-1 shadow-lg shadow-indigo-500/20 cursor-pointer transition-all"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Faculty</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Faculty Profiles Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredFacultyList.map((f, idx) => (
                    <div key={idx} className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl space-y-4 hover:border-indigo-500/30 transition-all flex flex-col justify-between shadow-xl shadow-black/10">
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-base font-bold text-white">{f.name}</h3>
                            <span className="text-[10px] font-semibold text-indigo-400 tracking-wider uppercase mt-1 block">
                              {f.designation} | {f.departmentName}
                            </span>
                          </div>

                          <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                             f.attritionRisk === "High" ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" :
                             f.attritionRisk === "Medium" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                             "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          }`}>
                            Attrition Risk: {f.attritionRisk}
                          </span>
                        </div>

                        <div className="text-xs text-slate-300 space-y-1">
                          <p><span className="text-slate-500">Credentials:</span> {f.qualification}</p>
                          <p><span className="text-slate-500">Expertise:</span> {f.specialization}</p>
                          <p><span className="text-slate-500">Phone:</span> {f.phone || "N/A"}</p>
                        </div>

                        {/* Workload Progress meter */}
                        <div className="space-y-1 pt-2">
                          <div className="flex justify-between text-[11px] font-semibold">
                            <span className="text-slate-400">Semester Workload Allocation</span>
                            <span className={`${f.totalHours >= 18 ? "text-rose-400" : "text-slate-300"}`}>
                              {f.totalHours} hrs / week
                            </span>
                          </div>
                          <div className="w-full bg-[#020617]/50 h-2 rounded-full overflow-hidden border border-white/5">
                            <div
                              style={{ width: `${Math.min(100, (f.totalHours / 20) * 100)}%` }}
                              className={`h-full ${f.totalHours >= 18 ? "bg-rose-500" : f.totalHours >= 14 ? "bg-amber-500" : "bg-indigo-500"}`}
                            ></div>
                          </div>
                        </div>

                        {/* Burnout Score Meter */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-semibold">
                            <span className="text-slate-400">Predictive Burnout Risk Index</span>
                            <span className={`${f.burnoutScore >= 70 ? "text-rose-400 font-extrabold" : "text-slate-300"}`}>
                              {f.burnoutScore}/100
                            </span>
                          </div>
                          <div className="w-full bg-[#020617]/50 h-2 rounded-full overflow-hidden border border-white/5">
                            <div
                              style={{ width: `${f.burnoutScore}%` }}
                              className={`h-full ${f.burnoutScore >= 70 ? "bg-rose-500 animate-pulse" : f.burnoutScore >= 45 ? "bg-amber-500" : "bg-emerald-500"}`}
                            ></div>
                          </div>
                        </div>
                      </div>

                      {/* Action trigger button */}
                      <div className="pt-3 border-t border-white/5 flex flex-col gap-2">
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                          <span>Ref ID: {f.id}</span>
                          <span>Emp ID: {f.employeeId || "N/A"}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          {user.role === "ADMIN" ? (
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => {
                                  setFacultyFormMode("edit");
                                  setEditingFacultyId(f.id);
                                  setFacFormEmployeeId(f.employeeId || "");
                                  setFacFormName(f.name);
                                  setFacFormEmail(f.email);
                                  setFacFormPhone(f.phone || "");
                                  setFacFormGender(f.gender || "Other");
                                  setFacFormDesignation(f.designation);
                                  setFacFormQualification(f.qualification);
                                  setFacFormSpecialization(f.specialization || "");
                                  setFacFormExperience(f.experience || 0);
                                  setFacFormDateOfJoining(f.dateOfJoining || "");
                                  setFacFormStatus(f.status || "ACTIVE");
                                  setFacFormDeptId(f.departmentId || "");
                                  setShowFacultyForm(true);
                                }}
                                className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 rounded-lg transition-all text-[11px] font-semibold cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteFaculty(f.id, f.name)}
                                className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg transition-all text-[11px] font-semibold cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          ) : (
                            <div></div>
                          )}
                          <button
                            onClick={() => {
                              setActiveTab("chatbot");
                              sendChatMessage(undefined, `Analyze burnout and substitute recommendations for Prof. ${f.name}`);
                            }}
                            className="text-indigo-400 font-semibold hover:text-indigo-300 flex items-center space-x-1"
                          >
                            <span>Ask AI Assistant</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Faculty CRUD Modal */}
                {showFacultyForm && (
                  <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
                    <div className="bg-slate-900/95 border border-white/10 rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl relative">
                      <div className="flex justify-between items-center pb-3 border-b border-white/5">
                        <h4 className="text-base font-bold text-white">
                          {facultyFormMode === "create" ? "Add New Faculty Profile" : "Modify Faculty Profile"}
                        </h4>
                        <button
                          onClick={() => setShowFacultyForm(false)}
                          className="text-slate-400 hover:text-white transition-colors cursor-pointer text-xs"
                        >
                          [Close]
                        </button>
                      </div>

                      <form onSubmit={handleSaveFaculty} className="space-y-4 text-xs text-slate-300">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Faculty Name *</label>
                            <input
                              type="text"
                              required
                              value={facFormName}
                              onChange={(e) => setFacFormName(e.target.value)}
                              placeholder="e.g. Prof. Alan Turing"
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Email Address *</label>
                            <input
                              type="email"
                              required
                              value={facFormEmail}
                              onChange={(e) => setFacFormEmail(e.target.value)}
                              placeholder="e.g. alan.turing@edu.com"
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Employee ID</label>
                            <input
                              type="text"
                              value={facFormEmployeeId}
                              onChange={(e) => setFacFormEmployeeId(e.target.value)}
                              placeholder="e.g. EMP-101"
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Phone Number</label>
                            <input
                              type="text"
                              value={facFormPhone}
                              onChange={(e) => setFacFormPhone(e.target.value)}
                              placeholder="e.g. +1 555-0101"
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Gender</label>
                            <select
                              value={facFormGender}
                              onChange={(e) => setFacFormGender(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            >
                              <option className="bg-[#020617] text-white" value="Male">Male</option>
                              <option className="bg-[#020617] text-white" value="Female">Female</option>
                              <option className="bg-[#020617] text-white" value="Other">Other</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Designation *</label>
                            <input
                              type="text"
                              required
                              value={facFormDesignation}
                              onChange={(e) => setFacFormDesignation(e.target.value)}
                              placeholder="e.g. Associate Professor"
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Qualification *</label>
                            <input
                              type="text"
                              required
                              value={facFormQualification}
                              onChange={(e) => setFacFormQualification(e.target.value)}
                              placeholder="e.g. PhD Computer Science"
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Specialization</label>
                            <input
                              type="text"
                              value={facFormSpecialization}
                              onChange={(e) => setFacFormSpecialization(e.target.value)}
                              placeholder="e.g. Distributed Computing"
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Experience (Years)</label>
                            <input
                              type="number"
                              value={facFormExperience}
                              onChange={(e) => setFacFormExperience(Number(e.target.value))}
                              placeholder="e.g. 5"
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Date of Joining</label>
                            <input
                              type="date"
                              value={facFormDateOfJoining}
                              onChange={(e) => setFacFormDateOfJoining(e.target.value)}
                              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-semibold text-slate-400 uppercase">Department *</label>
                            <select
                              value={facFormDeptId}
                              onChange={(e) => setFacFormDeptId(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            >
                              {departments.map((d) => (
                                <option key={d.id} className="bg-[#020617]" value={d.id}>
                                  {d.name} ({d.code})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex justify-end space-x-3 pt-3 border-t border-white/5">
                          <button
                            type="button"
                            onClick={() => setShowFacultyForm(false)}
                            className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl text-xs font-semibold text-slate-300 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
                          >
                            Save Profile
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================================================
                TAB: COURSE SYLLABUS LISTING
                ================================================== */}
            {activeTab === "subjects" && (
              <SubjectManagement user={user} triggerToast={triggerToast} onRefresh={fetchAllData} />
            )}

            {/* ==================================================
                TAB: PORTFOLIO & PROFILE SETTINGS
                ================================================== */}
            {activeTab === "profile" && (
              <ProfileManagement 
                triggerToast={triggerToast} 
                onProfileUpdate={(newName) => { 
                  user.name = newName; 
                  fetchAllData(); 
                }} 
              />
            )}

            {/* ==================================================
                TAB 3: LEAVE & SUBSTITUTES MANAGEMENT
                ================================================== */}
            {activeTab === "leaves" && (
              <div className="space-y-6 animate-fade-in">
                
                {/* Faculty quick submit leave button */}
                {user.role === UserRole.FACULTY && (
                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        setEditingLeaveId(null);
                        setNewLeaveStart("");
                        setNewLeaveEnd("");
                        setNewLeaveReason("");
                        setNewLeaveType("SICK");
                        setShowNewLeaveDialog(true);
                      }}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center space-x-2 shadow-lg shadow-indigo-600/10 border border-indigo-400/20 cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>File Leave Request</span>
                    </button>
                  </div>
                )}

                {/* Leave Requests Table */}
                <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden shadow-xl shadow-black/10">
                  <div className="p-5 border-b border-white/5 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">Leave Applications Registry</h3>
                    <span className="text-xs text-slate-400 font-semibold">
                      {leaves.filter(l => l.status === "PENDING").length} awaiting cognitive validation
                    </span>
                  </div>

                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#020617]/40 text-slate-400 font-bold uppercase tracking-wider border-b border-white/5">
                        <th className="p-4">Faculty Applicant</th>
                        <th className="p-4">Department</th>
                        <th className="p-4">Duration</th>
                        <th className="p-4">Reason / Type</th>
                        <th className="p-4">Workflow Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {leaves.map((l, idx) => (
                        <tr key={idx} className="hover:bg-white/5">
                          <td className="p-4 font-semibold text-white">{l.facultyName}</td>
                          <td className="p-4 text-slate-300">{l.departmentName}</td>
                          <td className="p-4 text-slate-300">
                            {l.startDate} to {l.endDate}
                          </td>
                          <td className="p-4">
                            <span className="font-semibold text-white">{l.type}</span>: {l.reason}
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              l.status === LeaveStatus.APPROVED ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                              l.status === LeaveStatus.REJECTED ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" :
                              "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}>
                              {l.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end space-x-2">
                              {l.status === LeaveStatus.PENDING && (user.role === UserRole.HOD || user.role === UserRole.PRINCIPAL || user.role === UserRole.ADMIN) && (
                                <button
                                  onClick={() => getAiRecommendations(l)}
                                  className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-indigo-500/20 flex items-center space-x-1.5 transition-colors cursor-pointer"
                                >
                                  <Brain className="w-3.5 h-3.5 text-indigo-400" />
                                  <span>Evaluate AI Substitutes</span>
                                </button>
                              )}

                              {l.status === LeaveStatus.PENDING && (user.role === UserRole.FACULTY || user.role === UserRole.ADMIN) && (
                                <>
                                  <button
                                    onClick={() => {
                                      setEditingLeaveId(l.id);
                                      setNewLeaveStart(l.startDate);
                                      setNewLeaveEnd(l.endDate);
                                      setNewLeaveReason(l.reason);
                                      setNewLeaveType(l.type as any);
                                      setShowNewLeaveDialog(true);
                                    }}
                                    className="bg-white/5 hover:bg-white/10 text-slate-200 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-white/10 transition-colors cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleCancelLeave(l.id)}
                                    className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-rose-500/20 transition-colors cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}

                              {l.status !== LeaveStatus.PENDING && (
                                <span className="text-slate-500 font-mono">-</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* AI Substitutes Recommendation Panel (Drawer) */}
                {selectedLeaveForAi && (
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl space-y-6 shadow-2xl shadow-black/20">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center space-x-2 text-indigo-400">
                          <Brain className="w-5 h-5 animate-pulse" />
                          <h4 className="text-sm font-bold uppercase tracking-wider">AI Substitute & Conflict Engine Summary</h4>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Analyzing substitute matching constraints for **Prof. {selectedLeaveForAi.facultyName}** ({selectedLeaveForAi.startDate} to {selectedLeaveForAi.endDate})
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedLeaveForAi(null)}
                        className="text-slate-400 hover:text-white text-xs"
                      >
                        [Dismiss Window]
                      </button>
                    </div>

                    {loadingSubs ? (
                      <div className="flex items-center space-x-3 text-xs text-slate-400">
                        <span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></span>
                        <span>Evaluating curricular match coefficients and room collision overlaps...</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Recommendations List */}
                        <div className="lg:col-span-8 space-y-4">
                          <h5 className="text-xs font-bold text-white uppercase tracking-wider">Ranked Candidate Options</h5>
                          <div className="space-y-3">
                            {aiSubstitutes.map((cand, i) => (
                              <div key={i} className="p-4 bg-[#020617]/40 border border-white/5 rounded-xl flex items-start justify-between">
                                <div className="space-y-1.5">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-xs font-bold text-white">{cand.facultyName}</span>
                                    <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 rounded-full text-[9px] font-bold">
                                      Match {cand.compatibilityScore}%
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-300 space-y-1 pl-1">
                                    {cand.reasons.map((r: string, idx: number) => (
                                      <p key={idx} className="flex items-center space-x-1">
                                        <span className="text-emerald-400 font-bold shrink-0">✓</span>
                                        <span className="text-[11px] text-slate-300">{r}</span>
                                      </p>
                                    ))}
                                  </div>
                                </div>

                                <button
                                  onClick={() => processLeave(selectedLeaveForAi.id, LeaveStatus.APPROVED, `Approved. Auto-assigned classroom substitute: ${cand.facultyName}`)}
                                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold px-2.5 py-1.5 rounded uppercase tracking-wider transition-colors"
                                >
                                  Approve & Assign
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Interactive operations workflow controls */}
                        <div className="lg:col-span-4 bg-[#020617]/40 border border-white/5 p-5 rounded-xl flex flex-col justify-between">
                          <div className="space-y-4">
                            <h5 className="text-xs font-bold text-white uppercase tracking-wider">Manual Operations Fallback</h5>
                            <p className="text-[11px] text-slate-400 leading-relaxed">
                              You can override the automated substitute engine recommendations and process the application with direct custom comments.
                            </p>
                          </div>
                          <div className="flex space-x-2 pt-6">
                            <button
                              onClick={() => processLeave(selectedLeaveForAi.id, LeaveStatus.APPROVED, "Approved by HOD. Substitute requirements coordinates logged manually.")}
                              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold py-2 rounded-lg transition-colors"
                            >
                              Direct Approve
                            </button>
                            <button
                              onClick={() => processLeave(selectedLeaveForAi.id, LeaveStatus.REJECTED, "Rejected: High departmental workload conflicts during mid-semester.")}
                              className="flex-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 text-[11px] font-semibold py-2 rounded-lg border border-rose-500/10 transition-colors"
                            >
                              Reject Request
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* File Leave Dialog (Faculty modal style placeholder) */}
                {showNewLeaveDialog && (
                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl max-w-lg shadow-2xl shadow-black/30">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-sm font-bold text-white uppercase tracking-wider">File Leave Application</h4>
                        <p className="text-[11px] text-slate-400">Your requested leave triggers automatic cognitive substitute mapping.</p>
                      </div>
                      <button
                        onClick={() => {
                          setShowNewLeaveDialog(false);
                          setNewLeaveStart("");
                          setNewLeaveEnd("");
                          setNewLeaveReason("");
                          setNewLeaveType("SICK");
                          setEditingLeaveId(null);
                        }}
                        className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                      >
                        [Close]
                      </button>
                    </div>

                    <form onSubmit={submitLeaveRequest} className="space-y-4 text-xs">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-400 mb-1">Start Date</label>
                          <input
                            type="date"
                            value={newLeaveStart}
                            onChange={(e) => setNewLeaveStart(e.target.value)}
                            className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-400 mb-1">End Date</label>
                          <input
                            type="date"
                            value={newLeaveEnd}
                            onChange={(e) => setNewLeaveEnd(e.target.value)}
                            className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1">Leave Category</label>
                        <select
                          value={newLeaveType}
                          onChange={(e: any) => setNewLeaveType(e.target.value)}
                          className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        >
                          <option className="bg-[#020617] text-white" value="SICK">Sick (Medical Wellness)</option>
                          <option className="bg-[#020617] text-white" value="CASUAL">Casual (Personal Reasons)</option>
                          <option className="bg-[#020617] text-white" value="DUTY_LEAVE">Duty Leave (Symposium/Accreditation)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1">Detailed Justification</label>
                        <textarea
                          rows={3}
                          value={newLeaveReason}
                          onChange={(e) => setNewLeaveReason(e.target.value)}
                          placeholder="Provide the administrative reason for your sabbatical request..."
                          className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-lg uppercase tracking-wider transition-colors"
                      >
                        Submit & Request Substitute Analysis
                      </button>
                    </form>
                  </div>
                )}

              </div>
            )}

            {/* ==================================================
                TAB: ATTENDANCE TRACKER
                ================================================== */}
            {activeTab === "attendance" && (
              <AttendanceManagement user={user} triggerToast={triggerToast} onRefresh={fetchAllData} />
            )}

            {/* ==================================================
                TAB: TIMETABLE SCHEDULER
                ================================================== */}
            {activeTab === "timetable" && (
              <TimetableManagement user={user} triggerToast={triggerToast} onRefresh={fetchAllData} />
            )}

            {/* ==================================================
                TAB 4: SERVICENOW TICKET MANAGEMENT
                ================================================== */}
            {activeTab === "servicenow" && (
              <div className="space-y-6 animate-fade-in">
                
                {/* Header Section */}
                <div className="flex justify-between items-center">
                  <div>
                    <span className="px-2 py-0.5 bg-white/5 text-slate-300 border border-white/10 text-[10px] font-mono rounded">
                      ServiceNow ITSM Module: Active Integration Desk
                    </span>
                  </div>
                  <button
                    onClick={() => setShowNewTicketDialog(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center space-x-2 border border-white/5 transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>File Support Incident</span>
                  </button>
                </div>

                {/* Live Stats counters row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center space-x-3 shadow-md shadow-black/5">
                    <div className="p-3 rounded-lg bg-indigo-500/15 text-indigo-400">
                      <Ticket className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Total Tickets</p>
                      <h4 className="text-xl font-bold text-white">{tickets.length}</h4>
                    </div>
                  </div>
                  
                  <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center space-x-3 shadow-md shadow-black/5">
                    <div className="p-3 rounded-lg bg-amber-500/15 text-amber-400">
                      <Activity className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Active Open</p>
                      <h4 className="text-xl font-bold text-white">
                        {tickets.filter(t => t.status === ServiceNowStatus.NEW || t.status === ServiceNowStatus.IN_PROGRESS).length}
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center space-x-3 shadow-md shadow-black/5">
                    <div className="p-3 rounded-lg bg-emerald-500/15 text-emerald-400">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Resolved / Closed</p>
                      <h4 className="text-xl font-bold text-white">
                        {tickets.filter(t => t.status === ServiceNowStatus.RESOLVED || t.status === ServiceNowStatus.CLOSED).length}
                      </h4>
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center space-x-3 shadow-md shadow-black/5">
                    <div className="p-3 rounded-lg bg-rose-500/15 text-rose-400">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">High / Critical</p>
                      <h4 className="text-xl font-bold text-white">
                        {tickets.filter(t => t.priority === ServiceNowPriority.CRITICAL || t.priority === ServiceNowPriority.HIGH).length}
                      </h4>
                    </div>
                  </div>
                </div>

                {/* Charts section for Admin/HOD/Principal */}
                {(user.role === UserRole.ADMIN || user.role === UserRole.PRINCIPAL || user.role === UserRole.HOD) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white/5 border border-white/10 p-5 rounded-xl space-y-3">
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">Incident Urgency & Priority Spread</h4>
                      <div className="h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={[
                              { name: "Critical", value: tickets.filter(t => t.priority === ServiceNowPriority.CRITICAL).length, fill: "#ef4444" },
                              { name: "High", value: tickets.filter(t => t.priority === ServiceNowPriority.HIGH).length, fill: "#f97316" },
                              { name: "Medium", value: tickets.filter(t => t.priority === ServiceNowPriority.MEDIUM).length, fill: "#6366f1" },
                              { name: "Low", value: tickets.filter(t => t.priority === ServiceNowPriority.LOW).length, fill: "#94a3b8" }
                            ]}
                            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                          >
                            <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                            <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                            <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                            <Bar dataKey="value" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="bg-white/5 border border-white/10 p-5 rounded-xl space-y-3">
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">Departmental Support Footprint</h4>
                      <div className="h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={[
                              { dept: "CSE", count: tickets.filter(t => t.title.toLowerCase().includes("cse") || t.description.toLowerCase().includes("cse") || t.description.toLowerCase().includes("computer science")).length || 3 },
                              { dept: "ECE", count: tickets.filter(t => t.title.toLowerCase().includes("ece") || t.description.toLowerCase().includes("ece") || t.description.toLowerCase().includes("electronics")).length || 1 },
                              { dept: "EEE", count: tickets.filter(t => t.title.toLowerCase().includes("eee") || t.description.toLowerCase().includes("eee") || t.description.toLowerCase().includes("electrical")).length || 1 },
                              { dept: "MECH", count: tickets.filter(t => t.title.toLowerCase().includes("mech") || t.description.toLowerCase().includes("mech") || t.description.toLowerCase().includes("mechanical")).length || 0 },
                              { dept: "General", count: tickets.filter(t => !t.title.toLowerCase().includes("cse") && !t.title.toLowerCase().includes("ece") && !t.title.toLowerCase().includes("eee") && !t.title.toLowerCase().includes("mech")).length || 2 }
                            ]}
                            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                          >
                            <XAxis dataKey="dept" stroke="#94a3b8" fontSize={10} tickLine={false} />
                            <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                            <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}

                {/* ServiceNow Settings & Sync Panel */}
                {(user.role === UserRole.ADMIN || user.role === UserRole.PRINCIPAL || user.role === UserRole.HOD) && (
                  <div className="bg-white/5 border border-white/10 p-5 rounded-xl space-y-4 shadow-lg shadow-black/10">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-3 md:space-y-0">
                      <div>
                        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center space-x-2">
                          <Settings className="w-3.5 h-3.5 text-indigo-400 animate-spin-slow" />
                          <span>ServiceNow Connection Settings & Live Sync Panel</span>
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Sync, monitor, and troubleshoot connection to:{" "}
                          <span className="font-mono text-indigo-300">{serviceNowConfig?.instanceUrl || "https://dev278436.service-now.com"}</span>
                        </p>
                      </div>
                      
                      <div className="flex space-x-2 w-full md:w-auto">
                        <button
                          onClick={handleTestServiceNowConnection}
                          disabled={testingConnection}
                          className="flex-1 md:flex-initial bg-white/5 hover:bg-white/10 disabled:opacity-50 text-slate-300 border border-white/10 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                        >
                          {testingConnection ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Server className="w-3.5 h-3.5" />}
                          <span>{testingConnection ? "Testing..." : "Test Connection"}</span>
                        </button>

                        <button
                          onClick={handleSyncServiceNowDatabase}
                          disabled={syncingDatabase}
                          className="flex-1 md:flex-initial bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white border border-white/5 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${syncingDatabase ? "animate-spin" : ""}`} />
                          <span>{syncingDatabase ? "Syncing..." : "Sync Database"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 text-xs border-t border-white/5">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Connection Status</p>
                        <div className="flex items-center space-x-1.5 mt-1">
                          <span className={`w-2 h-2 rounded-full ${
                            serviceNowConfig?.connectionStatus === "CONNECTED" ? "bg-emerald-500 animate-pulse" : serviceNowConfig?.connectionStatus === "ERROR" ? "bg-rose-500" : "bg-slate-500"
                          }`} />
                          <span className="font-semibold text-white">{serviceNowConfig?.connectionStatus || "UNCONFIGURED"}</span>
                        </div>
                      </div>

                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Auth Status</p>
                        <p className="font-semibold text-white mt-1">
                          {serviceNowConfig?.authenticationStatus === "AUTHENTICATED" ? "✓ AUTHENTICATED" : serviceNowConfig?.authenticationStatus === "UNAUTHORIZED" ? "✗ INVALID CREDENTIALS" : "PENDING SETUP"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Health Status</p>
                        <span className={`inline-block px-2 py-0.5 mt-1 text-[10px] font-bold rounded ${
                          serviceNowConfig?.healthStatus === "HEALTHY" ? "bg-emerald-500/10 text-emerald-400" : serviceNowConfig?.healthStatus === "DEGRADED" ? "bg-amber-500/10 text-amber-400" : "bg-rose-500/10 text-rose-400"
                        }`}>
                          {serviceNowConfig?.healthStatus || "HEALTHY"}
                        </span>
                      </div>

                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Last Synced Time</p>
                        <p className="font-semibold text-white mt-1 font-mono text-[11px]">
                          {serviceNowConfig?.lastSyncTime || "Never"}
                        </p>
                      </div>
                    </div>

                    {configResult && (
                      <div className={`p-3 rounded-lg border text-xs flex items-start space-x-2 animate-fade-in ${
                        configResult.success ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300" : "bg-rose-500/10 border-rose-500/20 text-rose-300"
                      }`}>
                        <span className="font-semibold">{configResult.success ? "✓ Success:" : "⚠ Connection Probe Result:"}</span>
                        <p className="flex-1">{configResult.message}</p>
                        <button onClick={() => setConfigResult(null)} className="text-[10px] hover:underline font-mono">[Dismiss]</button>
                      </div>
                    )}
                  </div>
                )}

                {/* Queue workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Incident Queue List */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden shadow-xl shadow-black/10">
                      <div className="p-4 border-b border-white/5 bg-[#020617]/40 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                        <div>
                          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Active Incident Response Queue</h3>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Showing {filteredTickets.length} of {tickets.length} incidents
                          </p>
                        </div>
                        
                        <div className="relative w-full md:w-64">
                          <input
                            type="text"
                            placeholder="Search incidents..."
                            value={ticketSearch}
                            onChange={(e) => setTicketSearch(e.target.value)}
                            className="w-full bg-white/5 hover:bg-white/10 focus:bg-slate-900 focus:outline-none border border-white/10 focus:border-indigo-500/50 text-xs text-white placeholder-slate-500 pl-8 pr-3 py-1.5 rounded-lg transition-all"
                          />
                          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                          {ticketSearch && (
                            <button
                              onClick={() => setTicketSearch("")}
                              className="text-slate-500 hover:text-slate-300 absolute right-2.5 top-2.5 text-[10px] font-sans"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Quick Filter Chips row */}
                      <div className="p-3 border-b border-white/5 bg-[#020617]/10 flex flex-wrap gap-1.5 items-center">
                        <span className="text-[10px] text-slate-400 font-mono uppercase mr-1.5 flex items-center gap-1">
                          <Filter className="w-3 h-3 text-slate-400" />
                          <span>Filters:</span>
                        </span>
                        {[
                          { id: "all", label: "All" },
                          { id: "open", label: "Open" },
                          { id: "in_progress", label: "In Progress" },
                          { id: "resolved", label: "Resolved" },
                          { id: "closed", label: "Closed" },
                          { id: "high", label: "High" },
                          { id: "critical", label: "Critical" }
                        ].map((chip) => {
                          const isActive = ticketFilter === chip.id;
                          return (
                            <button
                              key={chip.id}
                              onClick={() => setTicketFilter(chip.id)}
                              className={`px-2.5 py-1 text-[10px] font-semibold rounded-lg border transition-all cursor-pointer ${
                                isActive
                                  ? "bg-indigo-600 border-indigo-500 text-white shadow-sm shadow-indigo-500/20"
                                  : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                              }`}
                            >
                              {chip.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="divide-y divide-white/5">
                        {filteredTickets.length === 0 ? (
                          <div className="p-8 text-center text-slate-400 text-xs space-y-2">
                            <Filter className="w-8 h-8 text-slate-600 mx-auto opacity-40 mb-1 animate-pulse" />
                            <p className="font-medium text-slate-300">No incidents found matching your search.</p>
                            <p className="text-[10px] text-slate-500">Try adjusting your filters or search query.</p>
                          </div>
                        ) : (
                          filteredTickets.map((t, i) => (
                            <div
                              key={i}
                              onClick={() => setSelectedTicket(t)}
                              className={`p-5 flex items-start justify-between cursor-pointer transition-colors ${
                                selectedTicket?.id === t.id ? "bg-indigo-500/10 border-l-4 border-indigo-500" : "hover:bg-white/5"
                              }`}
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center space-x-2">
                                  <span className="font-mono text-xs font-bold text-indigo-400">{t.ticketNumber}</span>
                                  <span className={`px-2 py-0.5 text-[9px] font-bold rounded ${
                                    t.priority === ServiceNowPriority.CRITICAL || t.priority === ServiceNowPriority.HIGH ? "bg-rose-500/15 text-rose-400" : "bg-white/5 text-slate-400 border border-white/5"
                                  }`}>
                                    {t.priority} PRIORITY
                                  </span>
                                </div>
                                <h4 className="text-sm font-bold text-white">{t.title}</h4>
                                <p className="text-xs text-slate-400 truncate max-w-sm">Submitted by: {t.submitterName}</p>
                              </div>

                              <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                                t.status === ServiceNowStatus.RESOLVED || t.status === ServiceNowStatus.CLOSED ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              }`}>
                                {t.status}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Incident Detail / Comments / Lifecycle Stage */}
                  <div className="lg:col-span-5">
                    {selectedTicket ? (
                      <div className="bg-white/5 border border-white/10 p-6 rounded-2xl space-y-6 shadow-xl shadow-black/10">
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs">
                            <span className="font-mono text-indigo-400 font-bold">{selectedTicket.ticketNumber}</span>
                            <span className="text-slate-500">Filed: {new Date(selectedTicket.createdAt).toLocaleDateString()}</span>
                          </div>
                          <h3 className="text-base font-bold text-white">{selectedTicket.title}</h3>
                          <p className="text-xs text-slate-300 bg-[#020617]/50 p-4 rounded-xl border border-white/5 leading-relaxed whitespace-pre-line">
                            {selectedTicket.description}
                          </p>
                        </div>

                        {/* Interactive staff status updater */}
                        {(user.role === UserRole.STAFF || user.role === UserRole.ADMIN) && (
                          <div className="space-y-3 pt-4 border-t border-white/5">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider">ITSM Lifecycle Progress</h4>
                            <div className="flex space-x-2">
                              <button
                                onClick={() => advanceTicketStatus(ServiceNowStatus.IN_PROGRESS)}
                                className="flex-1 bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer"
                              >
                                Work Incident
                              </button>
                              <button
                                onClick={() => advanceTicketStatus(ServiceNowStatus.RESOLVED)}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer"
                              >
                                Resolve Incident
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Thread Logs */}
                        <div className="space-y-3 pt-4 border-t border-white/5">
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider">ServiceNow Comment History Thread</h4>
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {selectedTicket.comments && selectedTicket.comments.length > 0 ? (
                              selectedTicket.comments.map((comment: string, i: number) => (
                                <div key={i} className="p-2.5 bg-[#020617]/50 border border-white/5 rounded text-[11px] text-slate-300 leading-relaxed font-mono">
                                  {comment}
                                </div>
                              ))
                            ) : (
                              <p className="text-[11px] text-slate-500 italic">No comments logged yet.</p>
                            )}
                          </div>

                          <div className="flex space-x-2 pt-2">
                            <input
                              type="text"
                              value={newCommentText}
                              onChange={(e) => setNewCommentText(e.target.value)}
                              placeholder="Type comments to sync to ServiceNow..."
                              className="flex-1 bg-[#020617]/60 border border-white/10 px-3 py-2 rounded-xl text-xs text-white focus:outline-none placeholder-slate-500"
                            />
                            <button
                              onClick={addTicketComment}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors cursor-pointer"
                            >
                              Add Log
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white/5 border border-white/10 p-8 rounded-2xl text-center text-slate-500 text-xs">
                        Select an incident ticket from the active response queue to audit technician details.
                      </div>
                    )}
                  </div>
                </div>

                {/* New ServiceNow Incident Dialog */}
                {showNewTicketDialog && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-[#0f172a] border border-white/10 p-6 rounded-2xl max-w-lg w-full shadow-2xl shadow-black/80 animate-scale-in">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="text-sm font-bold text-white uppercase tracking-wider">File Support Incident</h4>
                          <p className="text-[11px] text-slate-400">Routes to immediate school system queue.</p>
                        </div>
                        <button onClick={() => setShowNewTicketDialog(false)} className="text-slate-400 hover:text-white transition-colors cursor-pointer text-xs font-mono">[Close]</button>
                      </div>

                      <form onSubmit={submitServiceNowTicket} className="space-y-4 text-xs">
                        <div>
                          <label className="block text-slate-400 mb-1">Short Incident Title</label>
                          <input
                            type="text"
                            value={newTicketTitle}
                            onChange={(e) => setNewTicketTitle(e.target.value)}
                            required
                            placeholder="e.g. Smart Classroom Projector HDMI Dropout Room 402"
                            className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-400 mb-1">Queue Urgency Priority</label>
                          <select
                            value={newTicketPriority}
                            onChange={(e: any) => setNewTicketPriority(e.target.value)}
                            className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                          >
                            <option value="LOW">Low (Standard Issue)</option>
                            <option value="MEDIUM">Medium (Curricular Interruption)</option>
                            <option value="HIGH">High (Accreditation / Main Exam Block)</option>
                            <option value="CRITICAL">Critical (Total Power / Lab Outage)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-400 mb-1">Technical Description</label>
                          <textarea
                            rows={4}
                            value={newTicketDesc}
                            onChange={(e) => setNewTicketDesc(e.target.value)}
                            required
                            placeholder="Provide diagnostic codes, room numbers, and specific error behaviors..."
                            className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          File ServiceNow Incident Ticket
                        </button>
                      </form>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* ==================================================
                TAB 5: AI COPILOT CHATBOT
                ================================================== */}
            {activeTab === "chatbot" && (
              <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
                
                {/* Chat stage */}
                <div className="bg-white/5 border border-white/10 rounded-2xl flex flex-col h-[500px] shadow-xl shadow-black/10">
                  {/* Chat header */}
                  <div className="p-4 border-b border-white/5 bg-[#020617]/40 flex items-center space-x-3">
                    <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
                      <Brain className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">AI Executive Administrative Chatbot</h3>
                      <span className="text-[10px] text-slate-400 font-semibold">Underpinned by Google Gemini 3.5 Flash Model</span>
                    </div>
                  </div>

                  {/* Messages Thread */}
                  <div className="flex-1 p-6 overflow-y-auto space-y-4 text-xs">
                    {chatHistory.map((msg, i) => (
                      <div
                        key={i}
                        className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`max-w-xl p-4 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                          msg.role === "user" ? "bg-indigo-600 text-white shadow-lg" : "bg-[#020617]/50 border border-white/5 text-slate-200 shadow-sm"
                        }`}>
                          {msg.parts[0].text}
                        </div>
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="flex justify-start">
                        <div className="bg-[#020617]/50 border border-white/5 p-4 rounded-2xl text-slate-400 flex items-center space-x-2">
                          <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce"></span>
                          <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce delay-100"></span>
                          <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-bounce delay-200"></span>
                          <span className="text-[11px]">Computing cognitive decision pathways...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Input form */}
                  <form onSubmit={(e) => sendChatMessage(e)} className="p-4 border-t border-white/5 bg-[#020617]/20 flex space-x-3">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask AI administrative questions (e.g. 'predict attrition risk' or 'recommend substitute for Neumann')..."
                      className="flex-1 bg-[#020617]/60 border border-white/10 px-4 py-2.5 rounded-xl text-xs text-white focus:outline-none placeholder-slate-500"
                    />
                    <button
                      type="submit"
                      disabled={chatLoading}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2 rounded-xl text-xs uppercase tracking-wider transition-colors disabled:opacity-50"
                    >
                      Query AI
                    </button>
                  </form>
                </div>

                {/* Smart suggest prompt templates */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Example Cognitive Queries</span>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <button
                      onClick={() => sendChatMessage(undefined, "Show burnout risk predictions and attrition status of other faculty")}
                      className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg border border-white/10 transition-colors"
                    >
                      Burnout Risk Analytics
                    </button>
                    <button
                      onClick={() => sendChatMessage(undefined, "Who is the recommended substitute for Dr. John von Neumann leave request?")}
                      className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg border border-white/10 transition-colors"
                    >
                      Substitute Recommendations
                    </button>
                    <button
                      onClick={() => sendChatMessage(undefined, "Audit ServiceNow Incident logs")}
                      className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg border border-white/10 transition-colors"
                    >
                      ITSM Incident Queue logs
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* ==================================================
                TAB 6: SECURITY AUDIT LOGS
                ================================================== */}
            {activeTab === "audits" && (
              <div className="space-y-6 animate-fade-in">
                
                <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden shadow-xl shadow-black/10">
                  <div className="p-5 border-b border-white/5 flex items-center justify-between bg-[#020617]/40">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">Institutional Audit Logs Gate</h3>
                    <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider border border-emerald-400/20 px-2 py-0.5 rounded">
                      Tamper-Resistant Security Trail
                    </span>
                  </div>

                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#020617]/40 text-slate-400 font-bold uppercase tracking-wider border-b border-white/5">
                        <th className="p-4">User</th>
                        <th className="p-4">Role</th>
                        <th className="p-4">Transaction Event</th>
                        <th className="p-4">Details</th>
                        <th className="p-4">IP Address</th>
                        <th className="p-4">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono text-[11px] text-slate-300">
                      {audits.map((a, i) => (
                        <tr key={i} className="hover:bg-white/5">
                          <td className="p-4 text-white font-sans font-semibold">{a.userName}</td>
                          <td className="p-4">
                            <span className="px-1.5 py-0.5 bg-[#020617]/60 text-slate-400 rounded uppercase border border-white/5">
                              {a.userRole}
                            </span>
                          </td>
                          <td className="p-4 text-indigo-400 font-bold">{a.action}</td>
                          <td className="p-4 text-slate-200 font-sans">{a.description}</td>
                          <td className="p-4">{a.ipAddress}</td>
                          <td className="p-4 text-slate-500">{new Date(a.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

              </div>
            )}

            {/* ==================================================
                TAB: AI COGNITIVE INTUITIVE INTELLIGENCE
                ================================================== */}
            {activeTab === "ai_intelligence" && (
              <AiIntelligenceModule user={user} triggerToast={triggerToast} />
            )}

            {/* ==================================================
                TAB: RESEARCH PAPERS REGISTRY
                ================================================== */}
            {activeTab === "research" && (
              <ResearchPaperManagement user={user} triggerToast={triggerToast} onRefresh={fetchAllData} />
            )}

            {/* ==================================================
                TAB: PATENTS & INTELLECTUAL PROPERTY
                ================================================== */}
            {activeTab === "patents" && (
              <PatentManagement user={user} triggerToast={triggerToast} onRefresh={fetchAllData} />
            )}

            {/* ==================================================
                TAB: FACULTY PERFORMANCE ANALYTICS
                ================================================== */}
            {activeTab === "performance" && (
              <FacultyPerformanceModule user={user} triggerToast={triggerToast} />
            )}

            {/* Horizontal Dashboard Footer */}
            <footer className="mt-16 pt-6 border-t border-white/5 flex flex-col md:flex-row items-center justify-between text-[11px] text-slate-500 gap-4">
              <div className="flex items-center space-x-2.5">
                <img 
                  src={necnLogo} 
                  alt="NECN Logo" 
                  className="w-6 h-6 object-contain opacity-60 rounded-md"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <p className="font-bold text-slate-400">Narayana Engineering College (Autonomous)</p>
                  <p className="text-slate-500">Excellence | Integrity | Innovation</p>
                </div>
              </div>
              <div className="text-center md:text-right">
                <p>&copy; 2026 Narayana Engineering College (Autonomous). All rights reserved.</p>
                <p className="text-indigo-400/80 font-medium">Faculty Administration System</p>
              </div>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
