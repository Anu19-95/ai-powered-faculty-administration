import React, { useState, useEffect } from "react";
import { 
  BookOpen, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Filter, 
  User, 
  Layers, 
  GraduationCap, 
  ChevronLeft, 
  ChevronRight,
  Sparkles,
  Award,
  Clock
} from "lucide-react";
import { UserRole } from "../types/schema";

interface Subject {
  id: string;
  name: string;
  code: string;
  departmentId: string;
  departmentName: string;
  credits: number;
  contactHours: number;
  semester: number;
  theoryHours: number;
  labHours: number;
  assignedFacultyId?: string;
  assignedFacultyName: string;
}

interface Department {
  id: string;
  name: string;
  code: string;
}

interface Faculty {
  id: string;
  name: string;
  designation: string;
}

interface SubjectManagementProps {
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

export default function SubjectManagement({ user, triggerToast, onRefresh }: SubjectManagementProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [semesterFilter, setSemesterFilter] = useState("all");

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [currentSubjectId, setCurrentSubjectId] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [credits, setCredits] = useState(3);
  const [contactHours, setContactHours] = useState(3);
  const [semester, setSemester] = useState(1);
  const [theoryHours, setTheoryHours] = useState(3);
  const [labHours, setLabHours] = useState(0);
  const [assignedFacultyId, setAssignedFacultyId] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const [subRes, deptRes, facRes] = await Promise.all([
        fetch("/api/subjects/list"),
        fetch("/api/departments/list"),
        fetch("/api/faculty/list")
      ]);

      if (subRes.ok) {
        let list = await subRes.json();
        // HOD filter (can see department subjects only)
        if (user.role === UserRole.HOD) {
          list = list.filter((s: Subject) => {
            return s.departmentId === user.departmentId || s.departmentName.toLowerCase().includes((user.selectedDepartment || "").toLowerCase());
          });
        }
        setSubjects(list);
      }

      if (deptRes.ok) {
        setDepartments(await deptRes.json());
      }

      if (facRes.ok) {
        setFaculty(await facRes.json());
      }

    } catch (err) {
      console.error("Error fetching subject assets:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim() || !departmentId) {
      triggerToast("Name, Code, and Department selection are required.");
      return;
    }

    const payload = {
      name,
      code,
      departmentId,
      credits,
      contactHours: theoryHours + labHours,
      semester,
      theoryHours,
      labHours,
      assignedFacultyId
    };

    const url = formMode === "create" ? "/api/subjects" : `/api/subjects/${currentSubjectId}`;
    const method = formMode === "create" ? "POST" : "PUT";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        triggerToast(formMode === "create" ? "Subject syllabus registered!" : "Subject details updated!");
        setShowForm(false);
        resetForm();
        fetchData();
        if (onRefresh) onRefresh();
      } else {
        const errData = await res.json();
        triggerToast(errData.error || "Failed to commit subject.");
      }
    } catch (err) {
      triggerToast("Server connection error.");
    }
  };

  const handleEdit = (sub: Subject) => {
    setFormMode("edit");
    setCurrentSubjectId(sub.id);
    setName(sub.name);
    setCode(sub.code);
    setDepartmentId(sub.departmentId);
    setCredits(sub.credits);
    setContactHours(sub.contactHours);
    setSemester(sub.semester);
    setTheoryHours(sub.theoryHours);
    setLabHours(sub.labHours);
    setAssignedFacultyId(sub.assignedFacultyId || "");
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this subject?")) {
      return;
    }

    try {
      const res = await fetch(`/api/subjects/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        triggerToast("Subject syllabus removed successfully.");
        fetchData();
        if (onRefresh) onRefresh();
      } else {
        triggerToast("Failed to delete subject.");
      }
    } catch (err) {
      triggerToast("Error communicating deletion.");
    }
  };

  const resetForm = () => {
    setName("");
    setCode("");
    setDepartmentId(user.departmentId || "");
    setCredits(3);
    setContactHours(3);
    setSemester(1);
    setTheoryHours(3);
    setLabHours(0);
    setAssignedFacultyId("");
    setCurrentSubjectId(null);
  };

  // Filter & Search
  const filteredSubjects = subjects.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          s.assignedFacultyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = deptFilter === "all" || s.departmentId === deptFilter;
    const matchesSemester = semesterFilter === "all" || s.semester.toString() === semesterFilter;
    
    return matchesSearch && matchesDept && matchesSemester;
  });

  // Paginated list
  const totalPages = Math.max(1, Math.ceil(filteredSubjects.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedSubjects = filteredSubjects.slice(startIndex, startIndex + itemsPerPage);

  const canEdit = user.role === UserRole.ADMIN || user.role === UserRole.HOD;

  // Stats
  const totalSubjectsCount = subjects.length;
  const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
  const avgCredits = totalSubjectsCount > 0 ? (totalCredits / totalSubjectsCount).toFixed(1) : "0";
  const labCourses = subjects.filter(s => s.labHours > 0).length;

  return (
    <div className="space-y-6">
      
      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center space-x-4 shadow-lg shadow-black/10">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Total Curriculum</span>
            <span className="text-2xl font-bold text-white mt-1 block">{totalSubjectsCount} Subjects</span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center space-x-4 shadow-lg shadow-black/10">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Average Credits</span>
            <span className="text-2xl font-bold text-white mt-1 block">{avgCredits} CR</span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center space-x-4 shadow-lg shadow-black/10">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold tracking-wider block uppercase">Practicum / Lab Intensive</span>
            <span className="text-2xl font-bold text-white mt-1 block">{labCourses} Labs</span>
          </div>
        </div>
      </div>

      {/* Main Board */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl shadow-black/10 space-y-6">
        
        {/* Title & Plus Button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Course Syllabus Catalog</h2>
              <p className="text-xs text-slate-400 mt-0.5">Configure course credits, semester mappings, and assigned faculty lecturers.</p>
            </div>
          </div>

          {canEdit && (
            <button
              onClick={() => {
                setFormMode("create");
                resetForm();
                setShowForm(true);
              }}
              className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-semibold rounded-xl text-xs flex items-center space-x-2 transition-all shadow-lg shadow-indigo-500/25"
            >
              <Plus className="w-4 h-4" />
              <span>Create Subject</span>
            </button>
          )}
        </div>

        {/* Filters Panel */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2">
          
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by name, code, or lecturer..."
              className="w-full bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 placeholder-slate-500 text-slate-200"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-400">Sector:</span>
            </div>
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-900 border border-white/10 text-xs py-2 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.code} - {d.name}</option>
              ))}
            </select>

            <span className="text-xs text-slate-500">|</span>

            <select
              value={semesterFilter}
              onChange={(e) => {
                setSemesterFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-900 border border-white/10 text-xs py-2 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
            >
              <option value="all">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                <option key={s} value={s.toString()}>Semester {s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Modal form */}
        {showForm && (
          <div className="fixed inset-0 z-50 bg-[#020617]/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-950/95 border border-white/15 p-8 rounded-3xl w-full max-w-lg space-y-6 shadow-2xl relative">
              <div className="flex items-center space-x-3 border-b border-white/10 pb-4">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  {formMode === "create" ? "Formulate Syllabus Course" : `Modify Syllabus Course`}
                </h3>
              </div>

              <form onSubmit={handleCreateOrUpdate} className="space-y-4 text-sm text-slate-300">
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Course Title</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Distributed Databases"
                      className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Course Code</label>
                    <input
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="e.g. CS-402"
                      className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Department</label>
                    <select
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      required
                      className="w-full bg-slate-900 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
                    >
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Target Semester</label>
                    <select
                      value={semester}
                      onChange={(e) => setSemester(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
                    >
                      {[1,2,3,4,5,6,7,8].map(s => (
                        <option key={s} value={s}>Semester {s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Credits</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={6}
                      value={credits}
                      onChange={(e) => setCredits(Number(e.target.value))}
                      className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Theory Hrs/Wk</label>
                    <input
                      type="number"
                      min={0}
                      value={theoryHours}
                      onChange={(e) => setTheoryHours(Number(e.target.value))}
                      className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Lab Hrs/Wk</label>
                    <input
                      type="number"
                      min={0}
                      value={labHours}
                      onChange={(e) => setLabHours(Number(e.target.value))}
                      className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Assigned Lecturer</label>
                  <select
                    value={assignedFacultyId}
                    onChange={(e) => setAssignedFacultyId(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
                  >
                    <option value="">No Instructor Assigned</option>
                    {faculty.map((f) => (
                      <option key={f.id} value={f.id}>{f.name} ({f.designation})</option>
                    ))}
                  </select>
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
                    {formMode === "create" ? "Establish Subject" : "Commit Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Subjects list grid */}
        {loading ? (
          <div className="flex justify-center items-center py-12 space-x-2 text-slate-400">
            <span className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></span>
            <span className="text-xs font-mono">Synchronizing syllabus...</span>
          </div>
        ) : paginatedSubjects.length === 0 ? (
          <div className="text-center py-12 text-slate-500 font-medium">
            <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p>No syllabus listings found matching selected filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedSubjects.map((s) => (
              <div key={s.id} className="bg-white/5 border border-white/10 p-5 rounded-2xl flex flex-col justify-between hover:border-indigo-500/30 transition-all space-y-4 shadow-xl shadow-black/10">
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded font-mono text-[9px] font-bold uppercase">
                        {s.code}
                      </span>
                      <h3 className="text-sm font-bold text-white mt-1.5 line-clamp-1">{s.name}</h3>
                    </div>
                    <span className="bg-slate-900 text-slate-300 px-2.5 py-0.5 rounded font-mono text-[10px] border border-white/5">
                      {s.credits} Credits
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-1">
                    <p className="flex items-center space-x-1.5">
                      <Layers className="w-3.5 h-3.5 text-slate-500" />
                      <span>{s.departmentName} | Semester {s.semester}</span>
                    </p>
                    <p className="flex items-center space-x-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span className="text-slate-200">Faculty: <b>{s.assignedFacultyName}</b></span>
                    </p>
                  </div>

                  <div className="flex items-center space-x-4 pt-1 font-mono text-[10px] text-slate-400">
                    <span className="flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                      <span>Theory: {s.theoryHours} hrs</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                      <span>Lab: {s.labHours} hrs</span>
                    </span>
                  </div>
                </div>

                {canEdit && (
                  <div className="pt-3 border-t border-white/5 flex items-center justify-end space-x-2">
                    <button
                      onClick={() => handleEdit(s)}
                      className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded hover:text-white transition-colors border border-white/5 text-[11px] flex items-center space-x-1"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="p-1.5 bg-white/5 hover:bg-rose-500/10 text-slate-300 hover:text-rose-400 rounded transition-colors border border-white/5 text-[11px] flex items-center space-x-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-white/5 text-xs text-slate-400">
            <span>Showing Page <b>{currentPage}</b> of <b>{totalPages}</b> ({filteredSubjects.length} entries)</span>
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
