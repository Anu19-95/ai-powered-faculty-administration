import React, { useState, useEffect } from "react";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Filter, 
  BookOpen, 
  User, 
  Building,
  AlertTriangle,
  X,
  Info
} from "lucide-react";
import { UserRole } from "../types/schema";

interface TimetableSlot {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  facultyProfileId: string;
  facultyName: string;
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  semester: number;
  dayOfWeek: "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY";
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  timeSlot: string;
  roomNumber: string;
}

interface TimetableManagementProps {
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

const DAYS_OF_WEEK = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"] as const;

export default function TimetableManagement({ user, triggerToast, onRefresh }: TimetableManagementProps) {
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [faculty, setFaculty] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [selectedDeptFilter, setSelectedDeptFilter] = useState("all");
  const [selectedFacultyFilter, setSelectedFacultyFilter] = useState("all");
  const [selectedSemesterFilter, setSelectedSemesterFilter] = useState("all");
  const [selectedDayFilter, setSelectedDayFilter] = useState("all");
  const [roomSearch, setRoomSearch] = useState("");

  // Create / Edit Dialog State
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [currentSlotId, setCurrentSlotId] = useState<string | null>(null);

  // Form Fields
  const [formSubjectId, setFormSubjectId] = useState("");
  const [formFacultyId, setFormFacultyId] = useState("");
  const [formDeptId, setFormDeptId] = useState("");
  const [formSemester, setFormSemester] = useState("1");
  const [formDay, setFormDay] = useState<typeof DAYS_OF_WEEK[number]>("MONDAY");
  const [formStartTime, setFormStartTime] = useState("09:00");
  const [formEndTime, setFormEndTime] = useState("10:30");
  const [formRoom, setFormRoom] = useState("");

  // Conflict state (from server)
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [timetableRes, subjectsRes, facultyRes, deptsRes] = await Promise.all([
        fetch("/api/timetables/list"),
        fetch("/api/subjects/list"),
        fetch("/api/faculty/list"),
        fetch("/api/departments/list")
      ]);

      if (timetableRes.ok) {
        let list = await timetableRes.json();
        // Default Department filter for HOD
        if (user.role === UserRole.HOD && user.departmentId) {
          setSelectedDeptFilter(user.departmentId);
        }
        setSlots(list);
      }
      if (subjectsRes.ok) setSubjects(await subjectsRes.json());
      if (facultyRes.ok) setFaculty(await facultyRes.json());
      if (deptsRes.ok) setDepartments(await deptsRes.json());
    } catch (err) {
      console.error("Error loading timetable data:", err);
    } finally {
      setLoading(false);
    }
  };

  const reloadSlots = async () => {
    try {
      const timetableRes = await fetch("/api/timetables/list");
      if (timetableRes.ok) {
        setSlots(await timetableRes.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenCreate = () => {
    setFormMode("create");
    setCurrentSlotId(null);
    setServerError(null);

    // Seed defaults
    if (subjects.length > 0) setFormSubjectId(subjects[0].id);
    if (faculty.length > 0) setFormFacultyId(faculty[0].id);
    if (departments.length > 0) {
      // HOD default dept
      if (user.role === UserRole.HOD && user.departmentId) {
        setFormDeptId(user.departmentId);
      } else {
        setFormDeptId(departments[0].id);
      }
    }
    setFormSemester("1");
    setFormDay("MONDAY");
    setFormStartTime("09:00");
    setFormEndTime("10:30");
    setFormRoom("");
    setShowForm(true);
  };

  const handleOpenEdit = (slot: TimetableSlot) => {
    setFormMode("edit");
    setCurrentSlotId(slot.id);
    setServerError(null);

    setFormSubjectId(slot.subjectId);
    setFormFacultyId(slot.facultyProfileId);
    setFormDeptId(slot.departmentId);
    setFormSemester(slot.semester.toString());
    setFormDay(slot.dayOfWeek);
    setFormStartTime(slot.startTime);
    setFormEndTime(slot.endTime);
    setFormRoom(slot.roomNumber);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!formSubjectId || !formFacultyId || !formDeptId || !formSemester || !formDay || !formStartTime || !formEndTime || !formRoom) {
      triggerToast("Please populate all schedule fields");
      return;
    }

    const payload = {
      subjectId: formSubjectId,
      facultyProfileId: formFacultyId,
      departmentId: formDeptId,
      semester: parseInt(formSemester),
      dayOfWeek: formDay,
      startTime: formStartTime,
      endTime: formEndTime,
      timeSlot: `${formStartTime} - ${formEndTime}`,
      roomNumber: formRoom
    };

    const url = formMode === "create" ? "/api/timetables/create" : `/api/timetables/${currentSlotId}`;
    const method = formMode === "create" ? "POST" : "PUT";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        triggerToast(`Timetable schedule slot ${formMode === "create" ? "created" : "updated"} successfully!`);
        setShowForm(false);
        await reloadSlots();
        if (onRefresh) onRefresh();
      } else if (res.status === 409) {
        const err = await res.json();
        setServerError(err.error || "Conflict detected.");
      } else {
        const err = await res.json();
        setServerError(err.error || "An error occurred while saving the timetable slot.");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Network communication error.");
    }
  };

  const handleDelete = async (slotId: string) => {
    if (!confirm("Are you absolutely sure you want to delete this scheduled class slot?")) return;

    try {
      const res = await fetch(`/api/timetables/${slotId}`, {
        method: "DELETE"
      });

      if (res.ok) {
        triggerToast("Schedule slot deleted from timetable registry.");
        await reloadSlots();
        if (onRefresh) onRefresh();
      } else {
        const err = await res.json();
        triggerToast(`Deletion failed: ${err.error || "Unknown"}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filter slots implementation
  const filteredSlots = slots.filter(s => {
    const matchDept = selectedDeptFilter === "all" || s.departmentId === selectedDeptFilter;
    const matchFaculty = selectedFacultyFilter === "all" || s.facultyProfileId === selectedFacultyFilter;
    const matchSemester = selectedSemesterFilter === "all" || s.semester === parseInt(selectedSemesterFilter);
    const matchDay = selectedDayFilter === "all" || s.dayOfWeek === selectedDayFilter;
    const matchRoom = s.roomNumber.toLowerCase().includes(roomSearch.toLowerCase()) || 
                      s.subjectName.toLowerCase().includes(roomSearch.toLowerCase()) ||
                      s.subjectCode.toLowerCase().includes(roomSearch.toLowerCase());

    return matchDept && matchFaculty && matchSemester && matchDay && matchRoom;
  });

  // Organize filtered slots by Day of the Week for the Grid
  const slotsByDay = DAYS_OF_WEEK.reduce((acc, day) => {
    acc[day] = filteredSlots
      .filter(s => s.dayOfWeek === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    return acc;
  }, {} as Record<typeof DAYS_OF_WEEK[number], TimetableSlot[]>);

  return (
    <div className="space-y-8 animate-fade-in text-slate-300">
      
      {/* 1. Header & Actions bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">System Scheduling Console</h3>
          <p className="text-xs text-slate-400 mt-1">Classroom allocations and real-time conflict collision matching</p>
        </div>

        {(user.role === UserRole.ADMIN || user.role === UserRole.HOD) && (
          <button
            onClick={handleOpenCreate}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center space-x-2 border border-white/5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Class Period</span>
          </button>
        )}
      </div>

      {/* 2. Interactive Schedule Filter Panel */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 rounded-2xl shadow-xl shadow-black/10">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          
          {/* Department filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1.5 flex items-center space-x-1.5">
              <Building className="w-3 h-3 text-indigo-400" />
              <span>Department</span>
            </label>
            <select
              value={selectedDeptFilter}
              onChange={(e) => setSelectedDeptFilter(e.target.value)}
              disabled={user.role === UserRole.HOD}
              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-xs text-white focus:outline-none"
            >
              <option className="bg-[#020617]" value="all">All Departments</option>
              {departments.map(d => (
                <option key={d.id} className="bg-[#020617]" value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          {/* Faculty filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1.5 flex items-center space-x-1.5">
              <User className="w-3 h-3 text-indigo-400" />
              <span>Faculty Member</span>
            </label>
            <select
              value={selectedFacultyFilter}
              onChange={(e) => setSelectedFacultyFilter(e.target.value)}
              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-xs text-white focus:outline-none"
            >
              <option className="bg-[#020617]" value="all">All Faculty</option>
              {faculty.map(f => (
                <option key={f.id} className="bg-[#020617]" value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          {/* Semester Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1.5 flex items-center space-x-1.5">
              <BookOpen className="w-3 h-3 text-indigo-400" />
              <span>Semester</span>
            </label>
            <select
              value={selectedSemesterFilter}
              onChange={(e) => setSelectedSemesterFilter(e.target.value)}
              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-xs text-white focus:outline-none"
            >
              <option className="bg-[#020617]" value="all">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                <option key={s} className="bg-[#020617]" value={s}>Semester {s}</option>
              ))}
            </select>
          </div>

          {/* Day of week filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1.5 flex items-center space-x-1.5">
              <Calendar className="w-3 h-3 text-indigo-400" />
              <span>Day of Week</span>
            </label>
            <select
              value={selectedDayFilter}
              onChange={(e) => setSelectedDayFilter(e.target.value)}
              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-xs text-white focus:outline-none"
            >
              <option className="bg-[#020617]" value="all">All Days</option>
              {DAYS_OF_WEEK.map(d => (
                <option key={d} className="bg-[#020617]" value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Room / Subject Search */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1.5 flex items-center space-x-1.5">
              <Search className="w-3 h-3 text-indigo-400" />
              <span>Search Room / Subject</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Room 302, CS101..."
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>

        </div>
      </div>

      {/* 3. Grid Visual Presentation (Weekly Schedule) */}
      <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
        {DAYS_OF_WEEK.map((day) => {
          // If a day filter is applied, skip non-matching days
          if (selectedDayFilter !== "all" && selectedDayFilter !== day) return null;

          const slotsForDay = slotsByDay[day];

          return (
            <div 
              key={day} 
              className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl shadow-black/10 flex flex-col h-fit"
            >
              {/* Day Header */}
              <div className="bg-[#020617]/60 p-4 border-b border-white/5 flex justify-between items-center">
                <span className="text-xs font-bold text-indigo-400 tracking-wider uppercase">{day}</span>
                <span className="px-2 py-0.5 bg-white/5 text-slate-400 text-[10px] rounded font-semibold border border-white/5">
                  {slotsForDay.length} Slots
                </span>
              </div>

              {/* Slots List */}
              <div className="p-4 space-y-4 flex-1">
                {slotsForDay.length > 0 ? (
                  slotsForDay.map((slot) => (
                    <div 
                      key={slot.id} 
                      className="p-4 bg-[#020617]/60 border border-white/5 rounded-xl hover:border-indigo-500/30 transition-all space-y-2 relative group"
                    >
                      {/* Subject Code and Name */}
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-mono text-indigo-300 font-bold bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/15">
                            {slot.subjectCode}
                          </span>
                          
                          {/* Admin/HOD controls on hover */}
                          {(user.role === UserRole.ADMIN || user.role === UserRole.HOD) && (
                            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={() => handleOpenEdit(slot)}
                                className="p-1 hover:text-indigo-400 transition-colors" 
                                title="Edit Slot"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={() => handleDelete(slot.id)}
                                className="p-1 hover:text-rose-400 transition-colors" 
                                title="Delete Slot"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-white mt-1.5 leading-snug">{slot.subjectName}</h4>
                      </div>

                      {/* Professional details */}
                      <div className="space-y-1 text-[10px] text-slate-400 font-semibold pl-0.5">
                        <div className="flex items-center space-x-1.5">
                          <User className="w-3 h-3 text-slate-500" />
                          <span className="text-slate-300 truncate" title={slot.facultyName}>{slot.facultyName}</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <Clock className="w-3 h-3 text-slate-500" />
                          <span>{slot.startTime} - {slot.endTime}</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          <span className="text-slate-200">{slot.roomNumber}</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <Building className="w-3 h-3 text-slate-500" />
                          <span>Semester {slot.semester} | {slot.departmentCode}</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[11px] text-slate-500 italic text-center py-6">No classes scheduled.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. DIALOG MODAL: Create / Edit Slot Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#020617] border border-white/10 p-6 rounded-2xl max-w-md w-full shadow-2xl shadow-black/80 space-y-4 animate-fade-in">
            <div className="flex justify-between items-start border-b border-white/5 pb-3">
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  {formMode === "create" ? "Schedule Class Slot" : "Modify Timetable Slot"}
                </h4>
                <p className="text-[10px] text-slate-400">Conflict engine evaluates classrooms and faculty overlaps</p>
              </div>
              <button 
                onClick={() => setShowForm(false)} 
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Error alerts directly showing conflict details */}
            {serverError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-[11px] text-rose-300 flex items-start space-x-2 animate-pulse">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              
              {/* Subject selector */}
              <div>
                <label className="block text-slate-400 mb-1">Course Syllabus Item</label>
                <select
                  value={formSubjectId}
                  onChange={(e) => setFormSubjectId(e.target.value)}
                  className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 font-semibold"
                >
                  {subjects.map(s => (
                    <option key={s.id} className="bg-[#020617]" value={s.id}>{s.code} - {s.name}</option>
                  ))}
                </select>
              </div>

              {/* Faculty selector */}
              <div>
                <label className="block text-slate-400 mb-1">Assigned Faculty Member</label>
                <select
                  value={formFacultyId}
                  onChange={(e) => setFormFacultyId(e.target.value)}
                  className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 font-semibold"
                >
                  {faculty.map(f => (
                    <option key={f.id} className="bg-[#020617]" value={f.id}>{f.name} ({f.specialization})</option>
                  ))}
                </select>
              </div>

              {/* Department and Semester */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Department Sector</label>
                  <select
                    value={formDeptId}
                    onChange={(e) => setFormDeptId(e.target.value)}
                    disabled={user.role === UserRole.HOD}
                    className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    {departments.map(d => (
                      <option key={d.id} className="bg-[#020617]" value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Target Semester</label>
                  <select
                    value={formSemester}
                    onChange={(e) => setFormSemester(e.target.value)}
                    className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} className="bg-[#020617]" value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Day of week & Room Number */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Day of Week</label>
                  <select
                    value={formDay}
                    onChange={(e: any) => setFormDay(e.target.value)}
                    className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    {DAYS_OF_WEEK.map(d => (
                      <option key={d} className="bg-[#020617]" value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Room / Classroom</label>
                  <input
                    type="text"
                    value={formRoom}
                    onChange={(e) => setFormRoom(e.target.value)}
                    placeholder="e.g. Room 302"
                    className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2.5 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500"
                  />
                </div>
              </div>

              {/* Time Interval */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Start Time (HH:MM)</label>
                  <input
                    type="time"
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">End Time (HH:MM)</label>
                  <input
                    type="time"
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    className="w-full bg-[#020617]/80 border border-slate-800 px-3 py-2 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl uppercase tracking-wider transition-colors cursor-pointer border border-indigo-400/20 shadow-lg shadow-indigo-600/10 mt-2"
              >
                {formMode === "create" ? "Schedule Slot" : "Apply Modifications"}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
