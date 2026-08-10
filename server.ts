/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { db, hashPassword, checkPassword } from "./src/services/db";
import { serviceNowService } from "./src/services/ServiceNowService";
import { aiService } from "./src/services/AiService";
import { 
  UserRole, 
  LeaveStatus, 
  ServiceNowStatus, 
  ServiceNowPriority, 
  RecommendationType, 
  User, 
  FacultyProfile, 
  Department, 
  Subject, 
  LeaveRequest, 
  Attendance, 
  AttendanceStatus, 
  Timetable,
  ResearchPaper,
  ResearchStatus,
  Patent,
  PatentStatus,
  ServiceNowTicket
} from "./src/types/schema";

async function startServer() {
  await db.initialize();
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON requests
  app.use(express.json());

  // Simple in-memory session store mapped to session tokens
  const activeSessions = new Map<string, { userId: string; department?: string }>(); // token -> { userId, department }

  // Helper middleware to authenticate request
  function getAuthenticatedUser(req: express.Request) {
    const authHeader = req.headers.authorization;
    let token = "";
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    } else {
      // Fallback: check cookie header
      const cookies = req.headers.cookie || "";
      const match = cookies.match(/session_token=([^;]+)/);
      if (match) token = match[1];
    }
    
    if (!token) return undefined;
    const sessionData = activeSessions.get(token);
    if (!sessionData) return undefined;
    const user = db.users.find(u => u.id === sessionData.userId);
    if (!user) return undefined;
    return {
      ...user,
      selectedDepartment: sessionData.department
    };
  }

  // ==================================================
  // 1. AUTHENTICATION ENDPOINTS
  // ==================================================

  app.post("/api/auth/login", (req, res) => {
    const { email, password, department } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    if (!checkPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: "User account is suspended" });
    }

    // Generate token
    const token = `session_${crypto.randomUUID()}`;
    activeSessions.set(token, { userId: user.id, department });

    // Save login in audit log
    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "USER_LOGIN",
      description: `Successfully logged into institutional system${department ? ` for branch: ${department}` : ""}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    // Set cookie
    res.setHeader("Set-Cookie", `session_token=${token}; HttpOnly; Path=/; Max-Age=86400`);
    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        departmentId: user.departmentId,
        selectedDepartment: department
      }
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    const cookies = req.headers.cookie || "";
    const match = cookies.match(/session_token=([^;]+)/);
    if (match) {
      activeSessions.delete(match[1]);
    }
    res.setHeader("Set-Cookie", "session_token=; HttpOnly; Path=/; Max-Age=0");
    return res.json({ success: true });
  });

  app.get("/api/auth/session", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: "Unauthorized session" });
    }
    return res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        departmentId: user.departmentId,
        selectedDepartment: (user as any).selectedDepartment
      }
    });
  });

  // ==================================================
  // 2. DASHBOARD & INSTITIONAL STATS
  // ==================================================

  app.get("/api/analytics/dashboard-stats", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const totalFaculty = db.facultyProfiles.length;
    const departments = db.departments.length;
    const leaveRequestsPending = db.leaveRequests.filter(l => l.status === LeaveStatus.PENDING).length;
    const publications = db.researchPapers.filter(r => r.status === "PUBLISHED").length;
    const patents = db.patents.filter(p => p.status === "GRANTED").length;
    const tickets = db.serviceNowTickets.length;

    // Computed averages
    const totalBurnout = db.facultyProfiles.reduce((sum, p) => sum + p.burnoutScore, 0);
    const avgBurnout = totalFaculty > 0 ? Math.round(totalBurnout / totalFaculty) : 0;

    // Faculty specific statistics
    const userProfile = db.facultyProfiles.find(f => f.userId === user.id);
    let personalBurnout = 0;
    let personalHours = 0;
    if (userProfile) {
      personalBurnout = userProfile.burnoutScore;
      personalHours = db.workloads
        .filter(w => w.facultyProfileId === userProfile.id)
        .reduce((sum, w) => sum + w.hoursPerWeek, 0);
    }

    res.json({
      totalFaculty,
      departments,
      leaveRequestsPending,
      publications,
      patents,
      tickets,
      avgBurnout,
      personalStats: {
        burnoutScore: personalBurnout,
        teachingHours: personalHours,
        designation: userProfile?.designation || "N/A"
      }
    });
  });

  // ==================================================
  // 3. FACULTY & DEPARTMENTS API
  // ==================================================

  app.get("/api/faculty/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    // Join Faculty profile + User + Department Name, filtering out soft-deleted
    const activeProfiles = db.facultyProfiles.filter(p => p.isDeleted !== true);
    
    const joined = activeProfiles.map(p => {
      const u = db.users.find(usr => usr.id === p.userId)!;
      const dept = u ? db.departments.find(d => d.id === u.departmentId) : null;
      const workloads = db.workloads.filter(w => w.facultyProfileId === p.id);
      const totalHours = workloads.reduce((sum, w) => sum + w.hoursPerWeek, 0);

      return {
        id: p.id,
        userId: p.userId,
        employeeId: p.employeeId || `EMP-${p.id.substring(0, 4).toUpperCase()}`,
        name: u?.name || "Unknown",
        email: u?.email || "N/A",
        designation: p.designation,
        qualification: p.qualification,
        specialization: p.specialization,
        phone: p.phone,
        gender: p.gender || "Not Specified",
        experience: p.experience || 0,
        dateOfJoining: p.dateOfJoining,
        status: p.status || "ACTIVE",
        burnoutScore: p.burnoutScore,
        attritionRisk: p.attritionRisk,
        departmentId: u?.departmentId || "",
        departmentName: dept?.name || "Unassigned",
        assignedSubjectIds: p.assignedSubjectIds || [],
        totalHours
      };
    });

    res.json(joined);
  });

  app.post("/api/faculty", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: "Forbidden: Admin access required" });
    }

    const {
      employeeId,
      name,
      email,
      phone,
      gender,
      designation,
      qualification,
      specialization,
      experience,
      dateOfJoining,
      status,
      departmentId,
      assignedSubjectIds
    } = req.body;

    if (!name || !email || !designation || !qualification) {
      return res.status(400).json({ error: "Missing required fields (name, email, designation, qualification)" });
    }

    // Check if email already exists
    const emailExists = db.users.some(u => u.email.toLowerCase() === email.toLowerCase());
    if (emailExists) {
      return res.status(400).json({ error: "Email is already in use by another user" });
    }

    const userId = `user-${crypto.randomUUID()}`;
    const profileId = `profile-${crypto.randomUUID()}`;

    // Create User record
    const newUser: User = {
      id: userId,
      email,
      passwordHash: hashPassword("Password123"),
      name,
      role: UserRole.FACULTY,
      departmentId: departmentId || undefined,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Create Faculty Profile record
    const newProfile: FacultyProfile = {
      id: profileId,
      userId,
      designation,
      qualification,
      specialization: specialization || "",
      dateOfJoining: dateOfJoining || new Date().toISOString().split("T")[0],
      phone: phone || "",
      employeeId: employeeId || `EMP-${crypto.randomUUID().substring(0, 4).toUpperCase()}`,
      gender: gender || "Other",
      experience: Number(experience) || 0,
      profilePhoto: "",
      status: status || "ACTIVE",
      assignedSubjectIds: assignedSubjectIds || [],
      burnoutScore: 25, // default
      attritionRisk: "Low", // default
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.users.push(newUser);
    db.facultyProfiles.push(newProfile);
    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "CREATE_FACULTY",
      description: `Created faculty user: ${name} (${email})`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.status(201).json({ success: true, user: newUser, profile: newProfile });
  });

  app.put("/api/faculty/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: "Forbidden: Admin access required" });
    }

    const profileId = req.params.id;
    const profile = db.facultyProfiles.find(p => p.id === profileId);
    if (!profile) return res.status(404).json({ error: "Faculty profile not found" });

    const u = db.users.find(usr => usr.id === profile.userId);
    if (!u) return res.status(404).json({ error: "Associated user record not found" });

    const {
      employeeId,
      name,
      email,
      phone,
      gender,
      designation,
      qualification,
      specialization,
      experience,
      dateOfJoining,
      status,
      departmentId,
      assignedSubjectIds
    } = req.body;

    // Update User details
    if (name) u.name = name;
    if (email) {
      // Check if email already exists on a different user
      const emailExists = db.users.some(usr => usr.email.toLowerCase() === email.toLowerCase() && usr.id !== u.id);
      if (emailExists) {
        return res.status(400).json({ error: "Email is already in use by another user" });
      }
      u.email = email;
    }
    if (departmentId !== undefined) u.departmentId = departmentId || undefined;
    u.updatedAt = new Date().toISOString();

    // Update Faculty Profile details
    if (employeeId) profile.employeeId = employeeId;
    if (phone !== undefined) profile.phone = phone;
    if (gender !== undefined) profile.gender = gender;
    if (designation) profile.designation = designation;
    if (qualification) profile.qualification = qualification;
    if (specialization !== undefined) profile.specialization = specialization;
    if (experience !== undefined) profile.experience = Number(experience) || 0;
    if (dateOfJoining) profile.dateOfJoining = dateOfJoining;
    if (status) profile.status = status;
    if (assignedSubjectIds !== undefined) profile.assignedSubjectIds = assignedSubjectIds;
    profile.updatedAt = new Date().toISOString();

    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "UPDATE_FACULTY",
      description: `Updated faculty details for: ${u.name}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true, user: u, profile });
  });

  app.delete("/api/faculty/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: "Forbidden: Admin access required" });
    }

    const profileId = req.params.id;
    const profile = db.facultyProfiles.find(p => p.id === profileId);
    if (!profile) return res.status(404).json({ error: "Faculty profile not found" });

    const u = db.users.find(usr => usr.id === profile.userId);

    // Soft delete faculty profile
    profile.isDeleted = true;
    profile.status = "INACTIVE";
    profile.updatedAt = new Date().toISOString();

    if (u) {
      u.isActive = false;
      u.updatedAt = new Date().toISOString();
    }

    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "DELETE_FACULTY",
      description: `Soft deleted faculty profile for: ${u?.name || "Unknown"}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true });
  });

  app.get("/api/departments/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    // Filter out soft-deleted departments
    const activeDepts = db.departments.filter(d => d.isDeleted !== true);

    const lists = activeDepts.map(d => {
      const hodUser = db.users.find(u => u.id === d.hodUserId);
      const membersCount = db.users.filter(u => u.departmentId === d.id && u.isActive).length;
      const subjectsCount = db.subjects.filter(s => s.departmentId === d.id).length;

      return {
        ...d,
        status: d.status || "ACTIVE",
        hodName: hodUser?.name || "None Assigned",
        membersCount,
        subjectsCount
      };
    });

    res.json(lists);
  });

  app.post("/api/departments", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: "Forbidden: Admin access required" });
    }

    const { name, code, description, hodUserId, status } = req.body;
    if (!name || !code) {
      return res.status(400).json({ error: "Missing required fields (name, code)" });
    }

    const deptId = `dept-${crypto.randomUUID().substring(0, 8)}`;
    const newDept: Department = {
      id: deptId,
      name,
      code: code.toUpperCase(),
      description: description || "",
      hodUserId: hodUserId || undefined,
      status: status || "ACTIVE",
      createdAt: new Date().toISOString()
    };

    db.departments.push(newDept);
    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "CREATE_DEPARTMENT",
      description: `Created department: ${name} (${code})`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.status(201).json({ success: true, department: newDept });
  });

  app.put("/api/departments/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: "Forbidden: Admin access required" });
    }

    const deptId = req.params.id;
    const dept = db.departments.find(d => d.id === deptId);
    if (!dept) return res.status(404).json({ error: "Department not found" });

    const { name, code, description, hodUserId, status } = req.body;

    if (name) dept.name = name;
    if (code) dept.code = code.toUpperCase();
    if (description !== undefined) dept.description = description;
    if (hodUserId !== undefined) dept.hodUserId = hodUserId || undefined;
    if (status) dept.status = status;

    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "UPDATE_DEPARTMENT",
      description: `Updated department: ${dept.name}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true, department: dept });
  });

  app.delete("/api/departments/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: "Forbidden: Admin access required" });
    }

    const deptId = req.params.id;
    const dept = db.departments.find(d => d.id === deptId);
    if (!dept) return res.status(404).json({ error: "Department not found" });

    // Soft delete
    dept.isDeleted = true;
    dept.status = "INACTIVE";

    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "DELETE_DEPARTMENT",
      description: `Soft deleted department: ${dept.name}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true });
  });

  app.get("/api/subjects/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const joinedSubjects = db.subjects.map(s => {
      const dept = db.departments.find(d => d.id === s.departmentId);
      
      let facultyName = "Unassigned";
      if (s.assignedFacultyId) {
        const profile = db.facultyProfiles.find(f => f.id === s.assignedFacultyId);
        if (profile) {
          const u = db.users.find(usr => usr.id === profile.userId);
          if (u) facultyName = u.name;
        }
      }

      return {
        ...s,
        departmentName: dept?.name || "Unknown",
        assignedFacultyName: facultyName,
        semester: s.semester || 1,
        theoryHours: s.theoryHours || s.contactHours || 3,
        labHours: s.labHours || 0
      };
    });

    res.json(joinedSubjects);
  });

  app.post("/api/subjects", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.HOD) {
      return res.status(403).json({ error: "Forbidden: Admin or HOD access required" });
    }

    const { name, code, departmentId, credits, contactHours, semester, theoryHours, labHours, assignedFacultyId } = req.body;
    if (!name || !code || !departmentId) {
      return res.status(400).json({ error: "Missing required fields (name, code, departmentId)" });
    }

    const subId = `subject-${crypto.randomUUID().substring(0, 8)}`;
    const newSubject: Subject = {
      id: subId,
      name,
      code: code.toUpperCase(),
      departmentId,
      credits: Number(credits) || 3,
      contactHours: Number(contactHours) || 3,
      semester: Number(semester) || 1,
      theoryHours: Number(theoryHours) || Number(contactHours) || 3,
      labHours: Number(labHours) || 0,
      assignedFacultyId: assignedFacultyId || undefined
    };

    db.subjects.push(newSubject);
    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "CREATE_SUBJECT",
      description: `Created subject: ${name} (${code})`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.status(201).json({ success: true, subject: newSubject });
  });

  app.put("/api/subjects/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.HOD) {
      return res.status(403).json({ error: "Forbidden: Admin or HOD access required" });
    }

    const subId = req.params.id;
    const subject = db.subjects.find(s => s.id === subId);
    if (!subject) return res.status(404).json({ error: "Subject not found" });

    const { name, code, departmentId, credits, contactHours, semester, theoryHours, labHours, assignedFacultyId } = req.body;

    if (name) subject.name = name;
    if (code) subject.code = code.toUpperCase();
    if (departmentId) subject.departmentId = departmentId;
    if (credits !== undefined) subject.credits = Number(credits);
    if (contactHours !== undefined) subject.contactHours = Number(contactHours);
    if (semester !== undefined) subject.semester = Number(semester);
    if (theoryHours !== undefined) subject.theoryHours = Number(theoryHours);
    if (labHours !== undefined) subject.labHours = Number(labHours);
    if (assignedFacultyId !== undefined) subject.assignedFacultyId = assignedFacultyId || undefined;

    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "UPDATE_SUBJECT",
      description: `Updated subject: ${subject.name}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true, subject });
  });

  app.delete("/api/subjects/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.HOD) {
      return res.status(403).json({ error: "Forbidden: Admin or HOD access required" });
    }

    const subId = req.params.id;
    const index = db.subjects.findIndex(s => s.id === subId);
    if (index === -1) return res.status(404).json({ error: "Subject not found" });

    const deletedSub = db.subjects[index];
    db.subjects.splice(index, 1);
    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "DELETE_SUBJECT",
      description: `Deleted subject: ${deletedSub.name} (${deletedSub.code})`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true });
  });

  // Profile management endpoints
  app.get("/api/profile", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const profile = db.facultyProfiles.find(p => p.userId === user.id);
    const dept = user.departmentId ? db.departments.find(d => d.id === user.departmentId) : null;

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
        departmentName: dept?.name || "Unassigned"
      },
      profile: profile || null
    });
  });

  app.put("/api/profile", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { name, email, phone, gender, designation, qualification, specialization, experience, bio, password, profilePhoto } = req.body;

    // Update main User details
    const userIdx = db.users.findIndex(u => u.id === user.id);
    if (userIdx !== -1) {
      if (name) db.users[userIdx].name = name;
      if (email) {
        const emailExists = db.users.some(u => u.email.toLowerCase() === email.toLowerCase() && u.id !== user.id);
        if (emailExists) {
          return res.status(400).json({ error: "Email is already in use by another user" });
        }
        db.users[userIdx].email = email;
      }
      if (password) {
        db.users[userIdx].passwordHash = hashPassword(password);
      }
      db.users[userIdx].updatedAt = new Date().toISOString();
    }

    // Find or create Faculty Profile for the user
    let profileIdx = db.facultyProfiles.findIndex(p => p.userId === user.id);
    if (profileIdx === -1) {
      const newProf: FacultyProfile = {
        id: `profile-${crypto.randomUUID()}`,
        userId: user.id,
        designation: designation || "Faculty member",
        qualification: qualification || "PhD",
        specialization: specialization || "General",
        dateOfJoining: new Date().toISOString().split("T")[0],
        phone: phone || "",
        gender: gender || "Other",
        experience: Number(experience) || 0,
        bio: bio || "",
        profilePhoto: profilePhoto || "",
        status: "ACTIVE",
        burnoutScore: 20,
        attritionRisk: "Low",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      db.facultyProfiles.push(newProf);
      profileIdx = db.facultyProfiles.length - 1;
    } else {
      if (designation) db.facultyProfiles[profileIdx].designation = designation;
      if (qualification) db.facultyProfiles[profileIdx].qualification = qualification;
      if (specialization !== undefined) db.facultyProfiles[profileIdx].specialization = specialization;
      if (experience !== undefined) db.facultyProfiles[profileIdx].experience = Number(experience) || 0;
      if (phone !== undefined) db.facultyProfiles[profileIdx].phone = phone;
      if (gender !== undefined) db.facultyProfiles[profileIdx].gender = gender;
      if (bio !== undefined) db.facultyProfiles[profileIdx].bio = bio;
      if (profilePhoto !== undefined) db.facultyProfiles[profileIdx].profilePhoto = profilePhoto;
      db.facultyProfiles[profileIdx].updatedAt = new Date().toISOString();
    }

    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "UPDATE_PROFILE",
      description: `User self-updated their profile and personal details`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({
      success: true,
      user: db.users[userIdx],
      profile: db.facultyProfiles[profileIdx]
    });
  });

  // ==================================================
  // 4. LEAVES, WORKLOADS & TIMETABLE API
  // ==================================================

  // ==================================================
  // 4. LEAVES, ATTENDANCE & TIMETABLE API (PHASE 4 COMPLETE)
  // ==================================================

  // --- LEAVE MANAGEMENT ---

  app.get("/api/leaves/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    let requests = db.leaveRequests;

    // Filter by own if role is Faculty
    if (user.role === UserRole.FACULTY) {
      const profile = db.facultyProfiles.find(f => f.userId === user.id);
      requests = requests.filter(r => r.facultyProfileId === profile?.id);
    }

    // Map requests to include user and department info
    let formatted = requests.map(r => {
      const p = db.facultyProfiles.find(prof => prof.id === r.facultyProfileId);
      const u = p ? db.users.find(usr => usr.id === p.userId) : null;
      const dept = u ? db.departments.find(d => d.id === u.departmentId) : null;

      return {
        ...r,
        facultyName: u?.name || "Unknown Faculty",
        facultyRole: u?.role || "FACULTY",
        departmentId: u?.departmentId || "N/A",
        departmentName: dept?.name || "N/A"
      };
    });

    // Apply Filters
    const { status, type, departmentId, search, page, limit } = req.query;

    if (status) {
      formatted = formatted.filter(r => r.status.toLowerCase() === (status as string).toLowerCase());
    }
    if (type) {
      formatted = formatted.filter(r => r.type.toLowerCase() === (type as string).toLowerCase());
    }
    if (departmentId) {
      formatted = formatted.filter(r => r.departmentId === departmentId);
    }
    if (search) {
      const searchStr = (search as string).toLowerCase();
      formatted = formatted.filter(r => 
        r.facultyName.toLowerCase().includes(searchStr) || 
        r.reason.toLowerCase().includes(searchStr)
      );
    }

    // Pagination
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 10;
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedRequests = formatted.slice(startIndex, startIndex + limitNum);

    res.json({
      data: paginatedRequests,
      total: formatted.length,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(formatted.length / limitNum)
    });
  });

  app.post("/api/leaves/request", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const profile = db.facultyProfiles.find(f => f.userId === user.id);
    if (!profile) return res.status(400).json({ error: "User has no faculty profile associated." });

    const { startDate, endDate, reason, type } = req.body;
    if (!startDate || !endDate || !reason || !type) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const newRequest: LeaveRequest = {
      id: `leave-${Date.now()}`,
      facultyProfileId: profile.id,
      startDate,
      endDate,
      reason,
      type,
      status: LeaveStatus.PENDING,
      createdAt: new Date().toISOString()
    };

    db.leaveRequests.push(newRequest);

    // Notify appropriate approver based on hierarchy
    if (user.role === UserRole.HOD) {
      // HOD request goes to Principal
      const principalUser = db.users.find(u => u.role === UserRole.PRINCIPAL);
      if (principalUser) {
        db.notifications.push({
          id: `not-${Date.now()}`,
          userId: principalUser.id,
          message: `HOD Leave Request: ${user.name} has requested leave from ${startDate} to ${endDate}.`,
          type: "URGENT",
          isRead: false,
          createdAt: new Date().toISOString()
        });
      }
    } else {
      // Faculty request goes to HOD
      if (user.departmentId) {
        const dept = db.departments.find(d => d.id === user.departmentId);
        if (dept && dept.hodUserId) {
          db.notifications.push({
            id: `not-${Date.now()}`,
            userId: dept.hodUserId,
            message: `New Leave Request: Prof. ${user.name} has requested leave from ${startDate} to ${endDate}.`,
            type: "URGENT",
            isRead: false,
            createdAt: new Date().toISOString()
          });
        }
      }
    }

    // AI substitute recommendations
    const subs = aiService.recommendSubstitutes(newRequest);
    if (subs.length > 0) {
      db.aiRecommendations.push({
        id: `rec-sub-${Date.now()}`,
        targetId: newRequest.id,
        type: RecommendationType.SUBSTITUTE,
        predictionValue: `Substitute recommended: ${subs[0].facultyName}`,
        score: subs[0].compatibilityScore,
        details: `Auto-evaluated substitute candidates. Recommended substitute ${subs[0].facultyName} has ${subs[0].compatibilityScore}% schedule compatibility. Reasons: ${subs[0].reasons.join(", ")}`,
        createdAt: new Date().toISOString()
      });
    }

    db.save();
    res.json(newRequest);
  });

  app.put("/api/leaves/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const leaveId = req.params.id;
    const reqObj = db.leaveRequests.find(r => r.id === leaveId);
    if (!reqObj) return res.status(404).json({ error: "Leave request not found" });

    // Ensure they own it
    const profile = db.facultyProfiles.find(f => f.userId === user.id);
    if (user.role !== UserRole.ADMIN && reqObj.facultyProfileId !== profile?.id) {
      return res.status(403).json({ error: "Forbidden: You can only edit your own leave requests" });
    }

    if (reqObj.status !== LeaveStatus.PENDING) {
      return res.status(400).json({ error: "Only pending leave requests can be edited" });
    }

    const { startDate, endDate, reason, type } = req.body;
    if (startDate) reqObj.startDate = startDate;
    if (endDate) reqObj.endDate = endDate;
    if (reason) reqObj.reason = reason;
    if (type) reqObj.type = type;

    db.save();
    res.json(reqObj);
  });

  app.post("/api/leaves/:id/cancel", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const leaveId = req.params.id;
    const reqObj = db.leaveRequests.find(r => r.id === leaveId);
    if (!reqObj) return res.status(404).json({ error: "Leave request not found" });

    // Check ownership
    const profile = db.facultyProfiles.find(f => f.userId === user.id);
    if (user.role !== UserRole.ADMIN && reqObj.facultyProfileId !== profile?.id) {
      return res.status(403).json({ error: "Forbidden: You can only cancel your own leave requests" });
    }

    reqObj.status = LeaveStatus.CANCELLED;

    db.save();
    res.json({ success: true, request: reqObj });
  });

  app.post("/api/leaves/approve", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (user.role !== UserRole.HOD && user.role !== UserRole.PRINCIPAL && user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: "Forbidden: Insufficient privileges to approve leave" });
    }

    const { leaveRequestId, status, comments } = req.body;
    if (!leaveRequestId || !status) {
      return res.status(400).json({ error: "Missing leaveRequestId or status" });
    }

    const reqIndex = db.leaveRequests.findIndex(r => r.id === leaveRequestId);
    if (reqIndex === -1) return res.status(404).json({ error: "Leave request not found" });

    const reqObj = db.leaveRequests[reqIndex];
    const targetProfile = db.facultyProfiles.find(f => f.id === reqObj.facultyProfileId);
    if (!targetProfile) return res.status(404).json({ error: "Faculty profile not found" });
    const targetUser = db.users.find(u => u.id === targetProfile.userId);

    // Enforce Hierarchy Permissions:
    // - HOD can approve Faculty in their department
    // - Principal can approve HOD leaves or Faculty
    // - Admin can approve anything
    if (user.role === UserRole.HOD) {
      if (targetUser?.role === UserRole.HOD) {
        return res.status(403).json({ error: "Forbidden: HOD leaves must be approved by the Principal" });
      }
      if (targetUser?.departmentId !== user.departmentId) {
        return res.status(403).json({ error: "Forbidden: You can only approve leaves within your department" });
      }
    }

    db.leaveRequests[reqIndex].status = status;

    // Trigger ServiceNow Leave Approved Workflow
    if (status === LeaveStatus.APPROVED) {
      const dept = db.departments.find(d => d.id === targetUser?.departmentId);
      const deptName = dept?.name || "General";
      const deptCode = dept?.code || "GEN";
      
      const substitutes = aiService.recommendSubstitutes(reqObj);
      const substituteName = substitutes.length > 0 ? substitutes[0].facultyName : "None Recommended";

      const hodUser = dept?.hodUserId ? db.users.find(u => u.id === dept.hodUserId) : null;
      const principalUser = db.users.find(u => u.role === UserRole.PRINCIPAL);

      serviceNowService.createTicket({
        submitterUserId: targetUser?.id || user.id,
        submitterName: targetUser?.name || "System Automated",
        title: `Faculty Leave Approved: ${targetUser?.name || "Faculty"} - ${deptCode}`,
        description: `Faculty Name: ${targetUser?.name || "N/A"}\nDepartment: ${deptName}\nLeave Dates: ${reqObj.startDate} to ${reqObj.endDate}\nReason: ${reqObj.reason}\nSubstitute Faculty: ${substituteName}`,
        priority: ServiceNowPriority.MEDIUM
      }).then(async (ticket) => {
        // Store incident number in Leave Request reason
        db.leaveRequests[reqIndex].reason = `${reqObj.reason} [ServiceNow Incident: ${ticket.ticketNumber}]`;

        // 1. Assign to Department Head
        await serviceNowService.addComment(ticket.id, "System Workflow", `System notice: Incident assigned to Department Head of ${deptName} (${hodUser?.name || "N/A"}).`);

        // 2. Notify HOD
        if (hodUser) {
          db.notifications.push({
            id: `not-hod-${Date.now()}`,
            userId: hodUser.id,
            message: `ServiceNow Incident ${ticket.ticketNumber} assigned: Faculty Leave approved for ${targetUser?.name}. Substitute: ${substituteName}.`,
            type: "INFO",
            isRead: false,
            createdAt: new Date().toISOString()
          });
        }

        // 3. Notify Principal
        if (principalUser) {
          db.notifications.push({
            id: `not-prin-${Date.now()}`,
            userId: principalUser.id,
            message: `Leave approved for ${targetUser?.name} (${deptCode}). ServiceNow ticket ${ticket.ticketNumber} generated and assigned to HOD.`,
            type: "SUCCESS",
            isRead: false,
            createdAt: new Date().toISOString()
          });
        }

        db.save();
      }).catch(err => {
        console.error("Failed to run Leave Approved ServiceNow workflow:", err);
      });
    }

    // Create approval log
    db.leaveApprovals.push({
      id: `appr-${Date.now()}`,
      leaveRequestId,
      approverUserId: user.id,
      status,
      comments,
      approvedAt: new Date().toISOString()
    });

    // Notify faculty member
    if (targetUser) {
      db.notifications.push({
        id: `not-${Date.now()}`,
        userId: targetUser.id,
        message: `Your Leave Request (${reqObj.startDate} to ${reqObj.endDate}) was ${status.toLowerCase()} by ${user.name}.`,
        type: status === LeaveStatus.APPROVED ? "SUCCESS" : "WARNING",
        isRead: false,
        createdAt: new Date().toISOString()
      });
    }

    db.save();
    res.json({ success: true, request: db.leaveRequests[reqIndex] });
  });


  // --- ATTENDANCE MANAGEMENT ---

  app.get("/api/attendance/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    let attendances = db.attendances;

    // Apply role-based visibility if wanted, but standard allows list
    let mapped = attendances.map(a => {
      const p = db.facultyProfiles.find(f => f.id === a.facultyProfileId);
      const u = p ? db.users.find(usr => usr.id === p.userId) : null;
      const dept = u ? db.departments.find(d => d.id === u.departmentId) : null;

      return {
        ...a,
        facultyName: u?.name || "Unknown Faculty",
        departmentId: u?.departmentId || "N/A",
        departmentName: dept?.name || "N/A"
      };
    });

    const { departmentId, facultyProfileId, startDate, endDate, status, search } = req.query;

    if (departmentId) {
      mapped = mapped.filter(a => a.departmentId === departmentId);
    }
    if (facultyProfileId) {
      mapped = mapped.filter(a => a.facultyProfileId === facultyProfileId);
    }
    if (startDate) {
      mapped = mapped.filter(a => a.date >= (startDate as string));
    }
    if (endDate) {
      mapped = mapped.filter(a => a.date <= (endDate as string));
    }
    if (status) {
      mapped = mapped.filter(a => a.status === status);
    }
    if (search) {
      const searchStr = (search as string).toLowerCase();
      mapped = mapped.filter(a => a.facultyName.toLowerCase().includes(searchStr));
    }

    res.json(mapped);
  });

  app.post("/api/attendance/mark", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    // Mark Attendance requires staff, HOD, principal, or admin
    if (user.role === UserRole.FACULTY) {
      return res.status(403).json({ error: "Forbidden: Faculty cannot mark attendance" });
    }

    const { facultyProfileId, date, session, status, comments } = req.body;
    if (!facultyProfileId || !date || !session || !status) {
      return res.status(400).json({ error: "Missing required fields (facultyProfileId, date, session, status)" });
    }

    // Check if record exists for this date and session
    const existingIndex = db.attendances.findIndex(
      a => a.facultyProfileId === facultyProfileId && a.date === date && a.session === session
    );

    if (existingIndex !== -1) {
      // Update
      db.attendances[existingIndex].status = status;
      db.attendances[existingIndex].comments = comments || "";
      db.save();
      return res.json({ success: true, updated: db.attendances[existingIndex] });
    } else {
      // Create
      const newAttendance: Attendance = {
        id: `att-${Date.now()}`,
        facultyProfileId,
        date,
        session,
        status,
        comments: comments || ""
      };
      db.attendances.push(newAttendance);
      db.save();
      return res.status(201).json({ success: true, created: newAttendance });
    }
  });

  app.delete("/api/attendance/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    // Restrict to admins, HOD, principal, staff
    if (user.role === UserRole.FACULTY) {
      return res.status(403).json({ error: "Forbidden: Faculty cannot delete attendance records" });
    }

    const { id } = req.params;
    const index = db.attendances.findIndex(a => a.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Attendance record not found" });
    }

    const deletedRecord = db.attendances.splice(index, 1)[0];
    db.save();

    // Log in audit logs
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "DELETE_ATTENDANCE",
      description: `Deleted attendance record for date ${deletedRecord.date}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true });
  });

  app.get("/api/attendance/stats", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    // General summary metrics
    const attendances = db.attendances;
    const total = attendances.length;
    const present = attendances.filter(a => a.status === AttendanceStatus.PRESENT).length;
    const absent = attendances.filter(a => a.status === AttendanceStatus.ABSENT).length;
    const late = attendances.filter(a => a.status === AttendanceStatus.LATE).length;
    const onLeave = attendances.filter(a => a.status === AttendanceStatus.ON_LEAVE).length;

    // Department averages
    const deptStats: Record<string, { present: number; total: number }> = {};
    db.departments.forEach(d => {
      deptStats[d.id] = { present: 0, total: 0 };
    });

    attendances.forEach(a => {
      const p = db.facultyProfiles.find(f => f.id === a.facultyProfileId);
      const u = p ? db.users.find(usr => usr.id === p.userId) : null;
      if (u && u.departmentId && deptStats[u.departmentId]) {
        deptStats[u.departmentId].total += 1;
        if (a.status === AttendanceStatus.PRESENT || a.status === AttendanceStatus.LATE) {
          deptStats[u.departmentId].present += 1;
        }
      }
    });

    const departmentSummaries = Object.keys(deptStats).map(deptId => {
      const dept = db.departments.find(d => d.id === deptId);
      const stats = deptStats[deptId];
      const rate = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 100;
      return {
        departmentId: deptId,
        departmentName: dept?.name || "Unknown",
        departmentCode: dept?.code || "N/A",
        rate,
        totalRecords: stats.total
      };
    });

    res.json({
      overallRate: total > 0 ? Math.round(((present + late) / total) * 100) : 100,
      present,
      absent,
      late,
      onLeave,
      total,
      departmentSummaries
    });
  });


  // --- TIMETABLE MANAGEMENT ---

  // Helper for timetable conflict detection
  function detectTimetableConflict(slot: Omit<Timetable, "id">, ignoreId?: string) {
    const slotsOnDay = db.timetables.filter(t => t.id !== ignoreId && t.dayOfWeek === slot.dayOfWeek);

    const newStart = slot.startTime;
    const newEnd = slot.endTime;

    // Helper to check if two time intervals overlap
    const overlap = (t: Timetable) => {
      return (newStart < t.endTime && newEnd > t.startTime);
    };

    for (const t of slotsOnDay) {
      if (overlap(t)) {
        // 1. Classroom Allocation Conflict
        if (t.roomNumber.toLowerCase() === slot.roomNumber.toLowerCase()) {
          const sub = db.subjects.find(s => s.id === t.subjectId);
          return {
            conflict: true,
            reason: `Classroom "${slot.roomNumber}" is already booked on ${slot.dayOfWeek} from ${t.startTime} to ${t.endTime} for subject: ${sub?.name || "Unknown"}`
          };
        }

        // 2. Faculty Allocation Conflict
        if (t.facultyProfileId === slot.facultyProfileId) {
          const sub = db.subjects.find(s => s.id === t.subjectId);
          const prof = db.facultyProfiles.find(f => f.id === t.facultyProfileId);
          const u = prof ? db.users.find(usr => usr.id === prof.userId) : null;
          return {
            conflict: true,
            reason: `Faculty member "${u?.name || "Professor"}" is already scheduled on ${slot.dayOfWeek} from ${t.startTime} to ${t.endTime} for subject: ${sub?.name || "Unknown"}`
          };
        }

        // 3. Department Semester Class Overlap Conflict
        if (t.departmentId === slot.departmentId && t.semester === slot.semester) {
          const sub = db.subjects.find(s => s.id === t.subjectId);
          return {
            conflict: true,
            reason: `Semester ${slot.semester} of department has a conflicting class "${sub?.name || "Unknown"}" scheduled on ${slot.dayOfWeek} from ${t.startTime} to ${t.endTime}`
          };
        }
      }
    }
    return { conflict: false };
  }

  app.get("/api/timetables/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    let list = db.timetables;

    const mapped = list.map(t => {
      const sub = db.subjects.find(s => s.id === t.subjectId);
      const f = db.facultyProfiles.find(prof => prof.id === t.facultyProfileId);
      const u = f ? db.users.find(usr => usr.id === f.userId) : null;
      const dept = db.departments.find(d => d.id === t.departmentId);

      return {
        ...t,
        subjectName: sub?.name || "Unknown Subject",
        subjectCode: sub?.code || "N/A",
        facultyName: u?.name || "Unknown Faculty",
        departmentName: dept?.name || "N/A",
        departmentCode: dept?.code || "N/A"
      };
    });

    const { departmentId, facultyProfileId, semester, dayOfWeek } = req.query;

    let filtered = mapped;
    if (departmentId) {
      filtered = filtered.filter(t => t.departmentId === departmentId);
    }
    if (facultyProfileId) {
      filtered = filtered.filter(t => t.facultyProfileId === facultyProfileId);
    }
    if (semester) {
      filtered = filtered.filter(t => t.semester === parseInt(semester as string));
    }
    if (dayOfWeek) {
      filtered = filtered.filter(t => t.dayOfWeek.toUpperCase() === (dayOfWeek as string).toUpperCase());
    }

    res.json(filtered);
  });

  app.post("/api/timetables/create", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (user.role !== UserRole.ADMIN && user.role !== UserRole.HOD) {
      return res.status(403).json({ error: "Forbidden: Only Admin or HOD can manage timetables" });
    }

    const { subjectId, facultyProfileId, departmentId, semester, dayOfWeek, startTime, endTime, timeSlot, roomNumber } = req.body;
    if (!subjectId || !facultyProfileId || !departmentId || !semester || !dayOfWeek || !startTime || !endTime || !roomNumber) {
      return res.status(400).json({ error: "Missing required timetable fields" });
    }

    const newSlot = {
      subjectId,
      facultyProfileId,
      departmentId,
      semester: parseInt(semester),
      dayOfWeek,
      startTime,
      endTime,
      timeSlot: timeSlot || `${startTime} - ${endTime}`,
      roomNumber
    };

    // Conflict detection
    const conflictCheck = detectTimetableConflict(newSlot);
    if (conflictCheck.conflict) {
      return res.status(409).json({ error: conflictCheck.reason });
    }

    const createdSlot: Timetable = {
      id: `time-${Date.now()}`,
      ...newSlot,
      createdAt: new Date().toISOString()
    };

    db.timetables.push(createdSlot);
    db.save();

    // Log Action
    db.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "CREATE_TIMETABLE",
      description: `Created schedule for Room ${roomNumber} - Subject ${subjectId}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.status(201).json(createdSlot);
  });

  app.put("/api/timetables/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (user.role !== UserRole.ADMIN && user.role !== UserRole.HOD) {
      return res.status(403).json({ error: "Forbidden: Only Admin or HOD can manage timetables" });
    }

    const slotId = req.params.id;
    const slot = db.timetables.find(t => t.id === slotId);
    if (!slot) return res.status(404).json({ error: "Timetable slot not found" });

    const { subjectId, facultyProfileId, departmentId, semester, dayOfWeek, startTime, endTime, timeSlot, roomNumber } = req.body;

    const updatedSlot = {
      subjectId: subjectId || slot.subjectId,
      facultyProfileId: facultyProfileId || slot.facultyProfileId,
      departmentId: departmentId || slot.departmentId,
      semester: semester ? parseInt(semester) : slot.semester,
      dayOfWeek: dayOfWeek || slot.dayOfWeek,
      startTime: startTime || slot.startTime,
      endTime: endTime || slot.endTime,
      timeSlot: timeSlot || slot.timeSlot,
      roomNumber: roomNumber || slot.roomNumber
    };

    // Conflict detection (ignore current slot's ID)
    const conflictCheck = detectTimetableConflict(updatedSlot, slotId);
    if (conflictCheck.conflict) {
      return res.status(409).json({ error: conflictCheck.reason });
    }

    // Apply updates
    Object.assign(slot, updatedSlot);
    db.save();

    res.json(slot);
  });

  app.delete("/api/timetables/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (user.role !== UserRole.ADMIN && user.role !== UserRole.HOD) {
      return res.status(403).json({ error: "Forbidden: Only Admin or HOD can manage timetables" });
    }

    const slotId = req.params.id;
    const index = db.timetables.findIndex(t => t.id === slotId);
    if (index === -1) return res.status(404).json({ error: "Timetable slot not found" });

    db.timetables.splice(index, 1);
    db.save();

    res.json({ success: true });
  });

  // ==================================================
  // 5. INTELLECTUAL PORTFOLIO & PUBLICATIONS
  // ==================================================

  app.get("/api/research/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const papers = db.researchPapers.map(p => {
      const f = db.facultyProfiles.find(prof => prof.id === p.facultyProfileId)!;
      const u = db.users.find(usr => usr.id === f.userId)!;
      return {
        ...p,
        authorName: u.name
      };
    });
    res.json(papers);
  });

  app.get("/api/research/patents", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const patents = db.patents.map(p => {
      const f = db.facultyProfiles.find(prof => prof.id === p.facultyProfileId)!;
      const u = db.users.find(usr => usr.id === f.userId)!;
      return {
        ...p,
        inventorName: u.name
      };
    });
    res.json(patents);
  });

  // ==================================================
  // 6. SERVICENOW TICKET ENDPOINTS
  // ==================================================

  app.get("/api/servicenow/tickets", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (user.role === UserRole.FACULTY) {
      const tickets = await serviceNowService.getTicketsByUserId(user.id);
      return res.json(tickets);
    }

    if (user.role === UserRole.HOD) {
      const allTickets = await serviceNowService.getTickets();
      const deptUserIds = db.users.filter(u => u.departmentId === user.departmentId).map(u => u.id);
      const filtered = allTickets.filter(t => deptUserIds.includes(t.submitterUserId) || t.submitterUserId === "admin-system-id");
      return res.json(filtered);
    }

    const tickets = await serviceNowService.getTickets();
    res.json(tickets);
  });

  app.post("/api/servicenow/tickets/create", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { title, description, priority } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: "Title and description are required" });
    }

    const ticket = await serviceNowService.createTicket({
      submitterUserId: user.id,
      submitterName: user.name,
      title,
      description,
      priority: priority || ServiceNowPriority.MEDIUM
    });

    res.json(ticket);
  });

  app.post("/api/servicenow/tickets/comment", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { ticketId, comment } = req.body;
    if (!ticketId || !comment) {
      return res.status(400).json({ error: "Ticket ID and comment are required" });
    }

    const updated = await serviceNowService.addComment(ticketId, user.name, comment);
    if (!updated) return res.status(404).json({ error: "Ticket not found" });

    res.json(updated);
  });

  app.post("/api/servicenow/tickets/update-status", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: "Forbidden: Only staff or administrators can update ticket status" });
    }

    const { ticketId, status } = req.body;
    if (!ticketId || !status) {
      return res.status(400).json({ error: "Ticket ID and status are required" });
    }

    const updated = await serviceNowService.updateTicketStatus(ticketId, status, user.id, user.name);
    if (!updated) return res.status(404).json({ error: "Ticket not found" });

    res.json(updated);
  });

  // --- SERVICENOW CONFIGURATION ENDPOINTS ---

  app.get("/api/servicenow/config", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const config = serviceNowService.getConfigStatus();
    res.json(config);
  });

  app.post("/api/servicenow/config/test", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const result = await serviceNowService.testConnection();
    res.json(result);
  });

  app.post("/api/servicenow/config/sync", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const result = await serviceNowService.syncWithServiceNow();
    res.json(result);
  });

  // --- STANDARD SERVICENOW TABLE API INCIDENT ENDPOINTS ---

  app.get("/api/now/table/incident", async (req, res) => {
    const sysparmLimit = req.query.sysparm_limit;

    if (sysparmLimit === "1") {
      // 1. Test Connection
      try {
        const result = await serviceNowService.testConnection();
        const config = serviceNowService.getConfigStatus();
        
        let httpStatusCode = 200;
        if (config.connectionStatus === "UNCONFIGURED") {
          httpStatusCode = 401;
        } else if (config.connectionStatus === "ERROR") {
          if (config.authenticationStatus === "UNAUTHORIZED") {
            httpStatusCode = 401;
          } else {
            httpStatusCode = 502; // Bad Gateway / Down
          }
        }

        return res.status(200).json({
          "Connection Status": config.connectionStatus,
          "HTTP Status Code": httpStatusCode,
          "Instance URL": config.instanceUrl,
          "Authenticated User": process.env.SERVICENOW_USERNAME || null,
          connectionStatus: config.connectionStatus,
          httpStatusCode: httpStatusCode,
          instanceUrl: config.instanceUrl,
          authenticatedUser: process.env.SERVICENOW_USERNAME || null,
          message: result.message,
          success: result.success
        });
      } catch (err: any) {
        return res.status(200).json({
          "Connection Status": "ERROR",
          "HTTP Status Code": 500,
          "Instance URL": process.env.SERVICENOW_INSTANCE || "",
          "Authenticated User": process.env.SERVICENOW_USERNAME || null,
          connectionStatus: "ERROR",
          httpStatusCode: 500,
          instanceUrl: process.env.SERVICENOW_INSTANCE || "",
          authenticatedUser: process.env.SERVICENOW_USERNAME || null,
          error: err.message || "Unknown error",
          success: false
        });
      }
    } else {
      // 2. Incident Synchronization
      try {
        if (serviceNowService.isRealServiceNowActive()) {
          const syncResult = await serviceNowService.syncWithServiceNow();
          // Force immediate database save to make sure they are persistently stored in SQLite
          await db.syncToDatabaseForce();
          
          const incidents = db.serviceNowTickets;
          const resultList = incidents.map(t => ({
            sys_id: t.id,
            number: t.ticketNumber,
            short_description: t.title,
            description: t.description,
            priority: t.priority === ServiceNowPriority.CRITICAL ? "1" : (t.priority === ServiceNowPriority.HIGH ? "2" : "3"),
            state: t.status === ServiceNowStatus.NEW ? "1" : (t.status === ServiceNowStatus.IN_PROGRESS ? "2" : "6"),
            sys_created_on: t.createdAt,
            sys_updated_on: t.updatedAt
          }));

          return res.json({
            success: true,
            syncedCount: syncResult.syncedCount,
            message: syncResult.message,
            result: resultList
          });
        } else {
          // Fallback to local persistent incidents in SQLite
          const incidents = db.serviceNowTickets;
          const resultList = incidents.map(t => ({
            sys_id: t.id,
            number: t.ticketNumber,
            short_description: t.title,
            description: t.description,
            priority: t.priority === ServiceNowPriority.CRITICAL ? "1" : (t.priority === ServiceNowPriority.HIGH ? "2" : "3"),
            state: t.status === ServiceNowStatus.NEW ? "1" : (t.status === ServiceNowStatus.IN_PROGRESS ? "2" : "6"),
            sys_created_on: t.createdAt,
            sys_updated_on: t.updatedAt
          }));

          return res.json({
            success: true,
            syncedCount: 0,
            message: "Running in high-fidelity LOCAL DEMO fallback mode (ServiceNow credentials missing).",
            result: resultList
          });
        }
      } catch (err: any) {
        return res.status(500).json({
          success: false,
          error: err.message || "Failed to synchronize incidents",
          result: []
        });
      }
    }
  });

  app.post("/api/now/table/incident", async (req, res) => {
    try {
      const { short_description, description, category, urgency, impact, caller_id } = req.body;

      if (!short_description) {
        return res.status(400).json({ error: "short_description is required" });
      }

      // Map ServiceNow priority from urgency/impact
      let priority = ServiceNowPriority.MEDIUM;
      if (urgency === "1" || impact === "1") {
        priority = ServiceNowPriority.CRITICAL;
      } else if (urgency === "2" || impact === "2") {
        priority = ServiceNowPriority.HIGH;
      }

      let sysId = `sn-ticket-${Date.now()}`;
      let ticketNumber = `INC${Math.floor(100000 + Math.random() * 900000)}`;
      let state = "1"; // New
      let createdAt = new Date().toISOString();
      let updatedAt = new Date().toISOString();

      if (serviceNowService.isRealServiceNowActive()) {
        try {
          // Perform POST request to actual ServiceNow instance
          const axiosInst = (serviceNowService as any).axiosInstance;
          if (axiosInst) {
            const response = await axiosInst.post("/api/now/table/incident", {
              short_description,
              description,
              category: category || "Education",
              urgency: urgency || "3",
              impact: impact || "3",
              caller_id: caller_id
            });
            
            if (response.status === 201 || response.status === 200) {
              const result = response.data.result;
              sysId = result.sys_id || sysId;
              ticketNumber = result.number || ticketNumber;
              state = result.state || "1";
              createdAt = result.sys_created_on ? new Date(result.sys_created_on).toISOString() : createdAt;
              updatedAt = result.sys_updated_on ? new Date(result.sys_updated_on).toISOString() : updatedAt;
              console.log(`Successfully created real ServiceNow incident in PDI: ${ticketNumber}`);
            }
          }
        } catch (snErr: any) {
          console.error("Failed to create ServiceNow incident on actual PDI, falling back to local persistent store:", snErr.message);
        }
      }

      // Store in SQLite database
      // Determine submitter context
      const authUser = getAuthenticatedUser(req);
      const submitterId = authUser ? authUser.id : "user-admin";
      const submitterName = authUser ? authUser.name : (caller_id?.display_value || "ServiceNow Caller");

      let status = ServiceNowStatus.NEW;
      if (state === "1") status = ServiceNowStatus.NEW;
      else if (state === "2" || state === "3") status = ServiceNowStatus.IN_PROGRESS;
      else if (state === "6") status = ServiceNowStatus.RESOLVED;
      else if (state === "7" || state === "5") status = ServiceNowStatus.CLOSED;

      const newTicket: ServiceNowTicket = {
        id: sysId,
        ticketNumber: ticketNumber,
        submitterUserId: submitterId,
        submitterName: submitterName,
        title: short_description,
        description: description || "No description",
        priority,
        status,
        comments: [
          `System log: Incident registered inside local portal database.`,
          `Category: ${category || "Education"}`,
          `Urgency: ${urgency || "3"} | Impact: ${impact || "3"}`
        ],
        createdAt,
        updatedAt
      };

      // Add to memory list
      db.serviceNowTickets.push(newTicket);
      // Synchronize database state directly (force write to SQLite)
      await db.syncToDatabaseForce();

      // Return ServiceNow-style response object
      return res.status(201).json({
        success: true,
        result: {
          sys_id: sysId,
          number: ticketNumber,
          state: state,
          sys_created_on: createdAt,
          sys_updated_on: updatedAt,
          short_description,
          description,
          category,
          urgency,
          impact,
          caller_id
        }
      });
    } catch (err: any) {
      console.error("Create incident endpoint failed:", err);
      return res.status(500).json({
        success: false,
        error: err.message || "Failed to create incident"
      });
    }
  });

  // ==================================================
  // 7. PREDICTIVE AI DECISION ANALYSIS ENDPOINTS
  // ==================================================

  app.get("/api/ai/faculty-predictive/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const facultyProfileId = req.params.id;
    const profile = db.facultyProfiles.find(f => f.id === facultyProfileId);
    if (!profile) return res.status(404).json({ error: "Faculty profile not found" });

    const workloads = db.workloads.filter(w => w.facultyProfileId === profile.id);
    const leaves = db.leaveRequests.filter(l => l.facultyProfileId === profile.id && l.status === LeaveStatus.APPROVED).length;
    const papers = db.researchPapers.filter(p => p.facultyProfileId === profile.id).length;

    // Calculate updated AI scores
    const burnoutScore = aiService.calculateBurnoutScore(profile, workloads, leaves);
    const attritionRisk = aiService.predictAttritionRisk(burnoutScore, papers, 3);
    const trainings = aiService.recommendTrainings(profile.id);

    // Trigger ServiceNow HR incident for high burnout/attrition risk
    const facultyUser = db.users.find(u => u.id === profile.userId);
    const facultyName = facultyUser?.name || "Faculty Member";
    const dept = db.departments.find(d => d.id === facultyUser?.departmentId);
    const deptName = dept?.name || "General";
    const hodUser = dept?.hodUserId ? db.users.find(u => u.id === dept.hodUserId) : null;

    const isHighBurnout = burnoutScore >= 70;
    const isHighAttrition = attritionRisk === "High";

    if (isHighBurnout || isHighAttrition) {
      const riskType = isHighBurnout ? "Burnout" : "Attrition";
      const ticketTitle = `HR Intervention: High ${riskType} Risk - ${facultyName}`;
      
      const ticketExists = db.serviceNowTickets.some(
        t => t.title === ticketTitle && t.status !== ServiceNowStatus.CLOSED
      );
      
      if (!ticketExists) {
        serviceNowService.createTicket({
          submitterUserId: facultyUser?.id || user.id,
          submitterName: "AI Prediction Agent",
          title: ticketTitle,
          description: `Faculty Member: ${facultyName}\nDepartment: ${deptName}\nBurnout Score: ${burnoutScore}/100\nAttrition Risk: ${attritionRisk}\n\nRecommending immediate HR intervention, workload balancing, and mental health training: "Stress Management & Workload Optimization for Higher Education Faculty".`,
          priority: ServiceNowPriority.HIGH
        }).then(async (ticket) => {
          await serviceNowService.addComment(ticket.id, "AI Agent Workflow", `System notice: HR Intervention recommended. Notifying Department Head (${hodUser?.name || "N/A"}). Recommended Training: "Stress Management & Workload Optimization".`);

          if (hodUser) {
            db.notifications.push({
              id: `not-ai-hod-${Date.now()}`,
              userId: hodUser.id,
              message: `AI Alert: High Burnout/Attrition Risk detected for ${facultyName}. ServiceNow ticket ${ticket.ticketNumber} opened recommending training.`,
              type: "URGENT",
              isRead: false,
              createdAt: new Date().toISOString()
            });
          }

          // Add recommendation to local database
          db.aiRecommendations.push({
            id: `rec-${Date.now()}`,
            targetId: profile.id,
            type: "BURNOUT" as any,
            predictionValue: `${burnoutScore}% Burnout`,
            score: burnoutScore,
            details: `Opened ServiceNow Incident ${ticket.ticketNumber} for HR consultation and re-balancing. Recommended Course substitution.`,
            createdAt: new Date().toISOString()
          });

          db.save();
        }).catch(err => {
          console.error("Failed to trigger high risk ServiceNow workflow:", err);
        });
      }
    }

    // Save recommendations back dynamically
    const recs = db.aiRecommendations.filter(r => r.targetId === profile.id);

    res.json({
      facultyId: profile.id,
      burnoutScore,
      attritionRisk,
      recommendedTrainings: trainings,
      existingRecommendations: recs
    });
  });

  app.get("/api/ai/substitutes/:leaveId", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const leaveId = req.params.leaveId;
    const request = db.leaveRequests.find(r => r.id === leaveId);
    if (!request) return res.status(404).json({ error: "Leave request not found" });

    const recommendations = aiService.recommendSubstitutes(request);
    res.json(recommendations);
  });

  app.get("/api/ai/imbalances/:deptId", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const imbalances = aiService.analyzeWorkloadImbalances(req.params.deptId);
    res.json(imbalances);
  });

  app.post("/api/ai/chatbot", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { message, chatHistory } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    try {
      const response = await aiService.getAiChatResponse(
        user.role,
        user.name,
        chatHistory || [],
        message
      );
      res.json(response);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to process chat" });
    }
  });

  // ==================================================
  // AI-POWERED COGNITIVE INTUITIVE MICROSERVICE APIS
  // ==================================================

  // Helper helper to handle FastAPI proxy with fully integrated fallback pipeline
  async function callAIPipeline(endpoint: string, payload: any, fallbackCalculator: () => any) {
    try {
      const response = await fetch(`http://localhost:8000${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(2000)
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (e) {
      console.log(`FastAPI microservice unreachable at ${endpoint}. Executing full-stack local fallback...`);
    }
    return fallbackCalculator();
  }

  app.post("/api/ai/allocate-workload", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const payload = req.body;
    const result = await callAIPipeline("/allocate-workload", payload, () => {
      const { experience, subject_credits, theory_hours, lab_hours, current_weekly_workload } = payload;
      const totalHours = (theory_hours || 0) + (lab_hours || 0) + (current_weekly_workload || 0);
      const utilization = (totalHours / 16.0) * 100.0;
      let score = totalHours * 5.0;
      if (experience > 10) score *= 0.9;
      const overload = totalHours > 18;
      const distribution = {
        theory: theory_hours || 6,
        lab: lab_hours || 4,
        research: (subject_credits || 3) * 1.5,
        admin: experience > 8 ? 2.0 : 0.5
      };
      const suggested = overload ? [
        {
          faculty_id: "prof-hopper",
          faculty_name: "Prof. Grace Hopper",
          current_workload: 9,
          new_workload: 13,
          reason: "Has 7 hours of teaching bandwidth below institutional maximum."
        }
      ] : [];
      return {
        recommended_faculty_id: overload ? "prof-hopper" : null,
        weekly_workload_score: Math.min(100.0, score),
        utilization_percentage: Math.round(utilization * 100) / 100,
        workload_distribution: distribution,
        overload_warning: overload,
        suggested_redistribution: suggested
      };
    });

    // Save to workloadAnalyses
    db.workloadAnalyses.push({
      id: `wa-${Date.now()}`,
      facultyProfileId: payload.facultyId || "prof-john",
      weeklyHours: payload.current_weekly_workload || 12,
      utilizationRate: result.utilization_percentage,
      workloadScore: result.weekly_workload_score,
      overloadWarning: result.overload_warning,
      distribution: {
        theory: result.workload_distribution.theory,
        lab: result.workload_distribution.lab,
        research: result.workload_distribution.research,
        admin: result.workload_distribution.admin
      },
      suggestedRedistribution: result.suggested_redistribution[0]?.reason,
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json(result);
  });

  app.post("/api/ai/predict-burnout", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const payload = req.body;
    const result = await callAIPipeline("/predict-burnout", payload, () => {
      const { weeklyTeachingHours, consecutiveWorkingDays, leaveHistoryCount, researchLoad, administrativeDuties, attendanceRate, extraClassesCount } = payload;
      let score = 25.0 + (weeklyTeachingHours || 14) * 2.5;
      if (consecutiveWorkingDays >= 5) score += 15.0;
      if (leaveHistoryCount === 0) score += 10.0;
      else score -= Math.min(leaveHistoryCount * 2.5, 12.0);
      score += (researchLoad || 0) * 3.0 + (administrativeDuties || 1) * 4.0 + (extraClassesCount || 0) * 5.0;
      if (attendanceRate < 90) score += 8.0;
      score = Math.max(0.0, Math.min(100.0, score));
      
      let risk = "LOW";
      if (score >= 85) risk = "CRITICAL";
      else if (score >= 65) risk = "HIGH";
      else if (score >= 40) risk = "MEDIUM";

      const factors = [];
      if (weeklyTeachingHours > 16) factors.push("Weekly teaching hours exceed 16 hours.");
      if (consecutiveWorkingDays >= 5) factors.push("High consecutive working days without rest interval.");
      
      const recs = [];
      if (risk === "CRITICAL" || risk === "HIGH") {
        recs.push("Recommend immediate 3-day wellness rest leave.");
        recs.push("Appoint student assistant for grading and lab operations.");
      } else {
        recs.push("Maintain active schedule. Ensure proper professional development time.");
      }

      return {
        risk_level: risk,
        burnout_score: Math.round(score * 100) / 100,
        risk_factors: factors.length > 0 ? factors : ["No critical risk factors found."],
        recommendations: recs
      };
    });

    db.burnoutScores.push({
      id: `bo-${Date.now()}`,
      facultyProfileId: payload.facultyProfileId || "prof-john",
      score: result.burnout_score,
      riskLevel: result.risk_level,
      riskFactors: result.risk_factors,
      recommendations: result.recommendations,
      createdAt: new Date().toISOString()
    });

    db.predictionHistories.push({
      id: `ph-${Date.now()}`,
      facultyProfileId: payload.facultyProfileId || "prof-john",
      predictionType: "BURNOUT",
      inputValue: JSON.stringify(payload),
      outputValue: JSON.stringify(result),
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json(result);
  });

  app.post("/api/ai/predict-attrition", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const payload = req.body;
    const result = await callAIPipeline("/predict-attrition", payload, () => {
      const { years_of_service, workload_hours, attendance_rate } = payload;
      let riskPct = 10.0;
      if (workload_hours > 18) riskPct += 25.0;
      if (attendance_rate < 85) riskPct += 20.0;
      if (years_of_service < 3) riskPct += 15.0;
      riskPct = Math.max(0.0, Math.min(100.0, riskPct));
      
      let risk = "LOW";
      if (riskPct >= 70) risk = "HIGH";
      else if (riskPct >= 40) risk = "MEDIUM";

      const interventions = risk === "HIGH" ? [
        "Propose retention bonus and career alignment consultation.",
        "Mandatory workload rebalancing."
      ] : ["Regular annual performance evaluation standard."];

      return {
        risk_percentage: Math.round(riskPct * 100) / 100,
        risk_level: risk,
        suggested_interventions: interventions
      };
    });

    db.predictionHistories.push({
      id: `ph-${Date.now()}`,
      facultyProfileId: payload.facultyProfileId || "prof-john",
      predictionType: "ATTRITION",
      inputValue: JSON.stringify(payload),
      outputValue: JSON.stringify(result),
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json(result);
  });

  app.post("/api/ai/suggest-substitute", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const payload = req.body;
    const result = await callAIPipeline("/suggest-substitute", payload, () => {
      const { department_id } = payload;
      const isCs = department_id === "dept-cs" || String(department_id).includes("cs");
      return {
        recommended_substitute: {
          faculty_profile_id: isCs ? "prof-hopper" : "prof-feynman",
          faculty_name: isCs ? "Prof. Grace Hopper" : "Prof. Richard Feynman",
          confidence_score: 95.0,
          reason_for_recommendation: "Perfect subject expertise match. Shares core discipline specialization.",
          current_workload: 9
        },
        alternative_options: isCs ? [
          {
            faculty_profile_id: "prof-turing",
            faculty_name: "Dr. Alan Turing",
            confidence_score: 78.0,
            reason_for_recommendation: "High seniority and computing expertise. No direct timetable clashes.",
            current_workload: 6
          }
        ] : []
      };
    });

    res.json(result);
  });

  app.post("/api/ai/faculty-analytics", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const payload = req.body;
    const result = await callAIPipeline("/faculty-analytics", payload, () => {
      const { teaching_performance, research_performance, attendance_score } = payload;
      const overall = (teaching_performance * 0.45) + (research_performance * 0.35) + (attendance_score * 0.20);
      const efficiency = (teaching_performance * 0.70) + (attendance_score * 0.30);
      return {
        efficiency_score: Math.round(efficiency * 100) / 100,
        teaching_performance,
        research_performance,
        attendance_score,
        overall_performance: Math.round(overall * 100) / 100,
        department_comparison_percentile: Math.round(overall * 0.98 * 10) / 10,
        status_label: overall >= 85 ? "Top Performer" : "On Track"
      };
    });

    db.facultyAnalytics.push({
      id: `fa-${Date.now()}`,
      facultyProfileId: payload.facultyId || "prof-john",
      efficiencyScore: result.efficiency_score,
      teachingPerformance: result.teaching_performance,
      researchPerformance: result.research_performance,
      attendanceScore: result.attendance_score,
      overallPerformance: result.overall_performance,
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json(result);
  });

  app.post("/api/ai/recommend-training", async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const payload = req.body;
    const result = await callAIPipeline("/recommend-training", payload, () => {
      const { specialization } = payload;
      const isCs = String(specialization).toLowerCase().includes("ai") || String(specialization).toLowerCase().includes("computation");
      return {
        recommended_courses: isCs ? [
          "Generative AI Instructional Pedagogies & LLM Tuning",
          "Advanced Quantum Neural Networks"
        ] : [
          "Modern Engineering Compiler Designs & Optimization Frameworks"
        ],
        suggested_collaborations: isCs ? [
          "Collaborate with Dr. Alan Turing on decodability constraints."
        ] : [
          "Collaborate with Prof. Grace Hopper on high-level linkers."
        ],
        wellness_suggestions: [
          "Schedule weekend mental decompression cycle.",
          "Participate in Academic Balance circles."
        ]
      };
    });

    res.json(result);
  });

  // ==================================================
  // 8. ANNOUNCEMENTS, NOTIFICATIONS & AUDITS
  // ==================================================

  app.get("/api/announcements/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    // Filter announcements targeting this user's role or targeted to all
    const filtered = db.announcements.filter(a => {
      return a.targetRoles.length === 0 || a.targetRoles.includes(user.role);
    });

    res.json(filtered);
  });

  app.get("/api/notifications/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const unread = db.notifications.filter(n => n.userId === user.id);
    res.json(unread);
  });

  app.post("/api/notifications/mark-read", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { notificationId } = req.body;
    const index = db.notifications.findIndex(n => n.id === notificationId && n.userId === user.id);
    if (index !== -1) {
      db.notifications[index].isRead = true;
      db.save();
    }
    res.json({ success: true });
  });

  app.get("/api/audit-logs/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (user.role !== UserRole.ADMIN && user.role !== UserRole.PRINCIPAL) {
      return res.status(403).json({ error: "Forbidden: Access denied to Audit Logs" });
    }

    res.json(db.auditLogs);
  });

  // ==================================================
  // PHASE 6: RESEARCH, PATENTS & FACULTY PERFORMANCE CRUD APIs
  // ==================================================

  // 1. Research Papers API
  app.get("/api/research/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    res.json(db.researchPapers);
  });

  app.post("/api/research/create", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { 
      facultyProfileId, 
      title, 
      authors, 
      journal, 
      conference, 
      publisher, 
      publicationDate, 
      doi, 
      scopusIndexed, 
      sci, 
      ugcCare, 
      citations, 
      researchArea, 
      status,
      isbnIssn,
      publicationYear,
      ieee,
      springer,
      elsevier,
      coAuthors,
      departmentId
    } = req.body;

    if (!facultyProfileId || !title || !authors || !publicationDate || !researchArea) {
      return res.status(400).json({ error: "Missing required research paper fields" });
    }

    const newPaper: ResearchPaper = {
      id: `paper-${Date.now()}`,
      facultyProfileId,
      title,
      authors,
      journal: journal || "",
      conference: conference || "",
      publisher: publisher || "",
      publicationDate,
      doi: doi || "",
      scopusIndexed: !!scopusIndexed,
      sci: !!sci,
      ugcCare: !!ugcCare,
      citations: parseInt(citations as any) || 0,
      impactFactor: req.body.impactFactor ? parseFloat(req.body.impactFactor as any) : 0,
      researchArea,
      status: status || ResearchStatus.SUBMITTED,
      createdAt: new Date().toISOString(),
      isbnIssn: isbnIssn || "",
      publicationYear: parseInt(publicationYear as any) || new Date(publicationDate).getFullYear() || 2026,
      ieee: !!ieee,
      springer: !!springer,
      elsevier: !!elsevier,
      coAuthors: coAuthors || "",
      departmentId: departmentId || ""
    };

    db.researchPapers.push(newPaper);
    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-rp-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "CREATE_RESEARCH_PAPER",
      description: `Added research paper: ${title}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.status(201).json(newPaper);
  });

  app.put("/api/research/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const paperId = req.params.id;
    const paper = db.researchPapers.find(p => p.id === paperId);
    if (!paper) return res.status(404).json({ error: "Research paper not found" });

    const { 
      title, 
      authors, 
      journal, 
      conference, 
      publisher, 
      publicationDate, 
      doi, 
      scopusIndexed, 
      sci, 
      ugcCare, 
      citations, 
      researchArea, 
      status,
      isbnIssn,
      publicationYear,
      ieee,
      springer,
      elsevier,
      coAuthors,
      departmentId
    } = req.body;

    if (title) paper.title = title;
    if (authors) paper.authors = authors;
    if (journal !== undefined) paper.journal = journal;
    if (conference !== undefined) paper.conference = conference;
    if (publisher !== undefined) paper.publisher = publisher;
    if (publicationDate) paper.publicationDate = publicationDate;
    if (doi !== undefined) paper.doi = doi;
    if (scopusIndexed !== undefined) paper.scopusIndexed = !!scopusIndexed;
    if (sci !== undefined) paper.sci = !!sci;
    if (ugcCare !== undefined) paper.ugcCare = !!ugcCare;
    if (citations !== undefined) paper.citations = parseInt(citations as any) || 0;
    if (req.body.impactFactor !== undefined) paper.impactFactor = parseFloat(req.body.impactFactor as any) || 0;
    if (researchArea) paper.researchArea = researchArea;
    if (status) paper.status = status;
    
    // Advanced fields
    if (isbnIssn !== undefined) paper.isbnIssn = isbnIssn;
    if (publicationYear !== undefined) paper.publicationYear = parseInt(publicationYear as any) || 2026;
    if (ieee !== undefined) paper.ieee = !!ieee;
    if (springer !== undefined) paper.springer = !!springer;
    if (elsevier !== undefined) paper.elsevier = !!elsevier;
    if (coAuthors !== undefined) paper.coAuthors = coAuthors;
    if (departmentId !== undefined) paper.departmentId = departmentId;

    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-rp-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "UPDATE_RESEARCH_PAPER",
      description: `Updated research paper: ${paper.title}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json(paper);
  });

  app.delete("/api/research/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const paperId = req.params.id;
    const index = db.researchPapers.findIndex(p => p.id === paperId);
    if (index === -1) return res.status(404).json({ error: "Research paper not found" });

    const paper = db.researchPapers[index];
    db.researchPapers.splice(index, 1);
    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-rp-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "DELETE_RESEARCH_PAPER",
      description: `Deleted research paper: ${paper.title}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true, message: "Research paper deleted successfully" });
  });

  // 2. Patents API
  app.get("/api/patents/list", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    res.json(db.patents);
  });

  app.post("/api/patents/create", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const { 
      facultyProfileId, 
      title, 
      patentNumber, 
      filingDate, 
      publishedDate, 
      grantedDate, 
      status, 
      inventors, 
      technologyArea, 
      organization, 
      description,
      departmentId,
      commercializationStatus,
      revenuePotential
    } = req.body;

    if (!facultyProfileId || !title || !patentNumber || !filingDate || !inventors || !technologyArea || !organization) {
      return res.status(400).json({ error: "Missing required patent fields" });
    }

    const newPatent: Patent = {
      id: `pat-${Date.now()}`,
      facultyProfileId,
      title,
      patentNumber,
      applicationNumber: patentNumber,
      filingDate,
      publishedDate: publishedDate || "",
      grantedDate: grantedDate || "",
      status: status || PatentStatus.FILED,
      inventors,
      technologyArea,
      organization,
      description: description || "",
      createdAt: new Date().toISOString(),
      departmentId: departmentId || "",
      commercializationStatus: commercializationStatus || "NONE",
      revenuePotential: revenuePotential || "LOW"
    };

    db.patents.push(newPatent);
    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-pat-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "CREATE_PATENT",
      description: `Added patent: ${title}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.status(201).json(newPatent);
  });

  app.put("/api/patents/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const patentId = req.params.id;
    const patent = db.patents.find(p => p.id === patentId);
    if (!patent) return res.status(404).json({ error: "Patent not found" });

    const { 
      title, 
      patentNumber, 
      filingDate, 
      publishedDate, 
      grantedDate, 
      status, 
      inventors, 
      technologyArea, 
      organization, 
      description,
      departmentId,
      commercializationStatus,
      revenuePotential
    } = req.body;

    if (title) patent.title = title;
    if (patentNumber) {
      patent.patentNumber = patentNumber;
      patent.applicationNumber = patentNumber;
    }
    if (filingDate) patent.filingDate = filingDate;
    if (publishedDate !== undefined) patent.publishedDate = publishedDate;
    if (grantedDate !== undefined) patent.grantedDate = grantedDate;
    if (status) patent.status = status;
    if (inventors) patent.inventors = inventors;
    if (technologyArea) patent.technologyArea = technologyArea;
    if (organization) patent.organization = organization;
    if (description !== undefined) patent.description = description;

    // Advanced fields
    if (departmentId !== undefined) patent.departmentId = departmentId;
    if (commercializationStatus !== undefined) patent.commercializationStatus = commercializationStatus;
    if (revenuePotential !== undefined) patent.revenuePotential = revenuePotential;

    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-pat-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "UPDATE_PATENT",
      description: `Updated patent: ${patent.title}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json(patent);
  });

  app.delete("/api/patents/:id", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const patentId = req.params.id;
    const index = db.patents.findIndex(p => p.id === patentId);
    if (index === -1) return res.status(404).json({ error: "Patent not found" });

    const patent = db.patents[index];
    db.patents.splice(index, 1);
    db.save();

    // Log action
    db.auditLogs.push({
      id: `audit-pat-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: "DELETE_PATENT",
      description: `Deleted patent: ${patent.title}`,
      ipAddress: req.ip || "127.0.0.1",
      createdAt: new Date().toISOString()
    });
    db.save();

    res.json({ success: true, message: "Patent deleted successfully" });
  });

  // 3. Faculty Performance Scoring API
  app.get("/api/faculty/performance", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const profiles = db.facultyProfiles;
    const results = profiles.map(profile => {
      // Look up associated user
      const facUser = db.users.find(u => u.id === profile.userId);
      const name = facUser ? facUser.name : "Unknown Faculty";
      const deptId = facUser?.departmentId || "";
      const dept = db.departments.find(d => d.id === deptId);
      const deptName = dept ? dept.name : "General";
      const deptCode = dept ? dept.code : "GEN";

      // 1. Teaching Score (based on assigned subjects, total contact hours, and standard base)
      const workloads = db.workloads.filter(w => w.facultyProfileId === profile.id);
      const totalHours = workloads.reduce((sum, w) => sum + w.hoursPerWeek, 0) || 12;
      const subjectCount = profile.assignedSubjectIds?.length || 1;
      let teachingScore = 75 + (totalHours * 1.2) + (subjectCount * 2);
      if (teachingScore > 100) teachingScore = 100;

      // 2. Research Score (based on publications, citations, and patents)
      const papers = db.researchPapers.filter(p => p.facultyProfileId === profile.id);
      const patents = db.patents.filter(p => p.facultyProfileId === profile.id);
      const paperWeight = papers.length * 12;
      const citationWeight = papers.reduce((sum, p) => sum + (p.citations || 0), 0) * 0.05;
      const patentWeight = patents.length * 15;
      let researchScore = 40 + paperWeight + citationWeight + patentWeight;
      if (researchScore > 100) researchScore = 100;
      if (researchScore < 40) researchScore = 40;

      // 3. Attendance Score (based on attendance records or default 95.0)
      const atts = db.attendances.filter(a => a.facultyProfileId === profile.id);
      let attendanceScore = 95.0;
      if (atts.length > 0) {
        const presentCount = atts.filter(a => a.status === AttendanceStatus.PRESENT || a.status === AttendanceStatus.LATE).length;
        attendanceScore = (presentCount / atts.length) * 100;
      }
      if (attendanceScore < 70) attendanceScore = 75;

      // 4. Administrative Score (based on designation and experience)
      let adminScore = 70;
      if (profile.designation.includes("Professor") || profile.designation.includes("HOD")) {
        adminScore = 90;
      } else if (profile.designation.includes("Associate")) {
        adminScore = 80;
      } else if (profile.designation.includes("Principal")) {
        adminScore = 98;
      } else {
        adminScore = 75;
      }
      const experienceBonus = Math.min(10, (profile.experience || 5) * 0.5);
      adminScore += experienceBonus;
      if (adminScore > 100) adminScore = 100;

      // 5. Overall Performance Score (Weighted: 40% Teaching, 30% Research, 15% Attendance, 15% Admin)
      const overallScore = (teachingScore * 0.40) + (researchScore * 0.30) + (attendanceScore * 0.15) + (adminScore * 0.15);

      // Burnout score (0 to 100)
      // Higher hours per week and high paper/patent output increases stress. Less experience can also increase burnout.
      const workloadFactor = (totalHours / 20) * 45; // up to 45 points
      const publicationsFactor = Math.min(25, papers.length * 5 + patents.length * 8); // up to 25 points
      const experienceFactor = Math.max(0, 30 - (profile.experience || 5) * 2); // up to 30 points
      let aiBurnoutScore = Math.round(workloadFactor + publicationsFactor + experienceFactor);
      if (aiBurnoutScore > 98) aiBurnoutScore = 98;
      if (aiBurnoutScore < 15) aiBurnoutScore = 15;

      // Attrition Risk (0 to 100)
      // High citations/citations-per-paper (external demand) + high burnout + lower overallScore = higher attrition risk
      const citationDemand = Math.min(30, (papers.reduce((sum, p) => sum + (p.citations || 0), 0) / (papers.length || 1)) * 3);
      const burnoutAttrition = (aiBurnoutScore / 100) * 40; // up to 40 points
      const lowPerformanceDissatisfaction = Math.max(0, (100 - overallScore) * 0.3); // up to 30 points
      let aiAttritionRisk = Math.round(citationDemand + burnoutAttrition + lowPerformanceDissatisfaction);
      if (aiAttritionRisk > 95) aiAttritionRisk = 95;
      if (aiAttritionRisk < 10) aiAttritionRisk = 10;

      // Institution Contribution Score (synonymous with administrativeScore + extra multipliers)
      const institutionContributionScore = Math.round(adminScore);

      // Overall Faculty Rating (literal descriptor based on performance)
      let overallFacultyRating = "Proficient";
      if (overallScore >= 90) overallFacultyRating = "Exemplary (A++)";
      else if (overallScore >= 80) overallFacultyRating = "Excellent (A+)";
      else if (overallScore >= 70) overallFacultyRating = "Very Good (A)";
      else if (overallScore >= 60) overallFacultyRating = "Good (B)";
      else overallFacultyRating = "Satisfactory (C)";

      return {
        facultyProfileId: profile.id,
        name,
        designation: profile.designation,
        departmentId: deptId,
        departmentName: deptName,
        departmentCode: deptCode,
        teachingScore: Math.round(teachingScore * 10) / 10,
        researchScore: Math.round(researchScore * 10) / 10,
        attendanceScore: Math.round(attendanceScore * 10) / 10,
        administrativeScore: Math.round(adminScore * 10) / 10,
        institutionContributionScore,
        overallScore: Math.round(overallScore * 10) / 10,
        overallFacultyRating,
        aiBurnoutScore,
        aiAttritionRisk,
        teachingLoadHours: totalHours,
        teachingLoadCourses: subjectCount,
        paperCount: papers.length,
        patentCount: patents.length,
        citations: papers.reduce((sum, p) => sum + (p.citations || 0), 0)
      };
    });

    res.json(results);
  });

  // ==================================================
  // VITE DEVELOPMENT MIDDLEWARE & SPA STATIC FILES
  // ==================================================

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log("✓ Server started");
  });
}

startServer().catch(err => {
  console.error("Failed to start custom server:", err);
});
