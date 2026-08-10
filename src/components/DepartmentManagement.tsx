import React, { useState, useEffect } from "react";
import { 
  Building, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Filter, 
  Users, 
  BookOpen, 
  ArrowUpDown, 
  CheckCircle, 
  XCircle, 
  ChevronLeft, 
  ChevronRight,
  Sparkles,
  Info
} from "lucide-react";
import { UserRole } from "../types/schema";

interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  hodUserId?: string;
  status: string;
  hodName: string;
  membersCount: number;
  subjectsCount: number;
}

interface DepartmentManagementProps {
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

export default function DepartmentManagement({ user, triggerToast, onRefresh }: DepartmentManagementProps) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  
  // Dialog/Form states
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [currentDeptId, setCurrentDeptId] = useState<string | null>(null);
  
  // Form fields
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [hodUserId, setHodUserId] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  
  // List of potential HOD users to assign (role HOD)
  const [hodUsers, setHodUsers] = useState<any[]>([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/departments/list");
      if (res.ok) {
        let list = await res.json();
        
        // If HOD, view only their own department (by selected department or user's assigned department)
        if (user.role === UserRole.HOD) {
          list = list.filter((d: Department) => {
            return d.id === user.departmentId || d.hodUserId === user.id || d.name.toLowerCase().includes((user.selectedDepartment || "").toLowerCase());
          });
        }
        
        setDepartments(list);
      }
    } catch (err) {
      console.error("Error loading departments:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHodUsers = async () => {
    try {
      const res = await fetch("/api/faculty/list");
      if (res.ok) {
        const facultyList = await res.json();
        setHodUsers(facultyList);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDepartments();
    fetchHodUsers();
  }, [user]);

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      triggerToast("Name and Code are required.");
      return;
    }

    const payload = { name, code, description, hodUserId, status };
    const url = formMode === "create" ? "/api/departments" : `/api/departments/${currentDeptId}`;
    const method = formMode === "create" ? "POST" : "PUT";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        triggerToast(formMode === "create" ? "Department created successfully!" : "Department updated successfully!");
        setShowForm(false);
        resetForm();
        fetchDepartments();
        if (onRefresh) onRefresh();
      } else {
        const errData = await res.json();
        triggerToast(errData.error || "Failed to process department.");
      }
    } catch (err) {
      triggerToast("Error communicating with server.");
    }
  };

  const handleEdit = (dept: Department) => {
    setFormMode("edit");
    setCurrentDeptId(dept.id);
    setName(dept.name);
    setCode(dept.code);
    setDescription(dept.description);
    setHodUserId(dept.hodUserId || "");
    setStatus(dept.status || "ACTIVE");
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this department? This will soft-delete the department and mark it inactive.")) {
      return;
    }

    try {
      const res = await fetch(`/api/departments/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        triggerToast("Department soft-deleted successfully.");
        fetchDepartments();
        if (onRefresh) onRefresh();
      } else {
        triggerToast("Failed to delete department.");
      }
    } catch (err) {
      triggerToast("Error deleting department.");
    }
  };

  const resetForm = () => {
    setName("");
    setCode("");
    setDescription("");
    setHodUserId("");
    setStatus("ACTIVE");
    setCurrentDeptId(null);
  };

  // Filter & Search
  const filteredDepts = departments.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          d.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          d.hodName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Paginated list
  const totalPages = Math.max(1, Math.ceil(filteredDepts.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedDepts = filteredDepts.slice(startIndex, startIndex + itemsPerPage);

  const isAdmin = user.role === UserRole.ADMIN;
  const isPrincipal = user.role === UserRole.PRINCIPAL;

  // Stats computation
  const totalCount = departments.length;
  const activeCount = departments.filter(d => d.status === "ACTIVE").length;
  const inactiveCount = departments.filter(d => d.status === "INACTIVE").length;
  const totalFacultyCount = departments.reduce((acc, d) => acc + d.membersCount, 0);

  return (
    <div className="space-y-6">
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center space-x-4 shadow-lg shadow-black/10">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Total Sectors</span>
            <span className="text-2xl font-bold text-white mt-1 block">{totalCount}</span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center space-x-4 shadow-lg shadow-black/10">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Active Sectors</span>
            <span className="text-2xl font-bold text-white mt-1 block">{activeCount}</span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center space-x-4 shadow-lg shadow-black/10">
          <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Suspended</span>
            <span className="text-2xl font-bold text-white mt-1 block">{inactiveCount}</span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center space-x-4 shadow-lg shadow-black/10">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Sector Personnel</span>
            <span className="text-2xl font-bold text-white mt-1 block">{totalFacultyCount}</span>
          </div>
        </div>
      </div>

      {/* Control panel & Table */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl shadow-black/10 space-y-6">
        
        {/* Header row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Department Catalog & Org-Chart</h2>
              <p className="text-xs text-slate-400 mt-0.5">Manage administrative departments, codes, and assigned HOD chairs.</p>
            </div>
          </div>

          {isAdmin && (
            <button
              onClick={() => {
                setFormMode("create");
                resetForm();
                setShowForm(true);
              }}
              className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-semibold rounded-xl text-xs flex items-center space-x-2 transition-all shadow-lg shadow-indigo-500/25"
            >
              <Plus className="w-4 h-4" />
              <span>Provision Sector</span>
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by department name, code, or HOD..."
              className="w-full bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 placeholder-slate-500 text-slate-200"
            />
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-900 border border-white/10 text-xs py-2 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
            >
              <option value="all">All Sector Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Suspended</option>
            </select>
          </div>
        </div>

        {/* Form Modal overlay */}
        {showForm && (
          <div className="fixed inset-0 z-50 bg-[#020617]/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-950/95 border border-white/15 p-8 rounded-3xl w-full max-w-lg space-y-6 shadow-2xl relative">
              <div className="flex items-center space-x-3 border-b border-white/10 pb-4">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  {formMode === "create" ? "Provision New Department" : `Modify Department Sector`}
                </h3>
              </div>

              <form onSubmit={handleCreateOrUpdate} className="space-y-4 text-sm text-slate-300">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Department Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Mechanical Engineering"
                      className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Department Code</label>
                    <input
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="e.g. ME"
                      className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 uppercase"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Brief Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Focus areas, specialized labs, curriculum goals..."
                    className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 h-20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Assigned HOD Chair</label>
                  <select
                    value={hodUserId}
                    onChange={(e) => setHodUserId(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
                  >
                    <option value="">No HOD Assigned</option>
                    {hodUsers.map((h) => (
                      <option key={h.userId} value={h.userId}>{h.name} ({h.designation})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Sector Status</label>
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="status" 
                        value="ACTIVE" 
                        checked={status === "ACTIVE"} 
                        onChange={() => setStatus("ACTIVE")} 
                        className="text-indigo-500 focus:ring-indigo-500 bg-white/5 border-white/10"
                      />
                      <span>Active</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        type="radio" 
                        name="status" 
                        value="INACTIVE" 
                        checked={status === "INACTIVE"} 
                        onChange={() => setStatus("INACTIVE")}
                        className="text-indigo-500 focus:ring-indigo-500 bg-white/5 border-white/10"
                      />
                      <span>Suspended</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-white/5 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      resetForm();
                    }}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/5 text-slate-300 font-semibold rounded-xl text-xs transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold rounded-xl text-xs transition-all shadow-lg shadow-indigo-500/25"
                  >
                    {formMode === "create" ? "Establish Sector" : "Commit Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Department Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center py-12 space-x-2 text-slate-400">
              <span className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></span>
              <span className="text-xs font-mono">Synchronizing org-chart...</span>
            </div>
          ) : paginatedDepts.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-medium">
              <Building className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <p>No department sectors located matching search filters.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/5 text-slate-400 font-mono">
                  <th className="py-3 px-4 font-semibold uppercase">Department Code & Name</th>
                  <th className="py-3 px-4 font-semibold uppercase">HOD Chair</th>
                  <th className="py-3 px-4 font-semibold uppercase">Personnel</th>
                  <th className="py-3 px-4 font-semibold uppercase">Subjects</th>
                  <th className="py-3 px-4 font-semibold uppercase">Status</th>
                  {isAdmin && <th className="py-3 px-4 font-semibold uppercase text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {paginatedDepts.map((d) => (
                  <tr key={d.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-4">
                      <div className="font-semibold text-white flex items-center space-x-2">
                        <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded font-mono text-[10px]">
                          {d.code}
                        </span>
                        <span>{d.name}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-1 line-clamp-1">{d.description || "No sector details provided."}</span>
                    </td>
                    <td className="py-4 px-4 font-medium text-slate-200">
                      <div className="flex items-center space-x-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0"></span>
                        <span>{d.hodName}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono">
                      <div className="flex items-center space-x-1">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span>{d.membersCount} faculty</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono">
                      <div className="flex items-center space-x-1">
                        <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                        <span>{d.subjectsCount} courses</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase border ${
                        d.status === "ACTIVE" 
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                          : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                      }`}>
                        {d.status}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleEdit(d)}
                            className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded hover:text-white transition-colors border border-white/5"
                            title="Edit sector details"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(d.id)}
                            className="p-1.5 bg-white/5 hover:bg-rose-500/10 text-slate-300 hover:text-rose-400 rounded transition-colors border border-white/5"
                            title="Decommission department"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Row */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-white/5 text-xs text-slate-400">
            <span>Showing Page <b>{currentPage}</b> of <b>{totalPages}</b> ({filteredDepts.length} entries)</span>
            <div className="flex items-center space-x-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                className="p-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl disabled:opacity-30 disabled:hover:bg-white/5 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                className="p-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl disabled:opacity-30 disabled:hover:bg-white/5 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
