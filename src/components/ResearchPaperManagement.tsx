import React, { useState, useEffect } from "react";
import {
  FileText,
  Plus,
  Edit2,
  Trash2,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Calendar,
  Award,
  Link,
  Eye,
  X,
  CheckCircle,
  HelpCircle,
  User,
  ExternalLink
} from "lucide-react";
import { ResearchPaper, ResearchStatus } from "../types/schema";

interface FacultyMember {
  id: string;
  name: string;
  designation: string;
  departmentName: string;
  departmentId: string;
  employeeId?: string;
}

interface ResearchPaperManagementProps {
  user: any;
  triggerToast: (msg: string) => void;
  onRefresh?: () => void;
}

export default function ResearchPaperManagement({ user, triggerToast, onRefresh }: ResearchPaperManagementProps) {
  const [papers, setPapers] = useState<ResearchPaper[]>([]);
  const [facultyList, setFacultyList] = useState<FacultyMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingPaper, setEditingPaper] = useState<ResearchPaper | null>(null);

  // Filter and Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedResearchArea, setSelectedResearchArea] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedIndexFilter, setSelectedIndexFilter] = useState("ALL"); // ALL, SCOPUS, SCI, UGC, IEEE, SPRINGER, ELSEVIER
  const [selectedFacultyFilter, setSelectedFacultyFilter] = useState("ALL");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Form states
  const [formFacultyId, setFormFacultyId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formAuthors, setFormAuthors] = useState("");
  const [formJournal, setFormJournal] = useState("");
  const [formConference, setFormConference] = useState("");
  const [formPublisher, setFormPublisher] = useState("");
  const [formPublicationDate, setFormPublicationDate] = useState("");
  const [formDoi, setFormDoi] = useState("");
  const [formScopusIndexed, setFormScopusIndexed] = useState(false);
  const [formSci, setFormSci] = useState(false);
  const [formUgcCare, setFormUgcCare] = useState(false);
  const [formCitations, setFormCitations] = useState(0);
  const [formImpactFactor, setFormImpactFactor] = useState(0);
  const [formResearchArea, setFormResearchArea] = useState("");
  const [formStatus, setFormStatus] = useState<ResearchStatus>(ResearchStatus.SUBMITTED);

  // Advanced fields added in Phase 7
  const [formIsbnIssn, setFormIsbnIssn] = useState("");
  const [formPublicationYear, setFormPublicationYear] = useState<number | "">("");
  const [formIeee, setFormIeee] = useState(false);
  const [formSpringer, setFormSpringer] = useState(false);
  const [formElsevier, setFormElsevier] = useState(false);
  const [formCoAuthors, setFormCoAuthors] = useState("");

  // Fetch paper list and faculty list
  const fetchData = async () => {
    setLoading(true);
    try {
      const [papersRes, facultyRes] = await Promise.all([
        fetch("/api/research/list"),
        fetch("/api/faculty/list")
      ]);

      if (papersRes.ok) {
        const papersData = await papersRes.json();
        setPapers(papersData);
      }
      if (facultyRes.ok) {
        const facultyData = await facultyRes.json();
        setFacultyList(facultyData);
      }
    } catch (err) {
      console.error("Error loading research papers:", err);
      triggerToast("Failed to load research datasets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Pre-fill form if editing, or set defaults
  const openCreateModal = () => {
    setEditingPaper(null);
    setFormTitle("");
    setFormAuthors("");
    setFormJournal("");
    setFormConference("");
    setFormPublisher("");
    setFormPublicationDate(new Date().toISOString().split("T")[0]);
    setFormDoi("");
    setFormScopusIndexed(false);
    setFormSci(false);
    setFormUgcCare(false);
    setFormCitations(0);
    setFormImpactFactor(0);
    setFormResearchArea("");
    setFormStatus(ResearchStatus.PUBLISHED);

    // Advanced fields
    setFormIsbnIssn("");
    setFormPublicationYear("");
    setFormIeee(false);
    setFormSpringer(false);
    setFormElsevier(false);
    setFormCoAuthors("");

    // Default faculty ID selection
    if (user.role === "FACULTY") {
      const matchedFac = facultyList.find(f => f.employeeId === user.employeeId || f.id === user.id);
      setFormFacultyId(matchedFac?.id || facultyList[0]?.id || "");
    } else {
      setFormFacultyId(facultyList[0]?.id || "");
    }
    setShowModal(true);
  };

  const openEditModal = (paper: ResearchPaper) => {
    setEditingPaper(paper);
    setFormFacultyId(paper.facultyProfileId);
    setFormTitle(paper.title);
    setFormAuthors(paper.authors);
    setFormJournal(paper.journal || "");
    setFormConference(paper.conference || "");
    setFormPublisher(paper.publisher || "");
    setFormPublicationDate(paper.publicationDate);
    setFormDoi(paper.doi || "");
    setFormScopusIndexed(!!paper.scopusIndexed);
    setFormSci(!!paper.sci);
    setFormUgcCare(!!paper.ugcCare);
    setFormCitations(paper.citations || 0);
    setFormImpactFactor(paper.impactFactor || 0);
    setFormResearchArea(paper.researchArea);
    setFormStatus(paper.status);

    // Advanced fields
    setFormIsbnIssn(paper.isbnIssn || "");
    setFormPublicationYear(paper.publicationYear || "");
    setFormIeee(!!paper.ieee);
    setFormSpringer(!!paper.springer);
    setFormElsevier(!!paper.elsevier);
    setFormCoAuthors(paper.coAuthors || "");
    
    setShowModal(true);
  };

  // Handle Form submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formAuthors || !formPublicationDate || !formResearchArea || !formFacultyId) {
      triggerToast("Please complete all required fields (*).");
      return;
    }

    const payload = {
      facultyProfileId: formFacultyId,
      title: formTitle,
      authors: formAuthors,
      journal: formJournal,
      conference: formConference,
      publisher: formPublisher,
      publicationDate: formPublicationDate,
      doi: formDoi,
      scopusIndexed: formScopusIndexed,
      sci: formSci,
      ugcCare: formUgcCare,
      citations: formCitations,
      impactFactor: formImpactFactor,
      researchArea: formResearchArea,
      status: formStatus,
      // Advanced fields added in Phase 7
      isbnIssn: formIsbnIssn,
      publicationYear: formPublicationYear ? Number(formPublicationYear) : undefined,
      ieee: formIeee,
      springer: formSpringer,
      elsevier: formElsevier,
      coAuthors: formCoAuthors,
      departmentId: facultyList.find(f => f.id === formFacultyId)?.departmentId || ""
    };

    try {
      const url = editingPaper ? `/api/research/${editingPaper.id}` : "/api/research/create";
      const method = editingPaper ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        triggerToast(editingPaper ? "Research publication updated." : "New research paper logged successfully.");
        setShowModal(false);
        fetchData();
        if (onRefresh) onRefresh();
      } else {
        const errData = await res.json();
        triggerToast(errData.error || "Operation failed.");
      }
    } catch (err) {
      triggerToast("Failed to sync research papers.");
    }
  };

  // Handle Delete
  const handleDeletePaper = async (paperId: string) => {
    if (!confirm("Are you absolutely sure you want to remove this publication record?")) return;

    try {
      const res = await fetch(`/api/research/${paperId}`, { method: "DELETE" });
      if (res.ok) {
        triggerToast("Publication deleted successfully.");
        fetchData();
        if (onRefresh) onRefresh();
      } else {
        triggerToast("Failed to delete paper.");
      }
    } catch (err) {
      triggerToast("Delete operation failed.");
    }
  };

  // Look up faculty name from profile ID
  const getFacultyName = (id: string) => {
    return facultyList.find(f => f.id === id)?.name || "Unknown Author";
  };

  // Get unique research areas for filters
  const researchAreas = Array.from(new Set(papers.map(p => p.researchArea).filter(Boolean)));

  // Filter papers
  const filteredPapers = papers.filter(paper => {
    // Search filter
    const matchesSearch =
      paper.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (paper.authors && paper.authors.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (paper.journal && paper.journal.toLowerCase().includes(searchQuery.toLowerCase()));

    // Research area filter
    const matchesArea = selectedResearchArea === "ALL" || paper.researchArea === selectedResearchArea;

    // Status filter
    const matchesStatus = selectedStatus === "ALL" || paper.status === selectedStatus;

    // Index filter (Scopus, SCI, UGC Care, IEEE, Springer, Elsevier)
    let matchesIndex = true;
    if (selectedIndexFilter === "SCOPUS") matchesIndex = !!paper.scopusIndexed;
    else if (selectedIndexFilter === "SCI") matchesIndex = !!paper.sci;
    else if (selectedIndexFilter === "UGC") matchesIndex = !!paper.ugcCare;
    else if (selectedIndexFilter === "IEEE") matchesIndex = !!paper.ieee;
    else if (selectedIndexFilter === "SPRINGER") matchesIndex = !!paper.springer;
    else if (selectedIndexFilter === "ELSEVIER") matchesIndex = !!paper.elsevier;

    // Faculty filter
    const matchesFaculty = selectedFacultyFilter === "ALL" || paper.facultyProfileId === selectedFacultyFilter;

    return matchesSearch && matchesArea && matchesStatus && matchesIndex && matchesFaculty;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredPapers.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedPapers = filteredPapers.slice(startIndex, startIndex + itemsPerPage);

  // Set page safely
  const changePage = (p: number) => {
    if (p >= 1 && p <= totalPages) {
      setCurrentPage(p);
    }
  };

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedResearchArea, selectedStatus, selectedIndexFilter, selectedFacultyFilter]);

  // Check if current user is the owner of the paper to allow edit/delete
  const isOwner = (paper: ResearchPaper) => {
    if (user.role === "ADMIN" || user.role === "PRINCIPAL") return true;
    if (user.role === "HOD") {
      // Allow HODs to edit department faculty's papers
      const hodFaculty = facultyList.find(f => f.id === user.id || f.employeeId === user.employeeId);
      const paperFaculty = facultyList.find(f => f.id === paper.facultyProfileId);
      return hodFaculty && paperFaculty && hodFaculty.departmentId === paperFaculty.departmentId;
    }
    // Faculty profile ID matching
    const matchedFac = facultyList.find(f => f.employeeId === user.employeeId || f.id === user.id);
    return matchedFac && paper.facultyProfileId === matchedFac.id;
  };

  // Dynamic stats
  const totalPublicationsCount = filteredPapers.length;
  const totalCitationsCount = filteredPapers.reduce((sum, p) => sum + (p.citations || 0), 0);
  const avgImpactFactor = totalPublicationsCount > 0 
    ? Math.round((filteredPapers.reduce((sum, p) => sum + (p.impactFactor || 0), 0) / totalPublicationsCount) * 100) / 100
    : 0;
  const scopusCount = filteredPapers.filter(p => p.scopusIndexed).length;
  const sciCount = filteredPapers.filter(p => p.sci).length;
  const ugcCount = filteredPapers.filter(p => p.ugcCare).length;
  const ieeeCount = filteredPapers.filter(p => p.ieee).length;
  const springerCount = filteredPapers.filter(p => p.springer).length;
  const elsevierCount = filteredPapers.filter(p => p.elsevier).length;

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      
      {/* Header and Add Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/40 p-6 rounded-2xl border border-white/5 backdrop-blur-xl">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-white flex items-center space-x-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <span>Research Paper Publications Registry</span>
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
            Submit, catalog, index, and audit professional journals, publications, and citations. Track Scopus, SCI, UGC Care, IEEE, Springer, and Elsevier certifications.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center space-x-2 px-5 py-3 rounded-xl text-xs font-bold uppercase bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-lg shadow-indigo-600/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Catalog Paper</span>
        </button>
      </div>

      {/* Publications Statistics Board */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Papers</span>
            <FileText className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-xl font-mono font-bold text-white">{totalPublicationsCount}</p>
          <p className="text-[9px] text-slate-500 font-mono">In current search filter</p>
        </div>

        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Citations</span>
            <BookOpen className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl font-mono font-bold text-emerald-400">{totalCitationsCount}</p>
          <p className="text-[9px] text-slate-500 font-mono">Sum of citation index</p>
        </div>

        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Avg Impact Factor</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl font-mono font-bold text-amber-400">{avgImpactFactor}</p>
          <p className="text-[9px] text-slate-500 font-mono">Mean peer rating score</p>
        </div>

        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-1.5 backdrop-blur-md">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Indexing Registry</span>
            <CheckCircle className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex flex-wrap gap-x-2 text-[9px] font-mono text-slate-400">
            <span>SPO:{scopusCount}</span>
            <span>SCI:{sciCount}</span>
            <span>UGC:{ugcCount}</span>
            <span>IEE:{ieeeCount}</span>
            <span>SPR:{springerCount}</span>
            <span>ELS:{elsevierCount}</span>
          </div>
          <p className="text-[9px] text-slate-500 font-mono">Count by global indices</p>
        </div>
      </div>

      {/* Filter and Search Bar Panel */}
      <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          
          {/* Search input */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, author, journal..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#020617]/50 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>

          {/* Research Area Filter */}
          <div className="flex items-center space-x-2 bg-[#020617]/50 border border-white/10 rounded-xl px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <select
              value={selectedResearchArea}
              onChange={(e) => setSelectedResearchArea(e.target.value)}
              className="bg-transparent text-xs text-slate-200 border-none outline-none w-full"
            >
              <option value="ALL" className="bg-slate-950">All Research Areas</option>
              {researchAreas.map(area => (
                <option key={area} value={area} className="bg-slate-950">{area}</option>
              ))}
            </select>
          </div>

          {/* Indexing Filter */}
          <div className="flex items-center space-x-2 bg-[#020617]/50 border border-white/10 rounded-xl px-3 py-1.5">
            <Award className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <select
              value={selectedIndexFilter}
              onChange={(e) => setSelectedIndexFilter(e.target.value)}
              className="bg-transparent text-xs text-slate-200 border-none outline-none w-full"
            >
              <option value="ALL" className="bg-slate-950">All Indices (Any)</option>
              <option value="SCOPUS" className="bg-slate-950">Scopus Indexed</option>
              <option value="SCI" className="bg-slate-950">SCI Listed</option>
              <option value="UGC" className="bg-slate-950">UGC Care Listed</option>
              <option value="IEEE" className="bg-slate-950">IEEE Indexed</option>
              <option value="SPRINGER" className="bg-slate-950">Springer Indexed</option>
              <option value="ELSEVIER" className="bg-slate-950">Elsevier Indexed</option>
            </select>
          </div>

          {/* Faculty list filter */}
          <div className="flex items-center space-x-2 bg-[#020617]/50 border border-white/10 rounded-xl px-3 py-1.5">
            <User className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <select
              value={selectedFacultyFilter}
              onChange={(e) => setSelectedFacultyFilter(e.target.value)}
              className="bg-transparent text-xs text-slate-200 border-none outline-none w-full"
            >
              <option value="ALL" className="bg-slate-950">All Faculty Researchers</option>
              {facultyList.map(f => (
                <option key={f.id} value={f.id} className="bg-slate-950">{f.name}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* Publications Listing Grid */}
      {loading ? (
        <div className="min-h-[300px] flex flex-col items-center justify-center space-y-3 bg-white/5 border border-white/10 rounded-2xl">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-indigo-400 uppercase tracking-widest font-mono">Retrieving publication index...</p>
        </div>
      ) : filteredPapers.length === 0 ? (
        <div className="min-h-[250px] flex flex-col items-center justify-center text-center p-6 bg-white/5 border border-white/10 rounded-2xl">
          <BookOpen className="w-10 h-10 text-indigo-400 mb-3 opacity-60" />
          <h3 className="text-sm font-bold text-white">No papers found</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
            There are no indexed research publications that match the selected search criteria or faculty filters.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {paginatedPapers.map((paper) => {
              const paperFaculty = facultyList.find(f => f.id === paper.facultyProfileId);
              return (
                <div
                  key={paper.id}
                  className="bg-gradient-to-br from-indigo-950/15 to-slate-950/40 border border-white/10 p-6 rounded-2xl flex flex-col justify-between space-y-4 hover:border-indigo-500/30 transition-all shadow-lg group relative"
                >
                  {/* Paper details */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 rounded-full">
                          {paper.researchArea}
                        </span>
                        {paper.publicationYear && (
                          <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                            Year: {paper.publicationYear}
                          </span>
                        )}
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                        paper.status === ResearchStatus.PUBLISHED ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                        paper.status === ResearchStatus.UNDER_REVIEW ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                        "bg-slate-500/10 text-slate-400 border-slate-500/20"
                      }`}>
                        {paper.status}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors leading-snug line-clamp-2" title={paper.title}>
                      {paper.title}
                    </h3>

                    <p className="text-xs text-slate-300 italic">
                      By: {paper.authors} {paper.coAuthors ? `(with ${paper.coAuthors})` : ""}
                    </p>

                    <div className="text-[11px] text-slate-400 space-y-1 bg-black/20 p-2.5 rounded-xl border border-white/5">
                      {paper.journal && (
                        <p className="truncate">
                          <strong className="text-slate-300 font-medium">Journal:</strong> {paper.journal}
                        </p>
                      )}
                      {paper.conference && (
                        <p className="truncate">
                          <strong className="text-slate-300 font-medium">Conference:</strong> {paper.conference}
                        </p>
                      )}
                      {paper.publisher && (
                        <p className="truncate">
                          <strong className="text-slate-300 font-medium">Publisher:</strong> {paper.publisher}
                        </p>
                      )}
                      {paper.isbnIssn && (
                        <p className="truncate text-[10px] text-indigo-300/85">
                          <strong className="text-slate-300 font-medium font-sans">ISBN/ISSN:</strong> {paper.isbnIssn}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Indexing Badges & Citations */}
                  <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap gap-1">
                      {paper.scopusIndexed && (
                        <span className="bg-[#0f172a] text-sky-400 border border-sky-500/25 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded">Scopus</span>
                      )}
                      {paper.sci && (
                        <span className="bg-[#0f172a] text-rose-400 border border-rose-500/25 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded">SCI</span>
                      )}
                      {paper.ugcCare && (
                        <span className="bg-[#0f172a] text-amber-400 border border-amber-500/25 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded">UGC Care</span>
                      )}
                      {paper.ieee && (
                        <span className="bg-[#0f172a] text-indigo-400 border border-indigo-500/25 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded">IEEE</span>
                      )}
                      {paper.springer && (
                        <span className="bg-[#0f172a] text-emerald-400 border border-emerald-500/25 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded">Springer</span>
                      )}
                      {paper.elsevier && (
                        <span className="bg-[#0f172a] text-fuchsia-400 border border-fuchsia-500/25 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded">Elsevier</span>
                      )}
                    </div>

                    <div className="flex items-center space-x-3 text-[11px] font-mono">
                      <span className="text-slate-400">
                        Citations: <strong className="text-white">{paper.citations || 0}</strong>
                      </span>
                      {paper.impactFactor ? (
                        <span className="text-slate-400">
                          IF: <strong className="text-emerald-400">{paper.impactFactor}</strong>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Footer and ownership action row */}
                  <div className="pt-2 border-t border-white/5 flex justify-between items-center text-[10px] text-slate-400">
                    <span className="truncate max-w-[150px]" title={`${getFacultyName(paper.facultyProfileId)} - ${paperFaculty?.departmentName || ""}`}>
                      Owner: {getFacultyName(paper.facultyProfileId)} {paperFaculty ? `(${paperFaculty.departmentName})` : ""}
                    </span>
                    
                    <div className="flex items-center space-x-2">
                      {paper.doi && (
                        <a
                          href={`https://doi.org/${paper.doi}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 hover:bg-white/10 rounded text-slate-400 hover:text-indigo-400 transition-colors"
                          title="Open DOI Link"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {isOwner(paper) && (
                        <>
                          <button
                            onClick={() => openEditModal(paper)}
                            className="p-1.5 hover:bg-indigo-500/20 hover:text-indigo-400 rounded transition-colors cursor-pointer"
                            title="Edit Publication"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeletePaper(paper.id)}
                            className="p-1.5 hover:bg-rose-500/20 hover:text-rose-400 rounded transition-colors cursor-pointer"
                            title="Remove Paper"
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

          {/* Pagination controls */}
          <div className="flex items-center justify-between border-t border-white/5 pt-4">
            <span className="text-xs text-slate-400">
              Showing <strong className="text-slate-200">{startIndex + 1}</strong> to <strong className="text-slate-200">{Math.min(startIndex + itemsPerPage, filteredPapers.length)}</strong> of <strong className="text-slate-200">{filteredPapers.length}</strong> papers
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

      {/* Catalog Paper Modal Form */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/15 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl">
            
            {/* Modal Title Banner */}
            <div className="bg-slate-950 p-6 border-b border-white/10 flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">
                  {editingPaper ? "Edit Research paper record" : "Index New Research Publication"}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Please provide realistic verified publication coordinates.</p>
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
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Target Researcher Profile *</label>
                  <select
                    value={formFacultyId}
                    onChange={(e) => setFormFacultyId(e.target.value)}
                    disabled={user.role === "FACULTY"}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-60"
                  >
                    {facultyList.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.departmentName})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Research Area */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Research Area / Core Field *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Computability, Quantum Physics, Deep Learning"
                    value={formResearchArea}
                    onChange={(e) => setFormResearchArea(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Title */}
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Paper Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full original title of the publication"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Authors */}
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Authors (Comma separated list) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A. M. Turing, J. von Neumann"
                    value={formAuthors}
                    onChange={(e) => setFormAuthors(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Journal */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Journal Name (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Communications of the ACM"
                    value={formJournal}
                    onChange={(e) => setFormJournal(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Conference */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Conference (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. NeurIPS 2026, IEEE SECON"
                    value={formConference}
                    onChange={(e) => setFormConference(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Publisher */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Publisher (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. IEEE, Springer, Elsevier"
                    value={formPublisher}
                    onChange={(e) => setFormPublisher(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Publication Date */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Publication Date *</label>
                  <input
                    type="date"
                    required
                    value={formPublicationDate}
                    onChange={(e) => setFormPublicationDate(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* DOI */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Digital Object Identifier (DOI)</label>
                  <input
                    type="text"
                    placeholder="e.g. 10.1145/1009283"
                    value={formDoi}
                    onChange={(e) => setFormDoi(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* ISBN/ISSN */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">ISBN/ISSN Metadata</label>
                  <input
                    type="text"
                    placeholder="e.g. ISSN 0001-0782"
                    value={formIsbnIssn}
                    onChange={(e) => setFormIsbnIssn(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Publication Year */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Publication Year</label>
                  <input
                    type="number"
                    min="1900"
                    max="2100"
                    placeholder="e.g. 2026"
                    value={formPublicationYear}
                    onChange={(e) => setFormPublicationYear(e.target.value ? parseInt(e.target.value) : "")}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Co-Authors */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">External Co-Authors (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Grace Hopper"
                    value={formCoAuthors}
                    onChange={(e) => setFormCoAuthors(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Submission / Publication Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value={ResearchStatus.SUBMITTED}>SUBMITTED</option>
                    <option value={ResearchStatus.UNDER_REVIEW}>UNDER REVIEW</option>
                    <option value={ResearchStatus.PUBLISHED}>PUBLISHED</option>
                    <option value={ResearchStatus.REJECTED}>REJECTED</option>
                  </select>
                </div>

                {/* Citations */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Citation Count</label>
                  <input
                    type="number"
                    min="0"
                    value={formCitations}
                    onChange={(e) => setFormCitations(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {/* Impact Factor */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase block">Impact Factor (IF)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formImpactFactor}
                    onChange={(e) => setFormImpactFactor(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-white/10 text-xs py-2.5 px-3 rounded-xl text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

              </div>

              {/* Indexing checkboxes */}
              <div className="p-4 bg-slate-950 rounded-2xl border border-white/5 space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Index & Certification Accreditations</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  
                  <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formScopusIndexed}
                      onChange={(e) => setFormScopusIndexed(e.target.checked)}
                      className="rounded border-white/10 bg-slate-950 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-4 h-4"
                    />
                    <span>Scopus Indexed</span>
                  </label>

                  <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formSci}
                      onChange={(e) => setFormSci(e.target.checked)}
                      className="rounded border-white/10 bg-slate-950 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-4 h-4"
                    />
                    <span>SCI Listed</span>
                  </label>

                  <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formUgcCare}
                      onChange={(e) => setFormUgcCare(e.target.checked)}
                      className="rounded border-white/10 bg-slate-950 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-4 h-4"
                    />
                    <span>UGC Care Approved</span>
                  </label>

                  <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formIeee}
                      onChange={(e) => setFormIeee(e.target.checked)}
                      className="rounded border-white/10 bg-slate-950 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-4 h-4"
                    />
                    <span>IEEE Indexed</span>
                  </label>

                  <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formSpringer}
                      onChange={(e) => setFormSpringer(e.target.checked)}
                      className="rounded border-white/10 bg-slate-950 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-4 h-4"
                    />
                    <span>Springer Indexed</span>
                  </label>

                  <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formElsevier}
                      onChange={(e) => setFormElsevier(e.target.checked)}
                      className="rounded border-white/10 bg-slate-950 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-4 h-4"
                    />
                    <span>Elsevier Indexed</span>
                  </label>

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
                  className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-lg shadow-indigo-600/10 cursor-pointer"
                >
                  {editingPaper ? "Save Changes" : "Submit & Catalog"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
