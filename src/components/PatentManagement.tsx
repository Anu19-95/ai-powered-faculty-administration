import React, { useState, useEffect } from "react";
import {
  Briefcase,
  Plus,
  Edit2,
  Trash2,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Shield,
  Calendar,
  Layers,
  X,
  ExternalLink,
  User,
  MapPin,
  FileText,
  DollarSign,
  TrendingUp,
  Award,
  BookOpen
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { Patent, PatentStatus } from "../types/schema";

interface FacultyMember {
  id: string;
  name: string;
  designation: string;
  departmentName: string;
  departmentId: string;
  employeeId?: string;
}

interface PatentManagementProps {
  user: any;
  triggerToast: (msg: string) => void;
  onRefresh?: () => void;
}

export default function PatentManagement({ user, triggerToast, onRefresh }: PatentManagementProps) {
  const [patents, setPatents] = useState<Patent[]>([]);
  const [facultyList, setFacultyList] = useState<FacultyMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingPatent, setEditingPatent] = useState<Patent | null>(null);

  // Filter and Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTechArea, setSelectedTechArea] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedCommercialization, setSelectedCommercialization] = useState("ALL");
  const [selectedRevenue, setSelectedRevenue] = useState("ALL");
  const [selectedFacultyFilter, setSelectedFacultyFilter] = useState("ALL");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Form states
  const [formFacultyId, setFormFacultyId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formPatentNumber, setFormPatentNumber] = useState("");
  const [formFilingDate, setFormFilingDate] = useState("");
  const [formPublishedDate, setFormPublishedDate] = useState("");
  const [formGrantedDate, setFormGrantedDate] = useState("");
  const [formStatus, setFormStatus] = useState<PatentStatus>(PatentStatus.FILED);
  const [formInventors, setFormInventors] = useState("");
  const [formTechnologyArea, setFormTechnologyArea] = useState("");
  const [formOrganization, setFormOrganization] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCommercializationStatus, setFormCommercializationStatus] = useState("NONE");
  const [formRevenuePotential, setFormRevenuePotential] = useState("MEDIUM");

  // Fetch patents list and faculty list
  const fetchData = async () => {
    setLoading(true);
    try {
      const [patentsRes, facultyRes] = await Promise.all([
        fetch("/api/patents/list"),
        fetch("/api/faculty/list")
      ]);

      if (patentsRes.ok) {
        const patentsData = await patentsRes.json();
        setPatents(patentsData);
      }
      if (facultyRes.ok) {
        const facultyData = await facultyRes.json();
        setFacultyList(facultyData);
      }
    } catch (err) {
      console.error("Error loading patents:", err);
      triggerToast("Failed to load patent datasets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Pre-fill form if editing, or set defaults
  const openCreateModal = () => {
    setEditingPatent(null);
    setFormTitle("");
    setFormPatentNumber("");
    setFormFilingDate(new Date().toISOString().split("T")[0]);
    setFormPublishedDate("");
    setFormGrantedDate("");
    setFormStatus(PatentStatus.FILED);
    setFormInventors("");
    setFormTechnologyArea("");
    setFormOrganization("");
    setFormDescription("");
    setFormCommercializationStatus("NONE");
    setFormRevenuePotential("MEDIUM");

    // Default faculty ID selection
    if (user.role === "FACULTY") {
      const matchedFac = facultyList.find(f => f.employeeId === user.employeeId || f.id === user.id);
      setFormFacultyId(matchedFac?.id || facultyList[0]?.id || "");
    } else {
      setFormFacultyId(facultyList[0]?.id || "");
    }
    setShowModal(true);
  };

  const openEditModal = (patent: Patent) => {
    setEditingPatent(patent);
    setFormFacultyId(patent.facultyProfileId);
    setFormTitle(patent.title);
    setFormPatentNumber(patent.patentNumber);
    setFormFilingDate(patent.filingDate);
    setFormPublishedDate(patent.publishedDate || "");
    setFormGrantedDate(patent.grantedDate || "");
    setFormStatus(patent.status);
    setFormInventors(patent.inventors || "");
    setFormTechnologyArea(patent.technologyArea || "");
    setFormOrganization(patent.organization || "");
    setFormDescription(patent.description || "");
    setFormCommercializationStatus(patent.commercializationStatus || "NONE");
    setFormRevenuePotential(patent.revenuePotential || "MEDIUM");
    setShowModal(true);
  };

  // Handle Form submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formPatentNumber || !formFilingDate || !formInventors || !formTechnologyArea || !formOrganization || !formFacultyId) {
      triggerToast("Please complete all required fields (*).");
      return;
    }

    // Auto-resolve departmentId based on selected faculty member
    const selectedFac = facultyList.find(f => f.id === formFacultyId);
    const departmentId = selectedFac ? selectedFac.departmentId : "";

    const payload = {
      facultyProfileId: formFacultyId,
      title: formTitle,
      patentNumber: formPatentNumber,
      filingDate: formFilingDate,
      publishedDate: formPublishedDate,
      grantedDate: formGrantedDate,
      status: formStatus,
      inventors: formInventors,
      technologyArea: formTechnologyArea,
      organization: formOrganization,
      description: formDescription,
      commercializationStatus: formCommercializationStatus,
      revenuePotential: formRevenuePotential,
      departmentId
    };

    try {
      const url = editingPatent ? `/api/patents/${editingPatent.id}` : "/api/patents/create";
      const method = editingPatent ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        triggerToast(editingPatent ? "Intellectual patent record updated." : "New intellectual patent filed and registered.");
        setShowModal(false);
        fetchData();
        if (onRefresh) onRefresh();
      } else {
        const errData = await res.json();
        triggerToast(errData.error || "Operation failed.");
      }
    } catch (err) {
      triggerToast("Failed to sync patent files.");
    }
  };

  // Handle Delete
  const handleDeletePatent = async (patentId: string) => {
    if (!confirm("Are you absolutely sure you want to delete this patent filing record?")) return;

    try {
      const res = await fetch(`/api/patents/${patentId}`, { method: "DELETE" });
      if (res.ok) {
        triggerToast("Patent record removed.");
        fetchData();
        if (onRefresh) onRefresh();
      } else {
        triggerToast("Failed to remove patent.");
      }
    } catch (err) {
      triggerToast("Delete operation failed.");
    }
  };

  // Look up faculty name from profile ID
  const getFacultyName = (id: string) => {
    return facultyList.find(f => f.id === id)?.name || "Unknown Inventor";
  };

  // Get unique tech areas for filters
  const techAreas = Array.from(new Set(patents.map(p => p.technologyArea).filter(Boolean)));

  // Filter patents
  const filteredPatents = patents.filter(patent => {
    const matchesSearch =
      patent.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (patent.patentNumber && patent.patentNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (patent.inventors && patent.inventors.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesTech = selectedTechArea === "ALL" || patent.technologyArea === selectedTechArea;
    const matchesStatus = selectedStatus === "ALL" || patent.status === selectedStatus;
    const matchesComm = selectedCommercialization === "ALL" || (patent.commercializationStatus || "NONE") === selectedCommercialization;
    const matchesRev = selectedRevenue === "ALL" || (patent.revenuePotential || "MEDIUM") === selectedRevenue;
    const matchesFaculty = selectedFacultyFilter === "ALL" || patent.facultyProfileId === selectedFacultyFilter;

    return matchesSearch && matchesTech && matchesStatus && matchesComm && matchesRev && matchesFaculty;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredPatents.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedPatents = filteredPatents.slice(startIndex, startIndex + itemsPerPage);

  // Set page safely
  const changePage = (p: number) => {
    if (p >= 1 && p <= totalPages) {
      setCurrentPage(p);
    }
  };

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedTechArea, selectedStatus, selectedCommercialization, selectedRevenue, selectedFacultyFilter]);

  // Check if current user is the owner of the patent to allow edit/delete
  const isOwner = (patent: Patent) => {
    if (user.role === "ADMIN" || user.role === "PRINCIPAL") return true;
    if (user.role === "HOD") {
      const hodFaculty = facultyList.find(f => f.id === user.id || f.employeeId === user.employeeId);
      const patentFaculty = facultyList.find(f => f.id === patent.facultyProfileId);
      return hodFaculty && patentFaculty && hodFaculty.departmentId === patentFaculty.departmentId;
    }
    const matchedFac = facultyList.find(f => f.employeeId === user.employeeId || f.id === user.id);
    return matchedFac && patent.facultyProfileId === matchedFac.id;
  };

  // Aggregated data for Recharts
  const techAreaStats = patents.reduce((acc: {[key: string]: number}, p) => {
    const area = p.technologyArea || "Other";
    acc[area] = (acc[area] || 0) + 1;
    return acc;
  }, {});

  const techChartData = Object.keys(techAreaStats).map(key => ({
    name: key,
    count: techAreaStats[key]
  })).slice(0, 5); // Limit to top 5

  const commStats = patents.reduce((acc: {[key: string]: number}, p) => {
    const status = p.commercializationStatus || "NONE";
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  const commChartData = [
    { name: "None", value: commStats["NONE"] || 0, color: "#64748b" },
    { name: "Pending", value: commStats["PENDING"] || 0, color: "#f59e0b" },
    { name: "Licensed", value: commStats["LICENSED"] || 0, color: "#10b981" },
    { name: "Commercialized", value: commStats["COMMERCIALIZED"] || 0, color: "#8b5cf6" }
  ].filter(item => item.value > 0);

  // Stats
  const totalPatentsCount = patents.length;
  const grantedCount = patents.filter(p => p.status === "GRANTED").length;
  const commercializedCount = patents.filter(p => p.commercializationStatus === "COMMERCIALIZED" || p.commercializationStatus === "LICENSED").length;
  
  // Potential pipeline value
  const totalPipelineValue = patents.reduce((acc, p) => {
    const pot = p.revenuePotential || "MEDIUM";
    if (pot === "HIGH") return acc + 1200000;
    if (pot === "MEDIUM") return acc + 250000;
    return acc + 50000;
  }, 0);

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/40 p-6 rounded-2xl border border-white/5 backdrop-blur-xl">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-white flex items-center space-x-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <span>Patent & Intellectual Property Portfolio</span>
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
            Register and administer institutional inventions, tech transfers, and official patent filings. Maintain technology field taxonomies.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center space-x-2 px-5 py-3 rounded-xl text-xs font-bold uppercase bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-lg shadow-emerald-600/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Register Patent</span>
        </button>
      </div>

      {/* Patent Analytics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Metric Card 1 */}
        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Filed IP</span>
            <Briefcase className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl font-mono font-bold text-white">{totalPatentsCount}</p>
          <p className="text-[9px] text-slate-500 font-mono">Registered patent logs</p>
        </div>

        {/* Metric Card 2 */}
        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Granted Claims</span>
            <Award className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-xl font-mono font-bold text-indigo-400">{grantedCount}</p>
          <p className="text-[9px] text-slate-500 font-mono">Officially issued patents</p>
        </div>

        {/* Metric Card 3 */}
        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tech Transferred</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl font-mono font-bold text-emerald-400">{commercializedCount}</p>
          <p className="text-[9px] text-slate-500 font-mono">Licensed or Commercialized</p>
        </div>

        {/* Metric Card 4 */}
        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pipeline Valuation</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl font-mono font-bold text-amber-400">
            ${(totalPipelineValue / 1000000).toFixed(2)}M
          </p>
          <p className="text-[9px] text-slate-500 font-mono">Estimated licensing value</p>
        </div>
      </div>

      {/* Visual Analytics Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Technology Area Distribution (Bar Chart) */}
        <div className="lg:col-span-2 bg-slate-900/30 border border-white/5 p-5 rounded-2xl space-y-3">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center space-x-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>Top Technology Domains</span>
          </h4>
          <div className="h-[180px] w-full">
            {techChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={techChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={9} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px" }}
                    labelStyle={{ color: "#fff", fontSize: "11px", fontWeight: "bold" }}
                    itemStyle={{ color: "#10b981", fontSize: "11px" }}
                  />
                  <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} barSize={25} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No technology domain records to analyze.
              </div>
            )}
          </div>
        </div>

        {/* Commercialization status (Pie Chart) */}
        <div className="bg-slate-900/30 border border-white/5 p-5 rounded-2xl space-y-3">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-indigo-400" />
            <span>Commercialization Funnel</span>
          </h4>
          <div className="h-[180px] w-full flex items-center justify-center relative">
            {commChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={commChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {commChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px" }}
                    itemStyle={{ fontSize: "11px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-500">No transfer logs recorded.</div>
            )}
            
            {/* Legend Overlay */}
            {commChartData.length > 0 && (
              <div className="absolute bottom-1 flex flex-wrap gap-x-2 gap-y-1 justify-center text-[8px] font-mono text-slate-400">
                {commChartData.map((d, i) => (
                  <span key={i} className="flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: d.color }}></span>
                    <span>{d.name}: {d.value}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          
          {/* Search input */}
          <div className="relative col-span-1 md:col-span-2">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search patent title, number, inventors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#020617]/50 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          {/* Tech Area Filter */}
          <div className="flex items-center space-x-2 bg-[#020617]/50 border border-white/10 rounded-xl px-2 py-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <select
              value={selectedTechArea}
              onChange={(e) => setSelectedTechArea(e.target.value)}
              className="bg-transparent text-xs text-slate-200 border-none outline-none w-full"
            >
              <option value="ALL" className="bg-slate-950">All Domains</option>
              {techAreas.map(area => (
                <option key={area} value={area} className="bg-slate-950">{area}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-2 bg-[#020617]/50 border border-white/10 rounded-xl px-2 py-1.5">
            <Filter className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-xs text-slate-200 border-none outline-none w-full"
            >
              <option value="ALL" className="bg-slate-950">All Statuses</option>
              <option value="FILED" className="bg-slate-950">FILED</option>
              <option value="PUBLISHED" className="bg-slate-950">PUBLISHED</option>
              <option value="GRANTED" className="bg-slate-950">GRANTED</option>
              <option value="REJECTED" className="bg-slate-950">REJECTED</option>
            </select>
          </div>

          {/* Commercialization Filter */}
          <div className="flex items-center space-x-2 bg-[#020617]/50 border border-white/10 rounded-xl px-2 py-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <select
              value={selectedCommercialization}
              onChange={(e) => setSelectedCommercialization(e.target.value)}
              className="bg-transparent text-xs text-slate-200 border-none outline-none w-full"
            >
              <option value="ALL" className="bg-slate-950">All Commercialization</option>
              <option value="NONE" className="bg-slate-950">None</option>
              <option value="PENDING" className="bg-slate-950">Pending</option>
              <option value="LICENSED" className="bg-slate-950">Licensed</option>
              <option value="COMMERCIALIZED" className="bg-slate-950">Commercialized</option>
            </select>
          </div>

        </div>
      </div>

      {/* Listing Grid */}
      {loading ? (
        <div className="min-h-[300px] flex flex-col items-center justify-center space-y-3 bg-white/5 border border-white/10 rounded-2xl">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-emerald-400 uppercase tracking-widest font-mono">Retrieving patent index...</p>
        </div>
      ) : filteredPatents.length === 0 ? (
        <div className="min-h-[250px] flex flex-col items-center justify-center text-center p-6 bg-white/5 border border-white/10 rounded-2xl">
          <Briefcase className="w-10 h-10 text-emerald-400 mb-3 opacity-60" />
          <h3 className="text-sm font-bold text-white">No patents found</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
            There are no patented invention files that match the current search filters.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {paginatedPatents.map((patent) => {
              const matchedFac = facultyList.find(f => f.id === patent.facultyProfileId);
              return (
                <div
                  key={patent.id}
                  className="bg-gradient-to-br from-emerald-950/10 to-slate-950/40 border border-white/10 p-6 rounded-2xl flex flex-col justify-between space-y-4 hover:border-emerald-500/30 transition-all shadow-lg group relative"
                >
                  {/* Patent details */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                          {patent.technologyArea}
                        </span>
                        {patent.revenuePotential && (
                          <span className={`text-[8px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                            patent.revenuePotential === "HIGH" ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                            patent.revenuePotential === "MEDIUM" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                            "bg-slate-500/10 text-slate-300 border-slate-500/20"
                          }`}>
                            Est: {patent.revenuePotential}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                          patent.status === PatentStatus.GRANTED ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                          patent.status === PatentStatus.PUBLISHED ? "bg-sky-500/10 text-sky-400 border-sky-500/20" :
                          patent.status === PatentStatus.FILED ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                          "bg-rose-500/10 text-rose-400 border-rose-500/20"
                        }`}>
                          {patent.status}
                        </span>
                        {patent.commercializationStatus && patent.commercializationStatus !== "NONE" && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">
                            {patent.commercializationStatus}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors leading-snug line-clamp-2" title={patent.title}>
                      {patent.title}
                    </h3>

                    <p className="text-xs text-emerald-100/70">
                      <strong className="text-slate-300 font-medium">Inventors:</strong> {patent.inventors}
                    </p>

                    <p className="text-[11px] text-slate-400 font-mono flex items-center space-x-2">
                      <span><span className="font-sans text-slate-500 font-medium mr-1">No:</span> {patent.patentNumber}</span>
                    </p>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed" title={patent.description}>
                      {patent.description || "No description provided."}
                    </p>
                  </div>

                  {/* Filing/Published/Granted Timeline */}
                  <div className="pt-2 border-t border-white/5 grid grid-cols-3 gap-2 text-center">
                    <div className="p-1.5 bg-slate-950/40 rounded border border-white/5">
                      <span className="block text-[8px] uppercase tracking-wider text-slate-500">Filed</span>
                      <span className="text-[10px] font-mono text-slate-300 font-bold">{patent.filingDate || "—"}</span>
                    </div>
                    <div className="p-1.5 bg-slate-950/40 rounded border border-white/5">
                      <span className="block text-[8px] uppercase tracking-wider text-slate-500">Published</span>
                      <span className="text-[10px] font-mono text-slate-300 font-bold">{patent.publishedDate || "—"}</span>
                    </div>
                    <div className="p-1.5 bg-slate-950/40 rounded border border-white/5">
                      <span className="block text-[8px] uppercase tracking-wider text-slate-500">Granted</span>
                      <span className="text-[10px] font-mono text-emerald-400 font-bold">{patent.grantedDate || "—"}</span>
                    </div>
                  </div>

                  {/* Footer and action row */}
                  <div className="pt-2 border-t border-white/5 flex justify-between items-center text-[10px] text-slate-400">
                    <div className="flex flex-col text-slate-400 max-w-[170px] truncate">
                      <span>Org: {patent.organization}</span>
                      <span className="text-[9px] text-slate-500" title={`${getFacultyName(patent.facultyProfileId)} (${matchedFac?.departmentName || ""})`}>
                        Filer: {getFacultyName(patent.facultyProfileId)} {matchedFac ? `(${matchedFac.departmentName})` : ""}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      {isOwner(patent) && (
                        <>
                          <button
                            onClick={() => openEditModal(patent)}
                            className="p-1.5 hover:bg-emerald-500/20 hover:text-emerald-400 rounded transition-colors cursor-pointer"
                            title="Edit Patent Record"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeletePatent(patent.id)}
                            className="p-1.5 hover:bg-rose-500/20 hover:text-rose-400 rounded transition-colors cursor-pointer"
                            title="Remove Patent Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-white/5 pt-4">
            <span className="text-xs text-slate-400">
              Showing <strong className="text-slate-200">{startIndex + 1}</strong> to <strong className="text-slate-200">{Math.min(startIndex + itemsPerPage, filteredPatents.length)}</strong> of <strong className="text-slate-200">{filteredPatents.length}</strong> patents
            </span>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => changePage(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-300 font-mono font-bold">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => changePage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/15 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl">
            
            {/* Modal Title Banner */}
            <div className="bg-slate-950 p-6 border-b border-white/10 flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">
                  {editingPatent ? "Edit Patent Filing Record" : "File & Register New Patent"}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Define original patent credentials, filing dates, and tech areas.</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 hover:bg-white/5 rounded-full text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Faculty Selector */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Filing Faculty Profile *</label>
                  <select
                    value={formFacultyId}
                    onChange={(e) => setFormFacultyId(e.target.value)}
                    disabled={user.role === "FACULTY"}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:opacity-60"
                  >
                    {facultyList.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.departmentName})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Technology Area */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Technology Area *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Distributed Computing, Compiler Design, Bio-Tech"
                    value={formTechnologyArea}
                    onChange={(e) => setFormTechnologyArea(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Patent Title */}
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Patent Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter complete legal patent title"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Inventors */}
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Inventors (Comma separated list) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Grace Hopper, Alan Turing, John von Neumann"
                    value={formInventors}
                    onChange={(e) => setFormInventors(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Patent Number */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Patent / Application Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. US-2025-009823B2"
                    value={formPatentNumber}
                    onChange={(e) => setFormPatentNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Organization */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Assignee Organization *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Institutional Research Corp"
                    value={formOrganization}
                    onChange={(e) => setFormOrganization(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Filing Date */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Filing Date *</label>
                  <input
                    type="date"
                    required
                    value={formFilingDate}
                    onChange={(e) => setFormFilingDate(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Patent Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  >
                    <option value={PatentStatus.FILED}>FILED</option>
                    <option value={PatentStatus.PUBLISHED}>PUBLISHED</option>
                    <option value={PatentStatus.GRANTED}>GRANTED</option>
                    <option value={PatentStatus.REJECTED}>REJECTED</option>
                  </select>
                </div>

                {/* Published Date */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Published Date (Optional)</label>
                  <input
                    type="date"
                    value={formPublishedDate}
                    onChange={(e) => setFormPublishedDate(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Granted Date */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Granted Date (Optional)</label>
                  <input
                    type="date"
                    value={formGrantedDate}
                    onChange={(e) => setFormGrantedDate(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                {/* Commercialization Status */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Commercialization Status</label>
                  <select
                    value={formCommercializationStatus}
                    onChange={(e) => setFormCommercializationStatus(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  >
                    <option value="NONE">NONE</option>
                    <option value="PENDING">PENDING</option>
                    <option value="LICENSED">LICENSED</option>
                    <option value="COMMERCIALIZED">COMMERCIALIZED</option>
                  </select>
                </div>

                {/* Revenue Potential */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Revenue / Commercial Potential</label>
                  <select
                    value={formRevenuePotential}
                    onChange={(e) => setFormRevenuePotential(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  >
                    <option value="LOW">LOW POTENTIAL</option>
                    <option value="MEDIUM">MEDIUM POTENTIAL</option>
                    <option value="HIGH">HIGH POTENTIAL</option>
                  </select>
                </div>

                {/* Description */}
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-emerald-400 uppercase block">Patent Summary / Description</label>
                  <textarea
                    rows={3}
                    placeholder="Enter brief description of the technical invention or utility claims..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
                  />
                </div>

              </div>

              {/* Buttons */}
              <div className="pt-4 border-t border-white/10 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-lg shadow-emerald-600/10 cursor-pointer"
                >
                  {editingPatent ? "Update Record" : "File Patent"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
