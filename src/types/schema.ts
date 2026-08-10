/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  ADMIN = "ADMIN",
  PRINCIPAL = "PRINCIPAL",
  HOD = "HOD",
  FACULTY = "FACULTY",
  STAFF = "STAFF",
}

export enum LeaveStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  CANCELLED = "CANCELLED",
}

export enum AttendanceStatus {
  PRESENT = "PRESENT",
  ABSENT = "ABSENT",
  LATE = "LATE",
  ON_LEAVE = "ON_LEAVE",
}

export enum ResearchStatus {
  SUBMITTED = "SUBMITTED",
  UNDER_REVIEW = "UNDER_REVIEW",
  PUBLISHED = "PUBLISHED",
  REJECTED = "REJECTED",
}

export enum PatentStatus {
  FILED = "FILED",
  PUBLISHED = "PUBLISHED",
  GRANTED = "GRANTED",
  REJECTED = "REJECTED",
}

export enum ServiceNowPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  CRITICAL = "CRITICAL",
}

export enum ServiceNowStatus {
  NEW = "NEW",
  IN_PROGRESS = "IN_PROGRESS",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

export enum RecommendationType {
  BURNOUT = "BURNOUT",
  ATTRITION = "ATTRITION",
  WORKLOAD = "WORKLOAD",
  TIMETABLE = "TIMETABLE",
  TRAINING = "TRAINING",
  SUBSTITUTE = "SUBSTITUTE",
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  departmentId?: string;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  hodUserId?: string; // HOD User Id
  status?: string; // "ACTIVE" | "INACTIVE"
  isDeleted?: boolean;
  createdAt: string;
}

export interface FacultyProfile {
  id: string;
  userId: string;
  designation: string;
  qualification: string;
  specialization: string;
  dateOfJoining: string;
  bio?: string;
  phone?: string;
  employeeId?: string;
  gender?: string;
  experience?: number; // years of experience
  profilePhoto?: string;
  status?: string; // "ACTIVE" | "INACTIVE" | "ON_LEAVE"
  assignedSubjectIds?: string[]; // IDs of assigned subjects
  burnoutScore: number; // Heuristic scale: 0 - 100
  attritionRisk: string; // Heuristic scale: Low, Medium, High
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  departmentId: string;
  credits: number;
  contactHours: number;
  semester?: number;
  theoryHours?: number;
  labHours?: number;
  assignedFacultyId?: string; // Faculty Profile ID assigned to this subject
}

export interface Workload {
  id: string;
  facultyProfileId: string;
  subjectId: string;
  term: string; // e.g. "Fall 2026", "Spring 2026"
  hoursPerWeek: number;
  type: "LECTURE" | "LAB" | "SEMINAR" | "RESEARCH";
  createdAt: string;
}

export interface LeaveRequest {
  id: string;
  facultyProfileId: string;
  startDate: string;
  endDate: string;
  reason: string;
  type: "CASUAL" | "SICK" | "EARNED" | "MATERNITY" | "PATERNITY" | "DUTY_LEAVE" | "SABBATICAL" | "PERMISSION" | string;
  status: LeaveStatus;
  createdAt: string;
}

export interface LeaveApproval {
  id: string;
  leaveRequestId: string;
  approverUserId: string;
  status: LeaveStatus;
  comments?: string;
  approvedAt: string;
}

export interface Timetable {
  id: string;
  subjectId: string;
  facultyProfileId: string;
  departmentId: string;
  semester: number;
  dayOfWeek: "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY";
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  timeSlot: string; // e.g. "09:00 - 10:30"
  roomNumber: string; // classroom
  createdAt?: string;
}

export interface Attendance {
  id: string;
  timetableId?: string;
  facultyProfileId: string;
  date: string; // "YYYY-MM-DD"
  session: string; // "Morning" | "Afternoon" or specific slot
  status: AttendanceStatus;
  comments?: string; // remarks
}

export interface ResearchPaper {
  id: string;
  facultyProfileId: string;
  title: string;
  authors: string;
  journal?: string;
  conference?: string;
  publisher?: string;
  publicationDate: string;
  doi?: string;
  scopusIndexed: boolean;
  sci: boolean;
  ugcCare: boolean;
  citations: number;
  impactFactor?: number;
  researchArea: string;
  status: ResearchStatus;
  createdAt: string;
  // Advanced fields added in Phase 7
  isbnIssn?: string;
  publicationYear?: number;
  ieee?: boolean;
  springer?: boolean;
  elsevier?: boolean;
  coAuthors?: string;
  departmentId?: string;
}

export interface Patent {
  id: string;
  facultyProfileId: string;
  title: string;
  patentNumber: string;
  applicationNumber: string; // duplicate for backwards compatibility
  filingDate: string;
  publishedDate?: string;
  grantedDate?: string;
  status: PatentStatus;
  inventors: string;
  technologyArea: string;
  organization: string;
  description: string;
  createdAt: string;
  // Advanced fields added in Phase 7
  departmentId?: string;
  commercializationStatus?: string; // "PENDING" | "LICENSED" | "COMMERCIALIZED" | "NONE"
  revenuePotential?: string; // "HIGH" | "MEDIUM" | "LOW"
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: "INFO" | "WARNING" | "SUCCESS" | "URGENT";
  isRead: boolean;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  createdByUserId: string;
  targetRoles: UserRole[]; // Announcement targets specific roles or empty/all
  createdAt: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  location: string;
  createdByUserId: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  description: string;
  ipAddress: string;
  createdAt: string;
}

export interface ServiceNowTicket {
  id: string;
  ticketNumber: string;
  submitterUserId: string;
  submitterName: string;
  title: string;
  description: string;
  priority: ServiceNowPriority;
  status: ServiceNowStatus;
  comments: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AIRecommendation {
  id: string;
  targetId: string; // UserId or FacultyProfileId or LeaveRequestId etc.
  type: RecommendationType;
  predictionValue: string; // e.g. "72% Burnout", "Reassignment suggested"
  score: number; // e.g. confidence or calculated risk score
  details: string; // Details or description of why recommendation was made
  createdAt: string;
}

export interface BurnoutScore {
  id: string;
  facultyProfileId: string;
  score: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  riskFactors: string[];
  recommendations: string[];
  createdAt: string;
}

export interface WorkloadAnalysis {
  id: string;
  facultyProfileId: string;
  weeklyHours: number;
  utilizationRate: number; // 0 - 100
  workloadScore: number; // 0 - 100
  overloadWarning: boolean;
  distribution: { theory: number; lab: number; research: number; admin: number };
  suggestedRedistribution?: string;
  createdAt: string;
}

export interface FacultyAnalytics {
  id: string;
  facultyProfileId: string;
  efficiencyScore: number; // 0 - 100
  teachingPerformance: number; // 0 - 100
  researchPerformance: number; // 0 - 100
  attendanceScore: number; // 0 - 100
  overallPerformance: number; // 0 - 100
  createdAt: string;
}

export interface PredictionHistory {
  id: string;
  facultyProfileId: string;
  predictionType: "BURNOUT" | "ATTRITION" | "WORKLOAD" | "SUBSTITUTE";
  inputValue: string; // JSON string of parameters passed
  outputValue: string; // JSON string of results
  createdAt: string;
}
