/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import { execSync } from "child_process";
import bcryptjs from "bcryptjs";
import { prisma } from "./prisma";
import {
  User,
  Department,
  FacultyProfile,
  Subject,
  Workload,
  LeaveRequest,
  LeaveApproval,
  Timetable,
  Attendance,
  ResearchPaper,
  Patent,
  Notification,
  Announcement,
  Event,
  AuditLog,
  ServiceNowTicket,
  AIRecommendation,
  UserRole,
  LeaveStatus,
  AttendanceStatus,
  ResearchStatus,
  PatentStatus,
  ServiceNowPriority,
  ServiceNowStatus,
  RecommendationType,
  BurnoutScore,
  WorkloadAnalysis,
  FacultyAnalytics,
  PredictionHistory
} from "../types/schema";

// Custom helper for hashing passwords safely (bcrypt)
export function hashPassword(password: string): string {
  return bcryptjs.hashSync(password, 10);
}

// Support comparing both bcrypt and legacy sha256 hashes
export function checkPassword(password: string, hash: string): boolean {
  try {
    if (bcryptjs.compareSync(password, hash)) {
      return true;
    }
  } catch (e) {
    // ignore
  }
  const legacyHash = crypto.createHash("sha256").update(password + "FACULTY_SECURE_SALT_2026").digest("hex");
  return legacyHash === hash;
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

export interface DatabaseSchema {
  users: User[];
  departments: Department[];
  facultyProfiles: FacultyProfile[];
  subjects: Subject[];
  workloads: Workload[];
  leaveRequests: LeaveRequest[];
  leaveApprovals: LeaveApproval[];
  timetables: Timetable[];
  attendances: Attendance[];
  researchPapers: ResearchPaper[];
  patents: Patent[];
  notifications: Notification[];
  announcements: Announcement[];
  events: Event[];
  auditLogs: AuditLog[];
  serviceNowTickets: ServiceNowTicket[];
  aiRecommendations: AIRecommendation[];
  burnoutScores: BurnoutScore[];
  workloadAnalyses: WorkloadAnalysis[];
  facultyAnalytics: FacultyAnalytics[];
  predictionHistories: PredictionHistory[];
}

class DatabaseService {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.getSeededData();
  }

  private isSyncing = false;
  private hasPendingSync = false;
  private isDirty = false;

  public async initialize(): Promise<void> {
    console.log("Initializing database from SQLite via Prisma ORM...");
    try {
      let isHealthy = false;
      try {
        await prisma.user.findMany({ take: 1 });
        isHealthy = true;
      } catch (err: any) {
        const errMsg = err.message || String(err);
        if (errMsg.includes("malformed") || errMsg.includes("disk image") || errMsg.includes("Error code 11")) {
          console.error("Database corruption detected on startup query.");
        } else {
          console.log("SQLite database empty, missing tables, or uninitialized.");
        }
      }

      if (!isHealthy) {
        await this.recoverDatabase();
      } else {
        await this.loadMemoryFromDatabase();
      }
      console.log("✓ Database initialized");
    } catch (err) {
      console.error("Failed to initialize database, using in-memory fallback:", err);
      this.data = this.getSeededData();
    }
  }

  private async recoverDatabase(): Promise<void> {
    console.log("Database corruption detected.");
    console.log("Rebuilding SQLite database...");

    const dbPath = path.resolve(process.cwd(), "prisma", "dev.db");
    const journalPath = path.resolve(process.cwd(), "prisma", "dev.db-journal");
    const shmPath = path.resolve(process.cwd(), "prisma", "dev.db-shm");
    const walPath = path.resolve(process.cwd(), "prisma", "dev.db-wal");

    try {
      await prisma.$disconnect();
    } catch (e) {}

    const paths = [dbPath, journalPath, shmPath, walPath];
    for (const p of paths) {
      try {
        if (fs.existsSync(p)) {
          fs.unlinkSync(p);
          console.log(`Deleted: ${p}`);
        }
      } catch (err) {
        console.error(`Failed to delete file ${p}:`, err);
      }
    }

    await this.setupDatabaseAndSchema();
    console.log("Database restored successfully.");
  }

  private async setupDatabaseAndSchema(): Promise<void> {
    try {
      console.log("Generating Prisma Client...");
      execSync("npx prisma generate", { stdio: "inherit" });
      console.log("✓ Prisma generated");

      console.log("Synchronizing schema to SQLite...");
      execSync("npx prisma db push --accept-data-loss", { stdio: "inherit" });
      console.log("✓ Database created");
      console.log("✓ Schema synchronized");

      console.log("Seeding initial demo data...");
      this.data = this.getSeededData();
      await this.syncToDatabaseForce();
      console.log("✓ Seed completed");
    } catch (err) {
      console.error("Critical error during database setup:", err);
      throw err;
    }
  }

  private async loadMemoryFromDatabase(): Promise<void> {
    try {
      const users = await prisma.user.findMany();
      if (users.length === 0) {
        console.log("No users found in SQLite database. Bootstrapping with seed...");
        await this.syncToDatabaseForce();
        return;
      }

      const depts = await prisma.department.findMany();
      const profiles = await prisma.facultyProfile.findMany();
      const subjects = await prisma.subject.findMany();
      const workloads = await prisma.workload.findMany();
      const leaveRequests = await prisma.leaveRequest.findMany();
      const leaveApprovals = await prisma.leaveApproval.findMany();
      const timetables = await prisma.timetable.findMany();
      const attendances = await prisma.attendance.findMany();
      const researchPapers = await prisma.researchPaper.findMany();
      const patents = await prisma.patent.findMany();
      const notifications = await prisma.notification.findMany();
      const announcements = await prisma.announcement.findMany();
      const events = await prisma.event.findMany();
      const auditLogs = await prisma.auditLog.findMany();
      const serviceNowTickets = await prisma.serviceNowTicket.findMany();
      const aiRecommendations = await prisma.aIRecommendation.findMany();
      const burnoutScores = await prisma.burnoutScore.findMany();
      const workloadAnalyses = await prisma.workloadAnalysis.findMany();
      const facultyAnalytics = await prisma.facultyAnalytics.findMany();
      const predictionHistories = await prisma.predictionHistory.findMany();

      this.data.users = users.map(u => ({
        id: u.id,
        email: u.email,
        passwordHash: u.passwordHash,
        name: u.name,
        role: u.role as any,
        departmentId: u.departmentId || undefined,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
        isDeleted: u.isDeleted
      }));

      this.data.departments = depts.map(d => ({
        id: d.id,
        name: d.name,
        code: d.code,
        description: d.description || "",
        hodUserId: d.hodUserId || undefined,
        status: d.status,
        isDeleted: d.isDeleted,
        createdAt: d.createdAt.toISOString()
      }));

      this.data.facultyProfiles = profiles.map(p => ({
        id: p.id,
        userId: p.userId,
        designation: p.designation,
        qualification: p.qualification,
        specialization: p.specialization,
        dateOfJoining: p.dateOfJoining,
        bio: p.bio || undefined,
        phone: p.phone || undefined,
        employeeId: p.employeeId || undefined,
        gender: p.gender || undefined,
        experience: p.experience || undefined,
        profilePhoto: p.profilePhoto || undefined,
        status: p.status,
        burnoutScore: p.burnoutScore,
        attritionRisk: p.attritionRisk,
        isDeleted: p.isDeleted,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString()
      }));

      this.data.subjects = subjects.map(s => ({
        id: s.id,
        name: s.name,
        code: s.code,
        departmentId: s.departmentId,
        credits: s.credits,
        contactHours: s.contactHours,
        semester: s.semester || undefined,
        theoryHours: s.theoryHours || undefined,
        labHours: s.labHours || undefined,
        assignedFacultyId: s.assignedFacultyId || undefined
      }));

      this.data.workloads = workloads.map(w => ({
        id: w.id,
        facultyProfileId: w.facultyProfileId,
        subjectId: w.subjectId,
        term: w.term,
        hoursPerWeek: w.hoursPerWeek,
        type: w.type as any,
        createdAt: w.createdAt.toISOString()
      }));

      this.data.leaveRequests = leaveRequests.map(l => ({
        id: l.id,
        facultyProfileId: l.facultyProfileId,
        startDate: l.startDate,
        endDate: l.endDate,
        reason: l.reason,
        type: l.type,
        status: l.status as any,
        createdAt: l.createdAt.toISOString()
      }));

      this.data.leaveApprovals = leaveApprovals.map(la => ({
        id: la.id,
        leaveRequestId: la.leaveRequestId,
        approverUserId: la.approverUserId,
        status: la.status as any,
        comments: la.comments || undefined,
        approvedAt: la.approvedAt.toISOString()
      }));

      this.data.timetables = timetables.map(t => ({
        id: t.id,
        subjectId: t.subjectId,
        facultyProfileId: t.facultyProfileId,
        departmentId: t.departmentId,
        semester: t.semester,
        dayOfWeek: t.dayOfWeek as any,
        startTime: t.startTime,
        endTime: t.endTime,
        timeSlot: t.timeSlot,
        roomNumber: t.roomNumber,
        createdAt: t.createdAt.toISOString()
      }));

      this.data.attendances = attendances.map(a => ({
        id: a.id,
        timetableId: a.timetableId || undefined,
        facultyProfileId: a.facultyProfileId,
        date: a.date,
        session: a.session,
        status: a.status as any,
        comments: a.comments || undefined
      }));

      this.data.researchPapers = researchPapers.map(rp => ({
        id: rp.id,
        facultyProfileId: rp.facultyProfileId,
        title: rp.title,
        authors: rp.authors,
        journal: rp.journal || undefined,
        conference: rp.conference || undefined,
        publisher: rp.publisher || undefined,
        publicationDate: rp.publicationDate,
        doi: rp.doi || undefined,
        scopusIndexed: rp.scopusIndexed,
        sci: rp.sci,
        ugcCare: rp.ugcCare,
        citations: rp.citations,
        impactFactor: rp.impactFactor || undefined,
        researchArea: rp.researchArea,
        status: rp.status as any,
        isbnIssn: rp.isbnIssn || undefined,
        publicationYear: rp.publicationYear || undefined,
        ieee: rp.ieee,
        springer: rp.springer,
        elsevier: rp.elsevier,
        coAuthors: rp.coAuthors || undefined,
        departmentId: rp.departmentId || undefined,
        createdAt: rp.createdAt.toISOString()
      }));

      this.data.patents = patents.map(p => ({
        id: p.id,
        facultyProfileId: p.facultyProfileId,
        title: p.title,
        patentNumber: p.patentNumber,
        applicationNumber: p.applicationNumber,
        filingDate: p.filingDate,
        publishedDate: p.publishedDate || undefined,
        grantedDate: p.grantedDate || undefined,
        status: p.status as any,
        inventors: p.inventors,
        technologyArea: p.technologyArea,
        organization: p.organization,
        description: p.description,
        departmentId: p.departmentId || undefined,
        commercializationStatus: p.commercializationStatus || undefined,
        revenuePotential: p.revenuePotential || undefined,
        createdAt: p.createdAt.toISOString()
      }));

      this.data.notifications = notifications.map(n => ({
        id: n.id,
        userId: n.userId,
        message: n.message,
        type: n.type as any,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString()
      }));

      this.data.announcements = announcements.map(a => ({
        id: a.id,
        title: a.title,
        content: a.content,
        createdByUserId: a.createdByUserId,
        targetRoles: a.targetRoles ? a.targetRoles.split(",").map(r => r.trim() as any).filter(Boolean) : [],
        createdAt: a.createdAt.toISOString()
      }));

      this.data.events = events.map(e => ({
        id: e.id,
        title: e.title,
        description: e.description,
        startDate: e.startDate,
        endDate: e.endDate,
        location: e.location,
        createdByUserId: e.createdByUserId
      }));

      this.data.auditLogs = auditLogs.map(al => ({
        id: al.id,
        userId: al.userId,
        userName: al.userName,
        userRole: al.userRole as any,
        action: al.action,
        description: al.description,
        ipAddress: al.ipAddress,
        createdAt: al.createdAt.toISOString()
      }));

      this.data.serviceNowTickets = serviceNowTickets.map(s => ({
        id: s.id,
        ticketNumber: s.ticketNumber,
        submitterUserId: s.submitterUserId,
        submitterName: s.submitterName,
        title: s.title,
        description: s.description,
        priority: s.priority as any,
        status: s.status as any,
        comments: s.comments ? JSON.parse(s.comments) : [],
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString()
      }));

      this.data.aiRecommendations = aiRecommendations.map(r => ({
        id: r.id,
        targetId: r.targetId,
        type: r.type as any,
        predictionValue: r.predictionValue,
        score: r.score,
        details: r.details,
        createdAt: r.createdAt.toISOString()
      }));

      this.data.burnoutScores = burnoutScores.map(bo => ({
        id: bo.id,
        facultyProfileId: bo.facultyProfileId,
        score: bo.score,
        riskLevel: bo.riskLevel as any,
        riskFactors: bo.riskFactors ? bo.riskFactors.split(",").map(f => f.trim()).filter(Boolean) : [],
        recommendations: bo.recommendations ? bo.recommendations.split(",").map(rec => rec.trim()).filter(Boolean) : [],
        createdAt: bo.createdAt.toISOString()
      }));

      this.data.workloadAnalyses = workloadAnalyses.map(wa => ({
        id: wa.id,
        facultyProfileId: wa.facultyProfileId,
        weeklyHours: wa.weeklyHours,
        utilizationRate: wa.utilizationRate,
        workloadScore: wa.workloadScore,
        overloadWarning: wa.overloadWarning,
        distribution: wa.distribution ? JSON.parse(wa.distribution) : { theory: 0, lab: 0, research: 0, admin: 0 },
        suggestedRedistribution: wa.suggestedRedistribution || undefined,
        createdAt: wa.createdAt.toISOString()
      }));

      this.data.facultyAnalytics = facultyAnalytics.map(fa => ({
        id: fa.id,
        facultyProfileId: fa.facultyProfileId,
        efficiencyScore: fa.efficiencyScore,
        teachingPerformance: fa.teachingPerformance,
        researchPerformance: fa.researchPerformance,
        attendanceScore: fa.attendanceScore,
        overallPerformance: fa.overallPerformance,
        createdAt: fa.createdAt.toISOString()
      }));

      this.data.predictionHistories = predictionHistories.map(ph => ({
        id: ph.id,
        facultyProfileId: ph.facultyProfileId,
        predictionType: ph.predictionType as any,
        inputValue: ph.inputValue,
        outputValue: ph.outputValue,
        createdAt: ph.createdAt.toISOString()
      }));

      console.log("Memory loaded successfully from SQLite database.");
    } catch (err) {
      console.error("Failed to initialize database from SQLite, using in-memory fallback:", err);
    }
  }

  public save(): void {
    this.isDirty = true;
    if (this.isSyncing) {
      this.hasPendingSync = true;
      return;
    }
    
    this.runSyncLoop();
  }

  private async runSyncLoop(): Promise<void> {
    this.isSyncing = true;
    this.hasPendingSync = false;
    try {
      await this.syncToDatabase();
    } catch (err) {
      console.error("Database sync failed:", err);
    } finally {
      this.isSyncing = false;
      if (this.hasPendingSync) {
        setTimeout(() => this.runSyncLoop(), 100);
      }
    }
  }

  public async syncToDatabase(): Promise<void> {
    if (!this.isDirty) {
      console.log("No changes detected in database memory. Skipping SQLite synchronization.");
      return;
    }
    await this.syncToDatabaseForce();
    this.isDirty = false;
  }

  public async syncToDatabaseForce(): Promise<void> {
    console.log("Syncing database memory to SQLite via Prisma ORM transaction...");
    try {
      await prisma.$transaction(async (tx) => {
        const prisma = tx;
      // 1. Users (First pass: set departmentId to null to avoid circular foreign key constraint errors)
      for (const item of this.data.users) {
        await prisma.user.upsert({
          where: { id: item.id },
          update: {
            email: item.email,
            passwordHash: item.passwordHash,
            name: item.name,
            role: item.role,
            departmentId: null, // Defer to second pass
            isActive: item.isActive,
            isDeleted: item.isDeleted || false,
          },
          create: {
            id: item.id,
            email: item.email,
            passwordHash: item.passwordHash,
            name: item.name,
            role: item.role,
            departmentId: null, // Defer to second pass
            isActive: item.isActive,
            isDeleted: item.isDeleted || false,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
            updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date()
          }
        });
      }

      // 2. Departments (First pass: set hodUserId to null to avoid circular foreign key constraint errors)
      for (const item of this.data.departments) {
        await prisma.department.upsert({
          where: { id: item.id },
          update: {
            name: item.name,
            code: item.code,
            description: item.description,
            hodUserId: null, // Defer to second pass
            status: item.status || "ACTIVE",
            isDeleted: item.isDeleted || false,
          },
          create: {
            id: item.id,
            name: item.name,
            code: item.code,
            description: item.description,
            hodUserId: null, // Defer to second pass
            status: item.status || "ACTIVE",
            isDeleted: item.isDeleted || false,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 3. FacultyProfiles
      for (const item of this.data.facultyProfiles) {
        await prisma.facultyProfile.upsert({
          where: { id: item.id },
          update: {
            userId: item.userId,
            designation: item.designation,
            qualification: item.qualification,
            specialization: item.specialization,
            dateOfJoining: item.dateOfJoining,
            bio: item.bio || null,
            phone: item.phone || null,
            employeeId: item.employeeId || null,
            gender: item.gender || null,
            experience: item.experience !== undefined ? Number(item.experience) : null,
            profilePhoto: item.profilePhoto || null,
            status: item.status || "ACTIVE",
            burnoutScore: item.burnoutScore || 0,
            attritionRisk: item.attritionRisk || "Low",
            isDeleted: item.isDeleted || false,
          },
          create: {
            id: item.id,
            userId: item.userId,
            designation: item.designation,
            qualification: item.qualification,
            specialization: item.specialization,
            dateOfJoining: item.dateOfJoining,
            bio: item.bio || null,
            phone: item.phone || null,
            employeeId: item.employeeId || null,
            gender: item.gender || null,
            experience: item.experience !== undefined ? Number(item.experience) : null,
            profilePhoto: item.profilePhoto || null,
            status: item.status || "ACTIVE",
            burnoutScore: item.burnoutScore || 0,
            attritionRisk: item.attritionRisk || "Low",
            isDeleted: item.isDeleted || false,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
            updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date()
          }
        });
      }

      // 4. Subjects
      for (const item of this.data.subjects) {
        await prisma.subject.upsert({
          where: { id: item.id },
          update: {
            name: item.name,
            code: item.code,
            departmentId: item.departmentId,
            credits: item.credits,
            contactHours: item.contactHours,
            semester: item.semester !== undefined ? Number(item.semester) : null,
            theoryHours: item.theoryHours !== undefined ? Number(item.theoryHours) : null,
            labHours: item.labHours !== undefined ? Number(item.labHours) : null,
            assignedFacultyId: item.assignedFacultyId || null,
          },
          create: {
            id: item.id,
            name: item.name,
            code: item.code,
            departmentId: item.departmentId,
            credits: item.credits,
            contactHours: item.contactHours,
            semester: item.semester !== undefined ? Number(item.semester) : null,
            theoryHours: item.theoryHours !== undefined ? Number(item.theoryHours) : null,
            labHours: item.labHours !== undefined ? Number(item.labHours) : null,
            assignedFacultyId: item.assignedFacultyId || null
          }
        });
      }

      // 5. Workloads
      for (const item of this.data.workloads) {
        await prisma.workload.upsert({
          where: { id: item.id },
          update: {
            facultyProfileId: item.facultyProfileId,
            subjectId: item.subjectId,
            term: item.term,
            hoursPerWeek: item.hoursPerWeek,
            type: item.type,
          },
          create: {
            id: item.id,
            facultyProfileId: item.facultyProfileId,
            subjectId: item.subjectId,
            term: item.term,
            hoursPerWeek: item.hoursPerWeek,
            type: item.type,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 6. Leave Requests
      for (const item of this.data.leaveRequests) {
        await prisma.leaveRequest.upsert({
          where: { id: item.id },
          update: {
            facultyProfileId: item.facultyProfileId,
            startDate: item.startDate,
            endDate: item.endDate,
            reason: item.reason,
            type: item.type,
            status: item.status,
          },
          create: {
            id: item.id,
            facultyProfileId: item.facultyProfileId,
            startDate: item.startDate,
            endDate: item.endDate,
            reason: item.reason,
            type: item.type,
            status: item.status,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 7. Leave Approvals
      for (const item of this.data.leaveApprovals) {
        await prisma.leaveApproval.upsert({
          where: { id: item.id },
          update: {
            leaveRequestId: item.leaveRequestId,
            approverUserId: item.approverUserId,
            status: item.status,
            comments: item.comments || null,
          },
          create: {
            id: item.id,
            leaveRequestId: item.leaveRequestId,
            approverUserId: item.approverUserId,
            status: item.status,
            comments: item.comments || null,
            approvedAt: item.approvedAt ? new Date(item.approvedAt) : new Date()
          }
        });
      }

      // 8. Timetable
      for (const item of this.data.timetables) {
        await prisma.timetable.upsert({
          where: { id: item.id },
          update: {
            subjectId: item.subjectId,
            facultyProfileId: item.facultyProfileId,
            departmentId: item.departmentId,
            semester: item.semester,
            dayOfWeek: item.dayOfWeek,
            startTime: item.startTime,
            endTime: item.endTime,
            timeSlot: item.timeSlot,
            roomNumber: item.roomNumber,
          },
          create: {
            id: item.id,
            subjectId: item.subjectId,
            facultyProfileId: item.facultyProfileId,
            departmentId: item.departmentId,
            semester: item.semester,
            dayOfWeek: item.dayOfWeek,
            startTime: item.startTime,
            endTime: item.endTime,
            timeSlot: item.timeSlot,
            roomNumber: item.roomNumber,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 9. Attendance
      for (const item of this.data.attendances) {
        await prisma.attendance.upsert({
          where: { id: item.id },
          update: {
            timetableId: item.timetableId || null,
            facultyProfileId: item.facultyProfileId,
            date: item.date,
            session: item.session,
            status: item.status,
            comments: item.comments || null,
          },
          create: {
            id: item.id,
            timetableId: item.timetableId || null,
            facultyProfileId: item.facultyProfileId,
            date: item.date,
            session: item.session,
            status: item.status,
            comments: item.comments || null
          }
        });
      }

      // 10. Research Papers
      for (const item of this.data.researchPapers) {
        await prisma.researchPaper.upsert({
          where: { id: item.id },
          update: {
            facultyProfileId: item.facultyProfileId,
            title: item.title,
            authors: item.authors,
            journal: item.journal || null,
            conference: item.conference || null,
            publisher: item.publisher || null,
            publicationDate: item.publicationDate,
            doi: item.doi || null,
            scopusIndexed: item.scopusIndexed,
            sci: item.sci,
            ugcCare: item.ugcCare,
            citations: item.citations,
            impactFactor: item.impactFactor !== undefined ? Number(item.impactFactor) : null,
            researchArea: item.researchArea,
            status: item.status,
            isbnIssn: item.isbnIssn || null,
            publicationYear: item.publicationYear !== undefined ? Number(item.publicationYear) : null,
            ieee: item.ieee || false,
            springer: item.springer || false,
            elsevier: item.elsevier || false,
            coAuthors: item.coAuthors || null,
            departmentId: item.departmentId || null,
          },
          create: {
            id: item.id,
            facultyProfileId: item.facultyProfileId,
            title: item.title,
            authors: item.authors,
            journal: item.journal || null,
            conference: item.conference || null,
            publisher: item.publisher || null,
            publicationDate: item.publicationDate,
            doi: item.doi || null,
            scopusIndexed: item.scopusIndexed,
            sci: item.sci,
            ugcCare: item.ugcCare,
            citations: item.citations,
            impactFactor: item.impactFactor !== undefined ? Number(item.impactFactor) : null,
            researchArea: item.researchArea,
            status: item.status,
            isbnIssn: item.isbnIssn || null,
            publicationYear: item.publicationYear !== undefined ? Number(item.publicationYear) : null,
            ieee: item.ieee || false,
            springer: item.springer || false,
            elsevier: item.elsevier || false,
            coAuthors: item.coAuthors || null,
            departmentId: item.departmentId || null,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 11. Patents
      for (const item of this.data.patents) {
        await prisma.patent.upsert({
          where: { id: item.id },
          update: {
            facultyProfileId: item.facultyProfileId,
            title: item.title,
            patentNumber: item.patentNumber,
            applicationNumber: item.applicationNumber,
            filingDate: item.filingDate,
            publishedDate: item.publishedDate || null,
            grantedDate: item.grantedDate || null,
            status: item.status,
            inventors: item.inventors,
            technologyArea: item.technologyArea,
            organization: item.organization,
            description: item.description,
            departmentId: item.departmentId || null,
            commercializationStatus: item.commercializationStatus || "NONE",
            revenuePotential: item.revenuePotential || "LOW",
          },
          create: {
            id: item.id,
            facultyProfileId: item.facultyProfileId,
            title: item.title,
            patentNumber: item.patentNumber,
            applicationNumber: item.applicationNumber,
            filingDate: item.filingDate,
            publishedDate: item.publishedDate || null,
            grantedDate: item.grantedDate || null,
            status: item.status,
            inventors: item.inventors,
            technologyArea: item.technologyArea,
            organization: item.organization,
            description: item.description,
            departmentId: item.departmentId || null,
            commercializationStatus: item.commercializationStatus || "NONE",
            revenuePotential: item.revenuePotential || "LOW",
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 12. Notifications
      for (const item of this.data.notifications) {
        await prisma.notification.upsert({
          where: { id: item.id },
          update: {
            userId: item.userId,
            message: item.message,
            type: item.type,
            isRead: item.isRead,
          },
          create: {
            id: item.id,
            userId: item.userId,
            message: item.message,
            type: item.type,
            isRead: item.isRead,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 13. Announcements
      for (const item of this.data.announcements) {
        await prisma.announcement.upsert({
          where: { id: item.id },
          update: {
            title: item.title,
            content: item.content,
            createdByUserId: item.createdByUserId,
            targetRoles: Array.isArray(item.targetRoles) ? item.targetRoles.join(",") : "",
          },
          create: {
            id: item.id,
            title: item.title,
            content: item.content,
            createdByUserId: item.createdByUserId,
            targetRoles: Array.isArray(item.targetRoles) ? item.targetRoles.join(",") : "",
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 14. Events
      for (const item of this.data.events) {
        await prisma.event.upsert({
          where: { id: item.id },
          update: {
            title: item.title,
            description: item.description,
            startDate: item.startDate,
            endDate: item.endDate,
            location: item.location,
            createdByUserId: item.createdByUserId,
          },
          create: {
            id: item.id,
            title: item.title,
            description: item.description,
            startDate: item.startDate,
            endDate: item.endDate,
            location: item.location,
            createdByUserId: item.createdByUserId
          }
        });
      }

      // 15. Audit Logs
      for (const item of this.data.auditLogs) {
        await prisma.auditLog.upsert({
          where: { id: item.id },
          update: {
            userId: item.userId,
            userName: item.userName,
            userRole: item.userRole,
            action: item.action,
            description: item.description,
            ipAddress: item.ipAddress,
          },
          create: {
            id: item.id,
            userId: item.userId,
            userName: item.userName,
            userRole: item.userRole,
            action: item.action,
            description: item.description,
            ipAddress: item.ipAddress,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 16. ServiceNow Tickets
      for (const item of this.data.serviceNowTickets) {
        await prisma.serviceNowTicket.upsert({
          where: { id: item.id },
          update: {
            submitterUserId: item.submitterUserId,
            submitterName: item.submitterName,
            title: item.title,
            description: item.description,
            priority: item.priority,
            status: item.status,
            comments: Array.isArray(item.comments) ? JSON.stringify(item.comments) : "[]",
          },
          create: {
            id: item.id,
            ticketNumber: item.ticketNumber,
            submitterUserId: item.submitterUserId,
            submitterName: item.submitterName,
            title: item.title,
            description: item.description,
            priority: item.priority,
            status: item.status,
            comments: Array.isArray(item.comments) ? JSON.stringify(item.comments) : "[]",
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
            updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date()
          }
        });
      }

      // 17. AI Recommendations
      for (const item of this.data.aiRecommendations) {
        await prisma.aIRecommendation.upsert({
          where: { id: item.id },
          update: {
            targetId: item.targetId,
            type: item.type,
            predictionValue: item.predictionValue,
            score: item.score,
            details: item.details,
          },
          create: {
            id: item.id,
            targetId: item.targetId,
            type: item.type,
            predictionValue: item.predictionValue,
            score: item.score,
            details: item.details,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 18. Burnout Scores
      for (const item of this.data.burnoutScores) {
        await prisma.burnoutScore.upsert({
          where: { id: item.id },
          update: {
            facultyProfileId: item.facultyProfileId,
            score: item.score,
            riskLevel: item.riskLevel,
            riskFactors: Array.isArray(item.riskFactors) ? item.riskFactors.join(",") : "",
            recommendations: Array.isArray(item.recommendations) ? item.recommendations.join(",") : "",
          },
          create: {
            id: item.id,
            facultyProfileId: item.facultyProfileId,
            score: item.score,
            riskLevel: item.riskLevel,
            riskFactors: Array.isArray(item.riskFactors) ? item.riskFactors.join(",") : "",
            recommendations: Array.isArray(item.recommendations) ? item.recommendations.join(",") : "",
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 19. Workload Analyses
      for (const item of this.data.workloadAnalyses) {
        await prisma.workloadAnalysis.upsert({
          where: { id: item.id },
          update: {
            facultyProfileId: item.facultyProfileId,
            weeklyHours: item.weeklyHours,
            utilizationRate: item.utilizationRate,
            workloadScore: item.workloadScore,
            overloadWarning: item.overloadWarning,
            distribution: typeof item.distribution === "object" ? JSON.stringify(item.distribution) : "{}",
            suggestedRedistribution: item.suggestedRedistribution || null,
          },
          create: {
            id: item.id,
            facultyProfileId: item.facultyProfileId,
            weeklyHours: item.weeklyHours,
            utilizationRate: item.utilizationRate,
            workloadScore: item.workloadScore,
            overloadWarning: item.overloadWarning,
            distribution: typeof item.distribution === "object" ? JSON.stringify(item.distribution) : "{}",
            suggestedRedistribution: item.suggestedRedistribution || null,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 20. Faculty Analytics
      for (const item of this.data.facultyAnalytics) {
        await prisma.facultyAnalytics.upsert({
          where: { id: item.id },
          update: {
            facultyProfileId: item.facultyProfileId,
            efficiencyScore: item.efficiencyScore,
            teachingPerformance: item.teachingPerformance,
            researchPerformance: item.researchPerformance,
            attendanceScore: item.attendanceScore,
            overallPerformance: item.overallPerformance,
          },
          create: {
            id: item.id,
            facultyProfileId: item.facultyProfileId,
            efficiencyScore: item.efficiencyScore,
            teachingPerformance: item.teachingPerformance,
            researchPerformance: item.researchPerformance,
            attendanceScore: item.attendanceScore,
            overallPerformance: item.overallPerformance,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 21. Prediction Histories
      for (const item of this.data.predictionHistories) {
        await prisma.predictionHistory.upsert({
          where: { id: item.id },
          update: {
            facultyProfileId: item.facultyProfileId,
            predictionType: item.predictionType,
            inputValue: item.inputValue,
            outputValue: item.outputValue,
          },
          create: {
            id: item.id,
            facultyProfileId: item.facultyProfileId,
            predictionType: item.predictionType,
            inputValue: item.inputValue,
            outputValue: item.outputValue,
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date()
          }
        });
      }

      // 22. Pass 2: Restore circular relations once both User and Department rows are fully populated
      console.log("Restoring circular foreign key relations...");
      for (const item of this.data.users) {
        if (item.departmentId) {
          await prisma.user.update({
            where: { id: item.id },
            data: { departmentId: item.departmentId }
          });
        }
      }

      for (const item of this.data.departments) {
        if (item.hodUserId) {
          await prisma.department.update({
            where: { id: item.id },
            data: { hodUserId: item.hodUserId }
          });
        }
      }

      });
      console.log("Memory successfully synchronized to SQLite database.");
    } catch (err) {
      console.error("Failed to sync database state to SQLite in transaction:", err);
      throw err;
    }
  }

  // Pure state getters/setters for collections
  public get users(): User[] { return this.data.users; }
  public get departments(): Department[] { return this.data.departments; }
  public get facultyProfiles(): FacultyProfile[] { return this.data.facultyProfiles; }
  public get subjects(): Subject[] { return this.data.subjects; }
  public get workloads(): Workload[] { return this.data.workloads; }
  public get leaveRequests(): LeaveRequest[] { return this.data.leaveRequests; }
  public get leaveApprovals(): LeaveApproval[] { return this.data.leaveApprovals; }
  public get timetables(): Timetable[] { return this.data.timetables; }
  public get attendances(): Attendance[] { return this.data.attendances; }
  public get researchPapers(): ResearchPaper[] { return this.data.researchPapers; }
  public get patents(): Patent[] { return this.data.patents; }
  public get notifications(): Notification[] { return this.data.notifications; }
  public get announcements(): Announcement[] { return this.data.announcements; }
  public get events(): Event[] { return this.data.events; }
  public get auditLogs(): AuditLog[] { return this.data.auditLogs; }
  public get serviceNowTickets(): ServiceNowTicket[] { return this.data.serviceNowTickets; }
  public get aiRecommendations(): AIRecommendation[] { return this.data.aiRecommendations; }
  public get burnoutScores(): BurnoutScore[] { return this.data.burnoutScores || []; }
  public get workloadAnalyses(): WorkloadAnalysis[] { return this.data.workloadAnalyses || []; }
  public get facultyAnalytics(): FacultyAnalytics[] { return this.data.facultyAnalytics || []; }
  public get predictionHistories(): PredictionHistory[] { return this.data.predictionHistories || []; }

  // High fidelity realistic initial seeding for Narayana Engineering College
  private getSeededData(): DatabaseSchema {
    const passwordHash = hashPassword("Password123");

    // 1. Seed Departments (10 departments)
    const depts: Department[] = [
      { id: "dept-cs", name: "Computer Science & Engineering", code: "CSE", description: "Focus on software engineering, cloud computing, algorithms, and AI systems.", hodUserId: "user-hod-cs", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-aiml", name: "Artificial Intelligence & Machine Learning", code: "AI & ML", description: "Focus on artificial neural networks, computer vision, natural language processing, and robotics.", hodUserId: "user-hod-aiml", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-ds", name: "Data Science", code: "DS", description: "Focus on big data technologies, predictive modeling, statistical research, and visualization.", hodUserId: "user-hod-ds", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-it", name: "Information Technology", code: "IT", description: "Focus on web technology frameworks, cyber security, mobile computing, and cloud systems.", hodUserId: "user-hod-it", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-ece", name: "Electronics & Communication Engineering", code: "ECE", description: "Focus on VLSI design technology, digital signals, embedded systems, and communications.", hodUserId: "user-hod-ece", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-ee", name: "Electrical & Electronics Engineering", code: "EEE", description: "Focus on electrical circuits, power grids, machines, control systems, and renewable energy.", hodUserId: "user-hod-ee", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-me", name: "Mechanical Engineering", code: "ME", description: "Focus on thermodynamics, material strength, mechanical dynamics, robotics, and CAD/CAM.", hodUserId: "user-hod-me", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-ce", name: "Civil Engineering", code: "CE", description: "Focus on structural analysis, concrete structures, environmental systems, and surveying.", hodUserId: "user-hod-ce", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-mba", name: "Master of Business Administration", code: "MBA", description: "Focus on financial operations, human resources, strategic marketing, and business administration.", hodUserId: "user-hod-mba", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "dept-mca", name: "Master of Computer Applications", code: "MCA", description: "Focus on enterprise Java development, databases, agile software development, and cloud services.", hodUserId: "user-hod-mca", createdAt: "2026-01-01T00:00:00.000Z" }
    ];

    // Users and profiles arrays
    const users: User[] = [
      {
        id: "user-admin",
        email: "admin@necn.edu.in",
        passwordHash,
        name: "NECN Admin",
        role: UserRole.ADMIN,
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z"
      },
      {
        id: "user-principal",
        email: "principal@necn.edu.in",
        passwordHash,
        name: "Dr. G. Srinivasulu Reddy",
        role: UserRole.PRINCIPAL,
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z"
      },
      {
        id: "user-principal-acting",
        email: "principal.acting@necn.edu.in",
        passwordHash,
        name: "Dr. A. V. S. Prasad",
        role: UserRole.PRINCIPAL,
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z"
      }
    ];

    const profiles: FacultyProfile[] = [];

    // Helper data for HOD names and details
    const hodDetails: Record<string, { name: string; email: string; userId: string; profId: string; qual: string; spec: string }> = {
      "CSE": { name: "Dr. K. Raghavan", email: "hod.cse@necn.edu.in", userId: "user-hod-cs", profId: "prof-turing", qual: "Ph.D. in Computer Science", spec: "Distributed Systems & Cryptography" },
      "AI & ML": { name: "Dr. P. Srinivas", email: "hod.aiml@necn.edu.in", userId: "user-hod-aiml", profId: "prof-aiml-hod", qual: "Ph.D. in AI/ML", spec: "Deep Learning & Intelligent Systems" },
      "DS": { name: "Dr. G. Lakshmi", email: "hod.ds@necn.edu.in", userId: "user-hod-ds", profId: "prof-ds-hod", qual: "Ph.D. in Statistics", spec: "Big Data predictive analytics" },
      "IT": { name: "Dr. M. Sreenivasulu", email: "hod.it@necn.edu.in", userId: "user-hod-it", profId: "prof-it-hod", qual: "Ph.D. in Information Technology", spec: "Cyber Forensic Audits" },
      "ECE": { name: "Dr. V. Sailaja", email: "hod.ece@necn.edu.in", userId: "user-hod-ece", profId: "prof-ece-hod", qual: "Ph.D. in VLSI Technology", spec: "VLSI Digital Design" },
      "EEE": { name: "Dr. B. Prasad", email: "hod.eee@necn.edu.in", userId: "user-hod-ee", profId: "prof-eee-hod", qual: "Ph.D. in Electrical Engineering", spec: "Grid Systems Optimization" },
      "ME": { name: "Dr. T. Venkata Krishna", email: "hod.me@necn.edu.in", userId: "user-hod-me", profId: "prof-me-hod", qual: "Ph.D. in Robotics", spec: "CAD/CAM Systems" },
      "CE": { name: "Dr. S. K. Alisha", email: "hod.ce@necn.edu.in", userId: "user-hod-ce", profId: "prof-ce-hod", qual: "Ph.D. in Structural Engineering", spec: "Seismic Design Mechanics" },
      "MBA": { name: "Dr. R. Varalakshmi", email: "hod.mba@necn.edu.in", userId: "user-hod-mba", profId: "prof-mba-hod", qual: "Ph.D. in Business Administration", spec: "Organizational Strategic Behavior" },
      "MCA": { name: "Dr. C. Rajendra", email: "hod.mca@necn.edu.in", userId: "user-hod-mca", profId: "prof-mca-hod", qual: "Ph.D. in Systems Engineering", spec: "Enterprise Database Architecture" }
    };

    const indianFirstNames = [
      "Rajesh", "Srinivas", "Venkatesh", "Prasad", "Raman", "Vijay", "Anil", "Sunil", "Kiran", "Suresh",
      "Satish", "Ravi", "Chandra", "Bhaskar", "Murthy", "Krishna", "Hari", "Madhav", "Lakshmi", "Priya",
      "Radha", "Sandhya", "Deepika", "Sarada", "Vani", "Sailaja", "Anjali", "Geetha", "Roopa", "Swathi",
      "Amit", "Rohan", "Sanjay", "Mahesh", "Dinesh", "Ganesh", "Naresh", "Vikram", "Arjun", "Karthik"
    ];
    const indianLastNames = [
      "Reddy", "Rao", "Prasad", "Sarma", "Murthy", "Kumar", "Srinivas", "Nair", "Chowdary", "Naidu",
      "Pillai", "Shastri", "Patel", "Joshi", "Verma", "Gupta", "Das", "Sen", "Sharma", "Babu"
    ];

    // We will track profiles to map them by department easily for subject assignments
    const profilesByDept: Record<string, string[]> = {};

    depts.forEach((dept, dIdx) => {
      profilesByDept[dept.id] = [];
      const code = dept.code;
      const hDetails = hodDetails[code];

      // 1. Create HOD User & Profile
      const hodUser: User = {
        id: hDetails.userId,
        email: hDetails.email,
        passwordHash,
        name: hDetails.name,
        role: UserRole.HOD,
        departmentId: dept.id,
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z"
      };
      users.push(hodUser);

      const hodProfile: FacultyProfile = {
        id: hDetails.profId,
        userId: hDetails.userId,
        designation: "Professor & HOD",
        qualification: hDetails.qual,
        specialization: hDetails.spec,
        dateOfJoining: `2018-0${(dIdx % 9) + 1}-15`,
        bio: `Specializing in ${hDetails.spec}, academic research, and engineering program management.`,
        phone: `+91-98480-${dIdx}0100`,
        employeeId: `EMP-${code.replace(/[^a-zA-Z0-9]/g, "")}-HOD`,
        experience: 18 + (dIdx % 7),
        burnoutScore: 20 + (dIdx * 3),
        attritionRisk: "Low",
        status: "ACTIVE",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z"
      };
      profiles.push(hodProfile);
      profilesByDept[dept.id].push(hodProfile.id);

      // 2. Generate 9 Faculty members per department (total 10 academic profiles per department)
      for (let fIdx = 1; fIdx <= 9; fIdx++) {
        let fName = "";
        let fUserEmail = "";
        let fUserId = "";
        let fProfileId = "";
        let designation = "Assistant Professor";
        let experience = 3 + (fIdx % 6);
        let qualification = `M.Tech in ${code}`;
        let specialization = "";
        let burnoutScore = 20 + ((dIdx * 7 + fIdx * 11) % 40); // 20 - 60 range

        // Check for preserved core faculty ids
        if (code === "CSE" && fIdx === 1) {
          fUserId = "user-faculty-grace";
          fProfileId = "prof-hopper";
          fName = "Prof. G. Sailaja";
          fUserEmail = "faculty.cse.1@necn.edu.in";
          designation = "Associate Professor";
          qualification = "Ph.D. in Computer Science";
          specialization = "Compiler Design, Programming Languages";
          experience = 14;
          burnoutScore = 48; // moderate
        } else if (code === "CSE" && fIdx === 2) {
          fUserId = "user-faculty-john";
          fProfileId = "prof-john";
          fName = "Dr. J. Venkatesh";
          fUserEmail = "faculty.cse.2@necn.edu.in";
          designation = "Assistant Professor";
          qualification = "Ph.D. in Applied Mathematics";
          specialization = "Machine Learning & Advanced Security";
          experience = 8;
          burnoutScore = 82; // critical burnout
        } else if (code === "EEE" && fIdx === 1) {
          fUserId = "user-faculty-richard";
          fProfileId = "prof-feynman";
          fName = "Prof. R. P. Sarma";
          fUserEmail = "faculty.eee.1@necn.edu.in";
          designation = "Professor";
          qualification = "Ph.D. in Renewable Energy Systems";
          specialization = "Solar Integrations & Power Circuits";
          experience = 18;
          burnoutScore = 18; // low
        } else {
          // Generate programmatically
          const cleanCode = code.replace(/[^a-zA-Z]/g, "").toLowerCase();
          fUserId = `user-faculty-${cleanCode}-${fIdx}`;
          fProfileId = `prof-${cleanCode}-${fIdx}`;
          fUserEmail = `faculty.${cleanCode}.${fIdx}@necn.edu.in`;

          const fnIdx = (cleanCode.charCodeAt(0) * 13 + fIdx * 19) % indianFirstNames.length;
          const lnIdx = (cleanCode.charCodeAt(cleanCode.length - 1) * 7 + fIdx * 29) % indianLastNames.length;
          const first = indianFirstNames[fnIdx];
          const last = indianLastNames[lnIdx];
          const isDr = fIdx <= 3 && (cleanCode !== "mba" && cleanCode !== "mca");
          fName = `${isDr ? "Dr." : "Prof."} ${first} ${last}`;

          if (fIdx <= 2) {
            designation = "Associate Professor";
            qualification = `Ph.D. in ${code}`;
            experience = 10 + (fIdx % 5);
          } else if (fIdx === 3) {
            designation = "Senior Assistant Professor";
            experience = 8;
          }

          if (code === "MBA") {
            qualification = designation === "Associate Professor" ? "MBA, Ph.D." : "MBA";
          } else if (code === "MCA") {
            qualification = designation === "Associate Professor" ? "MCA, Ph.D." : "MCA";
          }

          const specs = [
            "Advanced Networking", "Data Structures", "Web Application Architectures",
            "VLSI Chip Fabrications", "Digital Image Processing", "Thermodynamics Lab",
            "Geotechnical Foundation Engineering", "Financial Asset Valuation", "Human Resource Dynamics",
            "Object Oriented Designs", "Power Distribution Systems", "Fluid Mechanics Simulations"
          ];
          specialization = specs[(dIdx * fIdx) % specs.length];
        }

        const user: User = {
          id: fUserId,
          email: fUserEmail,
          passwordHash,
          name: fName,
          role: UserRole.FACULTY,
          departmentId: dept.id,
          isActive: true,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z"
        };
        users.push(user);

        const profile: FacultyProfile = {
          id: fProfileId,
          userId: fUserId,
          designation,
          qualification,
          specialization,
          dateOfJoining: `2021-0${(fIdx % 9) + 1}-10`,
          bio: `Dedicated engineering scholar teaching ${specialization} with ${experience} years of collegiate experience.`,
          phone: `+91-94410-${dIdx}${fIdx}099`,
          employeeId: `EMP-${code.replace(/[^a-zA-Z0-9]/g, "")}-${100 + fIdx}`,
          experience,
          burnoutScore,
          attritionRisk: burnoutScore >= 75 ? "High" : (burnoutScore >= 45 ? "Medium" : "Low"),
          status: "ACTIVE",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z"
        };
        profiles.push(profile);
        profilesByDept[dept.id].push(profile.id);
      }
    });

    // 3. Seed Staff Members (Admin, Exam, Library, TPO, Lab assistants)
    const staffMembers = [
      { id: "user-staff-admin1", email: "staff@necn.edu.in", name: "S. Varadarajan", title: "Administrative Officer" }, // Keep staff@necn.edu.in as default 'user-staff'
      { id: "user-staff-exam", email: "exam.cell@necn.edu.in", name: "M. Harinath", title: "Controller of Examinations" },
      { id: "user-staff-library", email: "library@necn.edu.in", name: "K. Venkataiah", title: "Chief Librarian" },
      { id: "user-staff-placement", email: "placement@necn.edu.in", name: "T. Murali Mohan", title: "Training & Placement Officer" },
      { id: "user-staff-lab1", email: "lab.instructor.cse@necn.edu.in", name: "P. Bhaskar Rao", title: "CSE Lab Assistant" },
      { id: "user-staff-lab2", email: "lab.instructor.ece@necn.edu.in", name: "K. Ramanjaneyulu", title: "ECE Lab Assistant" }
    ];

    staffMembers.forEach((st) => {
      const uId = st.id === "user-staff-admin1" ? "user-staff" : st.id; // Keep user-staff ID for compatibility
      users.push({
        id: uId,
        email: st.email,
        passwordHash,
        name: st.name,
        role: UserRole.STAFF,
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z"
      });
    });

    // 4. Seed Subjects (8 per department = 80 subjects)
    const departmentSubjectsList: Record<string, { name: string; code: string }[]> = {
      "CSE": [
        { name: "Introduction to Computer Science", code: "CS101" },
        { name: "Compiler Design & Construction", code: "CS202" },
        { name: "Artificial Intelligence & Neural Networks", code: "CS303" },
        { name: "Theory of Automata & Languages", code: "CS404" },
        { name: "Database Management Systems", code: "CS205" },
        { name: "Computer Networks", code: "CS306" },
        { name: "Operating Systems", code: "CS207" },
        { name: "Design & Analysis of Algorithms", code: "CS208" }
      ],
      "AI & ML": [
        { name: "Foundations of AI & ML", code: "AI101" },
        { name: "Deep Learning & Neural Networks", code: "AI202" },
        { name: "Computer Vision & Applications", code: "AI303" },
        { name: "Natural Language Processing", code: "AI404" },
        { name: "Reinforcement Learning", code: "AI305" },
        { name: "Python for Machine Learning", code: "AI106" },
        { name: "Machine Learning Optimization", code: "AI207" },
        { name: "AI Ethics & Intelligent Systems", code: "AI408" }
      ],
      "DS": [
        { name: "Introduction to Data Science", code: "DS101" },
        { name: "Predictive Analytics & Modelling", code: "DS202" },
        { name: "Big Data Technologies", code: "DS303" },
        { name: "Applied Statistical Methods", code: "DS204" },
        { name: "Data Visualization & Analytics", code: "DS305" },
        { name: "Data Warehousing & Mining", code: "DS206" },
        { name: "R Programming for Data Science", code: "DS107" },
        { name: "Time Series Analysis", code: "DS408" }
      ],
      "IT": [
        { name: "Web Technologies & Frameworks", code: "IT101" },
        { name: "Cloud Computing & Architecture", code: "IT202" },
        { name: "Information & Cyber Security", code: "IT303" },
        { name: "Software Engineering & Agile", code: "IT204" },
        { name: "Distributed Systems & Networks", code: "IT305" },
        { name: "Object Oriented Programming", code: "IT106" },
        { name: "Mobile Application Development", code: "IT307" },
        { name: "Internet of Things Solutions", code: "IT408" }
      ],
      "ECE": [
        { name: "Basic Electronic Devices & Circuits", code: "EC101" },
        { name: "Digital Signal Processing", code: "EC202" },
        { name: "Microprocessors & Microcontrollers", code: "EC303" },
        { name: "VLSI Design & Technology", code: "EC404" },
        { name: "Analog & Digital Communications", code: "EC205" },
        { name: "Electromagnetic Waves & Antennas", code: "EC306" },
        { name: "Embedded Systems Development", code: "EC307" },
        { name: "Satellite Communication Systems", code: "EC408" }
      ],
      "EEE": [
        { name: "Basic Electrical Circuit Analysis", code: "EE101" },
        { name: "Power Systems & Grid Analytics", code: "EE202" },
        { name: "Electrical Machines & Control", code: "EE303" },
        { name: "Power Electronics & Converters", code: "EE204" },
        { name: "Control Systems Engineering", code: "EE305" },
        { name: "Renewable Energy Sources", code: "EE406" },
        { name: "Smart Grid Technologies", code: "EE407" },
        { name: "Electrical Measurements Lab", code: "EE108" }
      ],
      "ME": [
        { name: "Engineering Thermodynamics", code: "ME101" },
        { name: "Strength of Materials & Mechanics", code: "ME202" },
        { name: "Fluid Mechanics & Hydraulic Machinery", code: "ME303" },
        { name: "Kinematics & Dynamics of Machinery", code: "ME204" },
        { name: "CAD/CAM & Digital Manufacturing", code: "ME305" },
        { name: "Automobile Engineering Systems", code: "ME406" },
        { name: "Heat & Mass Transfer", code: "ME307" },
        { name: "Refrigeration & Air Conditioning", code: "ME408" }
      ],
      "CE": [
        { name: "Structural Analysis & Design", code: "CE101" },
        { name: "Concrete Technology & Structures", code: "CE202" },
        { name: "Fluid Mechanics for Civil Engineers", code: "CE203" },
        { name: "Environmental Engineering Systems", code: "CE304" },
        { name: "Geotechnical Engineering Foundations", code: "CE305" },
        { name: "Surveying & Geomatics", code: "CE106" },
        { name: "Transportation Engineering", code: "CE307" },
        { name: "Hydrology & Water Resources", code: "CE408" }
      ],
      "MBA": [
        { name: "Financial Management & Accounting", code: "MB101" },
        { name: "Human Resource Management & Org", code: "MB102" },
        { name: "Marketing Management & Strategy", code: "MB201" },
        { name: "Strategic Management & Governance", code: "MB202" },
        { name: "Managerial Economics", code: "MB103" },
        { name: "Operations Management & Logistics", code: "MB204" },
        { name: "Business Analytics & Excel", code: "MB105" },
        { name: "Entrepreneurship & Innovation", code: "MB206" }
      ],
      "MCA": [
        { name: "Java Programming & OOP", code: "MC101" },
        { name: "Database Systems & SQL Lab", code: "MC102" },
        { name: "Software Project Management", code: "MC201" },
        { name: "Cloud Services & AWS", code: "MC202" },
        { name: "Web Application Architecture", code: "MC103" },
        { name: "Data Structures in C++", code: "MC104" },
        { name: "Mathematical Foundations for MCA", code: "MC105" },
        { name: "Mobile Computing & Android", code: "MC206" }
      ]
    };

    const subjects: Subject[] = [];
    const workloads: Workload[] = [];

    depts.forEach((dept) => {
      const list = departmentSubjectsList[dept.code] || [];
      const deptProfiles = profilesByDept[dept.id] || [];

      list.forEach((sub, sIdx) => {
        // Distribute subjects to department profiles deterministically
        const assignedProfileId = deptProfiles[sIdx % deptProfiles.length];
        const cleanDeptCode = dept.code.replace(/[^a-zA-Z]/g, "").toLowerCase();
        const subId = `sub-${cleanDeptCode}-${sIdx + 1}`;

        const subjectRecord: Subject = {
          id: subId,
          name: sub.name,
          code: sub.code,
          departmentId: dept.id,
          credits: sIdx % 2 === 0 ? 4 : 3,
          contactHours: sIdx % 2 === 0 ? 4 : 3,
          semester: sIdx + 1,
          theoryHours: 3,
          labHours: sIdx % 3 === 0 ? 3 : 0,
          assignedFacultyId: assignedProfileId
        };
        subjects.push(subjectRecord);

        // Special workload matching for original core faculty references
        if (assignedProfileId === "prof-john" && sub.code === "CS303") {
          workloads.push({ id: "work-3", facultyProfileId: "prof-john", subjectId: subId, term: "Fall 2026", hoursPerWeek: 12, type: "LECTURE", createdAt: "2026-01-10T00:00:00.000Z" });
        } else if (assignedProfileId === "prof-john" && sub.code === "CS101") {
          workloads.push({ id: "work-4", facultyProfileId: "prof-john", subjectId: subId, term: "Fall 2026", hoursPerWeek: 8, type: "LAB", createdAt: "2026-01-10T00:00:00.000Z" });
        } else if (assignedProfileId === "prof-turing" && sub.code === "CS404") {
          workloads.push({ id: "work-1", facultyProfileId: "prof-turing", subjectId: subId, term: "Fall 2026", hoursPerWeek: 6, type: "LECTURE", createdAt: "2026-01-10T00:00:00.000Z" });
        } else if (assignedProfileId === "prof-hopper" && sub.code === "CS202") {
          workloads.push({ id: "work-2", facultyProfileId: "prof-hopper", subjectId: subId, term: "Fall 2026", hoursPerWeek: 9, type: "LECTURE", createdAt: "2026-01-10T00:00:00.000Z" });
        } else if (assignedProfileId === "prof-feynman" && sub.code === "EE301") {
          workloads.push({ id: "work-5", facultyProfileId: "prof-feynman", subjectId: subId, term: "Fall 2026", hoursPerWeek: 6, type: "LECTURE", createdAt: "2026-01-10T00:00:00.000Z" });
        } else {
          // Standard generated workloads
          const wHours = (subjectRecord.theoryHours || 3) + (subjectRecord.labHours || 0);
          workloads.push({
            id: `work-${cleanDeptCode}-${sIdx + 1}`,
            facultyProfileId: assignedProfileId,
            subjectId: subId,
            term: "Fall 2026",
            hoursPerWeek: wHours,
            type: subjectRecord.labHours && subjectRecord.labHours > 0 ? "LAB" : "LECTURE",
            createdAt: "2026-01-10T00:00:00.000Z"
          });
        }
      });
    });

    // 5. Seed Leave Requests (keep old ones for workflow and add some realistic ones)
    const leaveRequests: LeaveRequest[] = [
      {
        id: "leave-1",
        facultyProfileId: "prof-john", // Dr. J. Venkatesh SICK leave
        startDate: "2026-07-15",
        endDate: "2026-07-20",
        reason: "Medical health rest and checkup.",
        type: "SICK",
        status: LeaveStatus.PENDING,
        createdAt: "2026-06-28T09:30:00.000Z",
      },
      {
        id: "leave-2",
        facultyProfileId: "prof-hopper", // Prof. G. Sailaja compiler duty leave
        startDate: "2026-06-10",
        endDate: "2026-06-12",
        reason: "Compiler design standards conference.",
        type: "DUTY_LEAVE",
        status: LeaveStatus.APPROVED,
        createdAt: "2026-05-15T11:00:00.000Z",
      },
      {
        id: "leave-3",
        facultyProfileId: "prof-aiml-1",
        startDate: "2026-07-22",
        endDate: "2026-07-25",
        reason: "Attending international AI/ML research symposium.",
        type: "DUTY_LEAVE",
        status: LeaveStatus.PENDING,
        createdAt: "2026-07-01T10:00:00.000Z",
      }
    ];

    const leaveApprovals: LeaveApproval[] = [
      {
        id: "appr-1",
        leaveRequestId: "leave-2",
        approverUserId: "user-hod-cs",
        status: LeaveStatus.APPROVED,
        comments: "Approved. Please coordinate substitutes.",
        approvedAt: "2026-05-16T14:22:00.000Z",
      },
    ];

    // 6. Seed Timetables
    const timetables: Timetable[] = [
      { id: "time-1", subjectId: "sub-cse-4", facultyProfileId: "prof-turing", departmentId: "dept-cs", semester: 4, dayOfWeek: "MONDAY", startTime: "09:00", endTime: "11:00", timeSlot: "09:00 - 11:00", roomNumber: "Seminar Hall A" },
      { id: "time-2", subjectId: "sub-cse-2", facultyProfileId: "prof-hopper", departmentId: "dept-cs", semester: 2, dayOfWeek: "TUESDAY", startTime: "10:00", endTime: "12:00", timeSlot: "10:00 - 12:00", roomNumber: "Lab 3" },
      { id: "time-3", subjectId: "sub-cse-3", facultyProfileId: "prof-john", departmentId: "dept-cs", semester: 6, dayOfWeek: "WEDNESDAY", startTime: "13:00", endTime: "15:00", timeSlot: "13:00 - 15:00", roomNumber: "Classroom 402" },
      { id: "time-4", subjectId: "sub-cse-1", facultyProfileId: "prof-john", departmentId: "dept-cs", semester: 1, dayOfWeek: "THURSDAY", startTime: "14:00", endTime: "16:00", timeSlot: "14:00 - 16:00", roomNumber: "CS Main Lab" },
      { id: "time-5", subjectId: "sub-eee-6", facultyProfileId: "prof-feynman", departmentId: "dept-ee", semester: 5, dayOfWeek: "FRIDAY", startTime: "11:00", endTime: "13:00", timeSlot: "11:00 - 13:00", roomNumber: "Electrical Block A" },
    ];

    // Programmatically generate a few more timetable entries for other departments
    depts.forEach((dept, dIdx) => {
      if (dept.id !== "dept-cs" && dept.id !== "dept-ee") {
        const dProfiles = profilesByDept[dept.id] || [];
        const dSubs = subjects.filter(s => s.departmentId === dept.id);
        const days: ("MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY")[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];

        for (let sIdx = 0; sIdx < 3; sIdx++) {
          const profileId = dProfiles[sIdx % dProfiles.length];
          const sub = dSubs[sIdx % dSubs.length];
          if (sub && profileId) {
            timetables.push({
              id: `time-${dept.code.replace(/[^a-zA-Z]/g, "").toLowerCase()}-${sIdx + 1}`,
              subjectId: sub.id,
              facultyProfileId: profileId,
              departmentId: dept.id,
              semester: sIdx + 1,
              dayOfWeek: days[(dIdx + sIdx) % days.length],
              startTime: sIdx === 0 ? "09:00" : (sIdx === 1 ? "11:00" : "14:00"),
              endTime: sIdx === 0 ? "11:00" : (sIdx === 1 ? "13:00" : "16:00"),
              timeSlot: sIdx === 0 ? "09:00 - 11:00" : (sIdx === 1 ? "11:00 - 13:00" : "14:00 - 16:00"),
              roomNumber: `${dept.code} Room ${101 + sIdx}`,
              createdAt: "2026-01-10T00:00:00.000Z"
            });
          }
        }
      }
    });

    // 7. Seed Attendances (linked to timetables)
    const attendances: Attendance[] = [
      { id: "att-1", timetableId: "time-1", facultyProfileId: "prof-turing", date: "2026-06-22", session: "Morning", status: AttendanceStatus.PRESENT, comments: "Arrived early" },
      { id: "att-2", timetableId: "time-2", facultyProfileId: "prof-hopper", date: "2026-06-23", session: "Morning", status: AttendanceStatus.PRESENT, comments: "" },
      { id: "att-3", timetableId: "time-3", facultyProfileId: "prof-john", date: "2026-06-24", session: "Afternoon", status: AttendanceStatus.PRESENT, comments: "" },
      { id: "att-4", timetableId: "time-4", facultyProfileId: "prof-john", date: "2026-06-25", session: "Afternoon", status: AttendanceStatus.PRESENT, comments: "" },
    ];

    // Add extra attendances to keep indexes high
    timetables.forEach((tt, idx) => {
      if (idx > 4) {
        attendances.push({
          id: `att-generated-${idx}`,
          timetableId: tt.id,
          facultyProfileId: tt.facultyProfileId,
          date: "2026-07-02",
          session: "Morning",
          status: AttendanceStatus.PRESENT,
          comments: "Regular class conducted"
        });
      }
    });

    // 8. Seed Research Papers (15 papers total, rebranded authors)
    const papers: ResearchPaper[] = [
      {
        id: "paper-1",
        facultyProfileId: "prof-turing",
        title: "Decentralized Byzantine Consensus and Cryptographic Computing Over Ad-Hoc Mesh Networks",
        authors: "Dr. K. Raghavan, Dr. P. Srinivas",
        journal: "IEEE Transactions on Information Forensics and Security",
        publicationDate: "2023-11-12",
        doi: "10.1112/ieee-tifs.2023.230",
        scopusIndexed: true,
        sci: true,
        ugcCare: true,
        citations: 1850,
        impactFactor: 4.8,
        researchArea: "Distributed Systems & Security",
        status: ResearchStatus.PUBLISHED,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "paper-2",
        facultyProfileId: "prof-john",
        title: "Mathematical Foundations of Artificial General Intelligence and Self-Organization",
        authors: "Dr. J. Venkatesh, Dr. K. Raghavan",
        journal: "ACM Computing Surveys",
        publicationDate: "2025-04-18",
        doi: "10.1145/3819283",
        scopusIndexed: true,
        sci: true,
        ugcCare: true,
        citations: 145,
        impactFactor: 12.5,
        researchArea: "Artificial Intelligence",
        status: ResearchStatus.PUBLISHED,
        createdAt: "2026-01-05T00:00:00.000Z",
      },
      {
        id: "paper-3",
        facultyProfileId: "prof-hopper",
        title: "Standardization of Multi-Core Portability and Low-Overhead LLVM Compiler Code Generation",
        authors: "Prof. G. Sailaja",
        journal: "Communications of the ACM",
        publicationDate: "2024-08-15",
        doi: "10.1145/1009283",
        scopusIndexed: true,
        sci: true,
        ugcCare: true,
        citations: 88,
        impactFactor: 8.2,
        researchArea: "Software Engineering",
        status: ResearchStatus.PUBLISHED,
        createdAt: "2026-01-10T00:00:00.000Z",
      },
      {
        id: "paper-4",
        facultyProfileId: "prof-feynman",
        title: "Quantum Simulation of Physical Networks using Digital Grid Controllers",
        authors: "Prof. R. P. Sarma",
        journal: "International Journal of Theoretical Physics",
        publicationDate: "2024-05-10",
        doi: "10.1007/BF02650179",
        scopusIndexed: true,
        sci: true,
        ugcCare: true,
        citations: 620,
        impactFactor: 6.5,
        researchArea: "Power Grid Simulation",
        status: ResearchStatus.PUBLISHED,
        createdAt: "2026-01-12T00:00:00.000Z",
      }
    ];

    // Add extra papers for other HODs to reflect realistic activity
    depts.forEach((dept, dIdx) => {
      if (dIdx > 1) {
        const hDetails = hodDetails[dept.code];
        papers.push({
          id: `paper-generated-${dept.code.replace(/[^a-zA-Z]/g, "").toLowerCase()}`,
          facultyProfileId: hDetails.profId,
          title: `Advancements and Strategic Applications of ${dept.name} in Modern Systems`,
          authors: hDetails.name,
          journal: "National Engineering Journal of India",
          publicationDate: "2025-02-14",
          doi: `10.1016/nej.${dept.code.toLowerCase()}.2025`,
          scopusIndexed: true,
          sci: false,
          ugcCare: true,
          citations: 12 + dIdx,
          impactFactor: 2.1,
          researchArea: `${dept.code} Frameworks`,
          status: ResearchStatus.PUBLISHED,
          createdAt: "2026-01-15T00:00:00.000Z"
        });
      }
    });

    // 9. Seed Patents (granted and published)
    const patents: Patent[] = [
      {
        id: "pat-1",
        facultyProfileId: "prof-hopper",
        title: "LLVM Compiler Optimizer For Low-Power Embedded System Architectures",
        patentNumber: "IN-2024-001239A1",
        applicationNumber: "IN-2024-001239A1",
        filingDate: "2024-03-12",
        publishedDate: "2024-09-15",
        grantedDate: "2025-11-20",
        status: PatentStatus.GRANTED,
        inventors: "Prof. G. Sailaja",
        technologyArea: "Compiler Design & Optimization",
        organization: "Narayana Engineering College",
        description: "A method and apparatus for compiling higher-level source statements into energy efficient machine instructions.",
        createdAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "pat-2",
        facultyProfileId: "prof-john",
        title: "Distributed Shared Memory Address Bus Optimization for Multi-core Microchips",
        patentNumber: "IN-2025-009823B2",
        applicationNumber: "IN-2025-009823B2",
        filingDate: "2025-01-10",
        publishedDate: "2025-07-20",
        grantedDate: "2026-03-15",
        status: PatentStatus.GRANTED,
        inventors: "Dr. J. Venkatesh",
        technologyArea: "Computer Architectures",
        organization: "Narayana Engineering College",
        description: "Electronic digital microcomputer with optimized memory caching and shared address pipeline routing.",
        createdAt: "2026-01-02T00:00:00.000Z",
      },
      {
        id: "pat-3",
        facultyProfileId: "prof-turing",
        title: "Biochemical Pattern Generator Simulation Engine for Morphogenesis Modelling",
        patentNumber: "IN-2025-081723A1",
        applicationNumber: "IN-2025-081723A1",
        filingDate: "2025-05-18",
        publishedDate: "2025-11-18",
        status: PatentStatus.PUBLISHED,
        inventors: "Dr. K. Raghavan",
        technologyArea: "Bio-Computational Modelling",
        organization: "Narayana Engineering College",
        description: "Simulation logic modeling complex tissue formations with chemical reactive-diffusion differential analysis.",
        createdAt: "2026-01-03T00:00:00.000Z",
      }
    ];

    // 10. Seed Notifications
    const notifications: Notification[] = [
      {
        id: "not-1",
        userId: "user-hod-cs",
        message: "New leave request received from Dr. J. Venkatesh.",
        type: "URGENT",
        isRead: false,
        createdAt: "2026-06-28T09:31:00.000Z",
      },
      {
        id: "not-2",
        userId: "user-faculty-john",
        message: "AI recommendation updated: Burnout Risk high. Review schedule.",
        type: "WARNING",
        isRead: false,
        createdAt: "2026-06-29T10:00:00.000Z",
      },
    ];

    // 11. Seed Announcements
    const announcements: Announcement[] = [
      {
        id: "ann-1",
        title: "Narayana Engineering College Quality Accreditation Prep Audit",
        content: "The annual NECN institutional quality audit and NBA accreditation reviews are scheduled for August 15. All HODs are requested to verify their department's publication and patents history in the system by July 10.",
        createdByUserId: "user-principal",
        targetRoles: [UserRole.HOD, UserRole.ADMIN],
        createdAt: "2026-06-25T08:00:00.000Z",
      },
      {
        id: "ann-2",
        title: "NECN Faculty Admin Portal Goes Live",
        content: "All departments can now utilize the automated Burnout-Aware AI Timetable optimizer, substitute recommendations, and track leave requests directly in their dashboards.",
        createdByUserId: "user-admin",
        targetRoles: [], // Empty means ALL users
        createdAt: "2026-06-29T14:30:00.000Z",
      },
    ];

    // 12. Seed Events
    const events: Event[] = [
      {
        id: "eve-1",
        title: "NECN Departmental Research Review Meet",
        description: "CSE Research Committee meeting to evaluate submitted and reviewed journals and patent filings for NBA files.",
        startDate: "2026-07-05T14:00:00.000Z",
        endDate: "2026-07-05T16:00:00.000Z",
        location: "Seminar Room CSE-B Block",
        createdByUserId: "user-hod-cs",
      },
    ];

    // 13. Seed Audit Logs
    const auditLogs: AuditLog[] = [
      {
        id: "audit-1",
        userId: "user-admin",
        userName: "NECN Admin",
        userRole: UserRole.ADMIN,
        action: "DATABASE_INITIALIZE",
        description: "Seeded and successfully structured core Narayana Engineering College (NECN) database schemas.",
        ipAddress: "127.0.0.1",
        createdAt: "2026-07-01T21:00:00.000Z",
      },
    ];

    // 14. Seed ServiceNow Tickets
    const serviceNowTickets: ServiceNowTicket[] = [
      {
        id: "sn-1",
        ticketNumber: "INC011039",
        submitterUserId: "user-faculty-john",
        submitterName: "Dr. J. Venkatesh",
        title: "Smart Classroom Projector Signal Error in CSE Block Room 402",
        description: "The HDMI connection of the projector in Block A Room 402 has a continuous signal dropout. This interrupts the AI/ML laboratory lectures.",
        priority: ServiceNowPriority.MEDIUM,
        status: ServiceNowStatus.IN_PROGRESS,
        comments: [
          "System auto-routed: IT AV Support Team",
          "Technician assigned: Muralidhar Reddy. Investigating cable faults.",
        ],
        createdAt: "2026-06-27T11:00:00.000Z",
        updatedAt: "2026-06-28T09:00:00.000Z",
      },
      {
        id: "sn-2",
        ticketNumber: "REQ009832",
        submitterUserId: "user-hod-cs",
        submitterName: "Dr. K. Raghavan",
        title: "High Performance Computing GPU Allocation Request for CSE Projects",
        description: "Requesting additional priority allocation on the departmental cluster for research projects.",
        priority: ServiceNowPriority.HIGH,
        status: ServiceNowStatus.NEW,
        comments: ["System auto-routed: Admin infrastructure management"],
        createdAt: "2026-07-01T15:20:00.000Z",
        updatedAt: "2026-07-01T15:20:00.000Z",
      },
    ];

    // 15. Seed AI Recommendations
    const aiRecommendations: AIRecommendation[] = [
      {
        id: "rec-1",
        targetId: "prof-john",
        type: RecommendationType.BURNOUT,
        predictionValue: "High Burnout Score (82/100)",
        score: 92,
        details: "Workload allocations exceeded recommended boundaries (20 hrs/week). Rest hours below ideal limits. Leave requested is highly recommended to prevent attrition.",
        createdAt: "2026-06-29T10:00:00.000Z",
      },
      {
        id: "rec-2",
        targetId: "prof-john",
        type: RecommendationType.ATTRITION,
        predictionValue: "High Attrition Risk (85% Probability)",
        score: 85,
        details: "Correlated to sustained high workloads over 3 terms combined with deferred sabbatical and medical leaves. Suggest redistributing 6 hours of CS101 Lab.",
        createdAt: "2026-06-29T10:01:00.000Z",
      },
      {
        id: "rec-3",
        targetId: "leave-1",
        type: RecommendationType.SUBSTITUTE,
        predictionValue: "Prof. G. Sailaja recommended",
        score: 95,
        details: "Substitutes analyzed for CSE dept on Wednesdays (13:00-15:00) and Thursdays (14:00-16:00). G. Sailaja has CS101 compatibility (98% match, 0 conflicting sessions). Prof. R. P. Sarma is available for secondary overlap.",
        createdAt: "2026-06-28T09:35:00.000Z",
      },
    ];

    // 16. Burnout Scores
    const burnoutScores: BurnoutScore[] = [
      {
        id: "bo-1",
        facultyProfileId: "prof-john",
        score: 82,
        riskLevel: "CRITICAL",
        riskFactors: ["Weekly workload of 20 hours exceeds ideal bounds", "Consecutive teaching slots", "Deferred sabbatical leaves"],
        recommendations: ["Immediate workload reduction of 4-6 hours", "Approve pending SICK leave", "Delegate lab sessions to an assistant"],
        createdAt: "2026-06-29T10:00:00.000Z"
      },
      {
        id: "bo-2",
        facultyProfileId: "prof-hopper",
        score: 48,
        riskLevel: "MEDIUM",
        riskFactors: ["9 teaching hours", "Direct supervision of 2 active research modules"],
        recommendations: ["Monitor weekly progress", "Balance scheduling on Tuesdays"],
        createdAt: "2026-06-29T10:00:00.000Z"
      }
    ];

    // 17. Workload Analyses
    const workloadAnalyses: WorkloadAnalysis[] = [
      {
        id: "wa-1",
        facultyProfileId: "prof-john",
        weeklyHours: 20,
        utilizationRate: 125,
        workloadScore: 88,
        overloadWarning: true,
        distribution: { theory: 12, lab: 8, research: 0, admin: 0 },
        suggestedRedistribution: "Shift CS101 lab (8 hours) to Prof. G. Sailaja",
        createdAt: "2026-06-29T10:00:00.000Z"
      },
      {
        id: "wa-2",
        facultyProfileId: "prof-hopper",
        weeklyHours: 9,
        utilizationRate: 56,
        workloadScore: 45,
        overloadWarning: false,
        distribution: { theory: 9, lab: 0, research: 0, admin: 0 },
        createdAt: "2026-06-29T10:00:00.000Z"
      }
    ];

    // 18. Faculty Analytics
    const facultyAnalyticsList: FacultyAnalytics[] = [
      {
        id: "fa-1",
        facultyProfileId: "prof-john",
        efficiencyScore: 85,
        teachingPerformance: 92,
        researchPerformance: 78,
        attendanceScore: 98,
        overallPerformance: 88,
        createdAt: "2026-06-29T10:00:00.000Z"
      },
      {
        id: "fa-2",
        facultyProfileId: "prof-turing",
        efficiencyScore: 95,
        teachingPerformance: 94,
        researchPerformance: 99,
        attendanceScore: 100,
        overallPerformance: 97,
        createdAt: "2026-06-29T10:00:00.000Z"
      }
    ];

    // 19. Prediction History
    const predictionHistories: PredictionHistory[] = [
      {
        id: "ph-1",
        facultyProfileId: "prof-john",
        predictionType: "BURNOUT",
        inputValue: JSON.stringify({ hours: 20, leaves: 1 }),
        outputValue: JSON.stringify({ score: 82, riskLevel: "CRITICAL" }),
        createdAt: "2026-06-29T10:00:00.000Z"
      }
    ];

    return {
      users,
      departments: depts,
      facultyProfiles: profiles,
      subjects,
      workloads,
      leaveRequests,
      leaveApprovals,
      timetables,
      attendances,
      researchPapers: papers,
      patents,
      notifications,
      announcements,
      events,
      auditLogs,
      serviceNowTickets,
      aiRecommendations,
      burnoutScores,
      workloadAnalyses,
      facultyAnalytics: facultyAnalyticsList,
      predictionHistories
    };
  }
}

export const db = new DatabaseService();
