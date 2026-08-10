/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  LogIn, 
  Shield, 
  Brain, 
  Cpu, 
  Headphones, 
  BarChart3, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ChevronDown, 
  GraduationCap,
  Sparkles,
  Layers,
  FileCheck
} from "lucide-react";
import { UserRole } from "../types/schema";
import { motion, AnimatePresence } from "motion/react";
import necnLogo from "../assets/images/necn_logo_1783319252513.jpg";

interface LoginFormProps {
  onLoginSuccess: (userData: any, token: string) => void;
}

interface RoleConfig {
  title: string;
  subtitle: string;
  accentClass: string;
  gradientClass: string;
  badgeColorClass: string;
  buttonText: string;
  defaultEmail: string;
}

const roleConfigs: Record<UserRole, RoleConfig> = {
  [UserRole.ADMIN]: {
    title: "Administrator Login",
    subtitle: "Manage institution-wide operations and users.",
    accentClass: "purple",
    gradientClass: "from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 focus:ring-purple-500/40",
    badgeColorClass: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    buttonText: "Sign in as Administrator",
    defaultEmail: "admin@necn.edu.in",
  },
  [UserRole.PRINCIPAL]: {
    title: "Principal Portal",
    subtitle: "Monitor institutional performance and approvals.",
    accentClass: "blue",
    gradientClass: "from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 focus:ring-blue-500/40",
    badgeColorClass: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    buttonText: "Enter Principal Portal",
    defaultEmail: "principal@necn.edu.in",
  },
  [UserRole.HOD]: {
    title: "Head of Department",
    subtitle: "Manage faculty workload, leaves and department activities.",
    accentClass: "emerald",
    gradientClass: "from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 focus:ring-emerald-500/40",
    badgeColorClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    buttonText: "Continue as HOD",
    defaultEmail: "hod.cse@necn.edu.in",
  },
  [UserRole.FACULTY]: {
    title: "Faculty Portal",
    subtitle: "Access workload, timetable, leave requests and research dashboard.",
    accentClass: "cyan",
    gradientClass: "from-cyan-600 to-teal-500 hover:from-cyan-500 hover:to-teal-400 focus:ring-cyan-500/40",
    badgeColorClass: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
    buttonText: "Continue as Faculty",
    defaultEmail: "faculty.cse.1@necn.edu.in",
  },
  [UserRole.STAFF]: {
    title: "Staff Portal",
    subtitle: "Manage administrative tasks and institutional services.",
    accentClass: "orange",
    gradientClass: "from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 focus:ring-orange-500/40",
    badgeColorClass: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    buttonText: "Continue as Staff",
    defaultEmail: "staff@necn.edu.in",
  },
};

const textAccentClasses: Record<UserRole, string> = {
  [UserRole.ADMIN]: "text-purple-400 hover:text-purple-300",
  [UserRole.PRINCIPAL]: "text-blue-400 hover:text-blue-300",
  [UserRole.HOD]: "text-emerald-400 hover:text-emerald-300",
  [UserRole.FACULTY]: "text-cyan-400 hover:text-cyan-300",
  [UserRole.STAFF]: "text-orange-400 hover:text-orange-300",
};

const borderFocusClasses: Record<UserRole, string> = {
  [UserRole.ADMIN]: "focus:ring-purple-500/50 focus:border-purple-500",
  [UserRole.PRINCIPAL]: "focus:ring-blue-500/50 focus:border-blue-500",
  [UserRole.HOD]: "focus:ring-emerald-500/50 focus:border-emerald-500",
  [UserRole.FACULTY]: "focus:ring-cyan-500/50 focus:border-cyan-500",
  [UserRole.STAFF]: "focus:ring-orange-500/50 focus:border-orange-500",
};

const checkboxAccentClasses: Record<UserRole, string> = {
  [UserRole.ADMIN]: "checked:bg-purple-600 checked:border-purple-600 focus:ring-purple-500/40",
  [UserRole.PRINCIPAL]: "checked:bg-blue-600 checked:border-blue-600 focus:ring-blue-500/40",
  [UserRole.HOD]: "checked:bg-emerald-600 checked:border-emerald-600 focus:ring-emerald-500/40",
  [UserRole.FACULTY]: "checked:bg-cyan-600 checked:border-cyan-600 focus:ring-cyan-500/40",
  [UserRole.STAFF]: "checked:bg-orange-600 checked:border-orange-600 focus:ring-orange-500/40",
};

const glowColorClasses: Record<UserRole, string> = {
  [UserRole.ADMIN]: "bg-purple-500/5",
  [UserRole.PRINCIPAL]: "bg-blue-500/5",
  [UserRole.HOD]: "bg-emerald-500/5",
  [UserRole.FACULTY]: "bg-cyan-500/5",
  [UserRole.STAFF]: "bg-orange-500/5",
};

const DEMO_CREDENTIALS = [
  { name: "NECN Admin", role: "Admin", department: "All Sectors", email: "admin@necn.edu.in", password: "Password123" },
  { name: "Dr. G. Srinivasulu Reddy", role: "Principal", department: "All Sectors", email: "principal@necn.edu.in", password: "Password123" },
  { name: "Dr. K. Raghavan", role: "HOD", department: "CSE", email: "hod.cse@necn.edu.in", password: "Password123" },
  { name: "Dr. V. Sailaja", role: "HOD", department: "ECE", email: "hod.ece@necn.edu.in", password: "Password123" },
  { name: "Dr. B. Prasad", role: "HOD", department: "EEE", email: "hod.eee@necn.edu.in", password: "Password123" },
  { name: "Dr. T. Venkata Krishna", role: "HOD", department: "ME", email: "hod.me@necn.edu.in", password: "Password123" },
  { name: "Dr. S. K. Alisha", role: "HOD", department: "CE", email: "hod.ce@necn.edu.in", password: "Password123" },
  { name: "Prof. G. Sailaja", role: "Faculty", department: "CSE", email: "faculty.cse.1@necn.edu.in", password: "Password123" },
  { name: "Dr. J. Venkatesh", role: "Faculty", department: "CSE", email: "faculty.cse.2@necn.edu.in", password: "Password123" },
  { name: "Prof. R. P. Sarma", role: "Faculty", department: "EEE", email: "faculty.eee.1@necn.edu.in", password: "Password123" },
  { name: "S. Varadarajan", role: "Staff", department: "Office Admin", email: "staff@necn.edu.in", password: "Password123" },
  { name: "K. Venkataiah", role: "Staff", department: "Library", email: "library@necn.edu.in", password: "Password123" },
  { name: "M. Harinath", role: "Staff", department: "Exam Cell", email: "exam.cell@necn.edu.in", password: "Password123" },
  { name: "T. Murali Mohan", role: "Staff", department: "Placement", email: "placement@necn.edu.in", password: "Password123" },
];

export default function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.ADMIN);
  const [selectedDept, setSelectedDept] = useState("Computer Science & Engineering (CSE)");
  const [email, setEmail] = useState("admin@necn.edu.in");
  const [password, setPassword] = useState("Password123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [demoSearch, setDemoSearch] = useState("");
  const [isDemoExpanded, setIsDemoExpanded] = useState(false);

  const getHODEmailForDept = (dept: string): string => {
    const d = dept.toLowerCase();
    if (d.includes("computer science") || d.includes("cse")) return "hod.cse@necn.edu.in";
    if (d.includes("artificial intelligence") || d.includes("aiml")) return "hod.aiml@necn.edu.in";
    if (d.includes("data science") || d.includes("ds")) return "hod.ds@necn.edu.in";
    if (d.includes("information technology") || d.includes("it")) return "hod.it@necn.edu.in";
    if (d.includes("electronics") || d.includes("ece")) return "hod.ece@necn.edu.in";
    if (d.includes("electrical") || d.includes("eee")) return "hod.eee@necn.edu.in";
    if (d.includes("mechanical") || d.includes("me")) return "hod.me@necn.edu.in";
    if (d.includes("civil") || d.includes("ce")) return "hod.ce@necn.edu.in";
    if (d.includes("mba")) return "hod.mba@necn.edu.in";
    if (d.includes("mca")) return "hod.mca@necn.edu.in";
    return "hod.cse@necn.edu.in";
  };

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    const config = roleConfigs[role];
    let newEmail = config.defaultEmail;
    if (role === UserRole.HOD) {
      newEmail = getHODEmailForDept(selectedDept);
    }
    setEmail(newEmail);
    setPassword("Password123");
    setError("");
  };

  const handleDeptChange = (dept: string) => {
    setSelectedDept(dept);
    if (selectedRole === UserRole.HOD) {
      setEmail(getHODEmailForDept(dept));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          email, 
          password, 
          department: selectedRole === UserRole.HOD ? selectedDept : undefined 
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  const capabilities = [
    {
      icon: Brain,
      title: "AI Insights",
      desc: "Predict burnout & attrition risk & optimize workloads.",
      color: "text-emerald-400"
    },
    {
      icon: Cpu,
      title: "Smart Automation",
      desc: "Automate administrative processes and reduce manual overhead.",
      color: "text-indigo-400"
    },
    {
      icon: Shield,
      title: "Role-Based Access",
      desc: "Secure, structured dashboards tailored exactly to your role.",
      color: "text-blue-400"
    },
    {
      icon: GraduationCap,
      title: "Academic Management",
      desc: "Comprehensive faculty registry, subjects, and schedules.",
      color: "text-indigo-400"
    },
    {
      icon: Headphones,
      title: "Integrated Support",
      desc: "Direct ServiceNow ITSM integration for responsive ticket resolution.",
      color: "text-emerald-400"
    },
    {
      icon: BarChart3,
      title: "Analytics & Reports",
      desc: "Real-time decision support systems with deep institutional visibility.",
      color: "text-indigo-400"
    }
  ];

  const filteredDemos = DEMO_CREDENTIALS.filter(demo => 
    demo.name.toLowerCase().includes(demoSearch.toLowerCase()) ||
    demo.role.toLowerCase().includes(demoSearch.toLowerCase()) ||
    demo.department.toLowerCase().includes(demoSearch.toLowerCase()) ||
    demo.email.toLowerCase().includes(demoSearch.toLowerCase())
  );

  return (
    <div id="login-screen" className="min-h-screen flex items-center justify-center bg-[#020617] text-slate-100 font-sans p-6 relative overflow-hidden">
      {/* Background ambient lighting blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-[100px] animate-pulse"></div>
      <div className={`absolute bottom-1/3 right-1/4 w-96 h-96 ${glowColorClasses[selectedRole]} rounded-full blur-[100px] transition-all duration-1000 animate-pulse`}></div>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 z-10">
        
        {/* Left column: Branding and details */}
        <div className="lg:col-span-7 flex flex-col justify-center space-y-8 pr-0 lg:pr-6">
          
          {/* Logo block */}
          <div className="flex flex-row items-center mb-2 space-x-4">
            <img 
              src={necnLogo} 
              alt="Narayana Engineering College Logo" 
              className="w-16 h-16 object-contain rounded-xl bg-white/5 p-1 border border-white/10 shadow-lg shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-white tracking-wide leading-tight">Narayana Engineering College</h2>
                <span className="text-xs text-indigo-400 font-bold uppercase tracking-wider">(Autonomous)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">Faculty Administration System</p>
            </div>
          </div>

          <div>
            <span className="inline-block px-3.5 py-1 bg-indigo-500/10 border border-indigo-400/20 rounded-full text-indigo-400 text-[10px] font-bold tracking-wider uppercase mb-5">
              AI-Powered Academic Administration
            </span>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Smarter Administration.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-sky-400">
                Stronger Institutions.
              </span>
            </h1>
            <p className="text-slate-400 mt-4 leading-relaxed text-sm max-w-lg">
              An all-in-one platform to manage faculty operations, academic workload, 
              leave management, research, and more with the power of AI.
            </p>
          </div>

          {/* Key Capabilities Bullet Points */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
            {capabilities.map((cap, i) => {
              const IconComp = cap.icon;
              return (
                <div key={i} className="flex items-start space-x-3 group">
                  <div className={`p-2 bg-slate-900/60 rounded-lg border border-white/5 group-hover:border-indigo-500/20 transition-all duration-300`}>
                    <IconComp className={`w-5 h-5 ${cap.color}`} />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">{cap.title}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{cap.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer copyright */}
          <div className="pt-4 border-t border-white/5 text-xs text-slate-500 leading-relaxed">
            &copy; 2026 Narayana Engineering College (Autonomous)<br />
            Faculty Administration System. All rights reserved.
          </div>
        </div>

        {/* Right column: Glassmorphic login form */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-2xl shadow-2xl space-y-6 relative overflow-hidden transition-all duration-500">
            
            {/* Header branding box */}
            <div className="text-center flex flex-col items-center">
              <div className={`p-3.5 ${roleConfigs[selectedRole].badgeColorClass} rounded-full border mb-4 transition-all duration-300 shadow-sm`}>
                <Shield className="w-6 h-6" />
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedRole}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-1"
                >
                  <h3 className="text-2xl font-bold text-white tracking-tight">
                    {roleConfigs[selectedRole].title}
                  </h3>
                  <p className="text-xs text-slate-400 max-w-[280px] mx-auto leading-relaxed">
                    {roleConfigs[selectedRole].subtitle}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg text-xs font-medium text-center animate-shake">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              
              {/* Role Selection Dropdown */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Role
                </label>
                <div className="relative">
                  <select
                    value={selectedRole}
                    onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                    className={`w-full bg-[#020617]/80 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 ${borderFocusClasses[selectedRole]} appearance-none cursor-pointer transition-all pr-10`}
                  >
                    <option className="bg-[#020617] text-white" value={UserRole.ADMIN}>Admin</option>
                    <option className="bg-[#020617] text-white" value={UserRole.PRINCIPAL}>Principal</option>
                    <option className="bg-[#020617] text-white" value={UserRole.HOD}>HOD</option>
                    <option className="bg-[#020617] text-white" value={UserRole.FACULTY}>Faculty</option>
                    <option className="bg-[#020617] text-white" value={UserRole.STAFF}>Staff</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-slate-400">
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Department Dropdown for HOD with Animation */}
              <AnimatePresence mode="popLayout">
                {selectedRole === UserRole.HOD && (
                  <motion.div
                    key="dept-selector"
                    initial={{ opacity: 0, height: 0, y: -10 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -10 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="space-y-1.5 overflow-hidden"
                  >
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Department / Branch
                    </label>
                    <div className="relative">
                      <select
                        value={selectedDept}
                        onChange={(e) => handleDeptChange(e.target.value)}
                        className={`w-full bg-[#020617]/80 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 ${borderFocusClasses[selectedRole]} appearance-none cursor-pointer transition-all pr-10`}
                      >
                        <option className="bg-[#020617] text-slate-200" value="Computer Science & Engineering (CSE)">Computer Science & Engineering (CSE)</option>
                        <option className="bg-[#020617] text-slate-200" value="Artificial Intelligence & Machine Learning (AI & ML)">Artificial Intelligence & Machine Learning (AI & ML)</option>
                        <option className="bg-[#020617] text-slate-200" value="Data Science (DS)">Data Science (DS)</option>
                        <option className="bg-[#020617] text-slate-200" value="Information Technology (IT)">Information Technology (IT)</option>
                        <option className="bg-[#020617] text-slate-200" value="Electronics & Communication Engineering (ECE)">Electronics & Communication Engineering (ECE)</option>
                        <option className="bg-[#020617] text-slate-200" value="Electrical & Electronics Engineering (EEE)">Electrical & Electronics Engineering (EEE)</option>
                        <option className="bg-[#020617] text-slate-200" value="Mechanical Engineering">Mechanical Engineering</option>
                        <option className="bg-[#020617] text-slate-200" value="Civil Engineering">Civil Engineering</option>
                        <option className="bg-[#020617] text-slate-200" value="MBA">MBA</option>
                        <option className="bg-[#020617] text-slate-200" value="MCA">MCA</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-slate-400">
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email Input Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className={`w-full bg-[#020617]/80 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 ${borderFocusClasses[selectedRole]} transition-all`}
                  />
                </div>
              </div>

              {/* Password Input Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`w-full bg-[#020617]/80 border border-slate-800 rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 ${borderFocusClasses[selectedRole]} transition-all`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me / Forgot Password Links */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className={`w-4 h-4 rounded border-slate-800 bg-[#020617]/80 focus:ring-2 transition-all cursor-pointer ${checkboxAccentClasses[selectedRole]}`}
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError("Password recovery integration is ready. Please contact your system administrator.");
                  }}
                  className={`text-xs hover:underline transition-colors font-medium ${textAccentClasses[selectedRole]}`}
                >
                  Forgot password?
                </button>
              </div>

              {/* Dynamic Sign-In Button */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full bg-gradient-to-r ${roleConfigs[selectedRole].gradientClass} text-white py-3 rounded-xl text-sm font-semibold shadow-lg transition-all flex items-center justify-center space-x-2 border border-white/10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span>{roleConfigs[selectedRole].buttonText}</span>
                    <LogIn className="w-4 h-4 animate-pulse" />
                  </>
                )}
              </button>
            </form>

            {/* Google Identity Integration / Or Divider */}
            <div className="relative flex py-1.5 items-center">
              <div className="flex-grow border-t border-white/5"></div>
              <span className="flex-shrink mx-4 text-slate-500 text-[10px] uppercase font-bold tracking-widest">OR</span>
              <div className="flex-grow border-t border-white/5"></div>
            </div>

            <button
              type="button"
              onClick={() => {
                setError("Google Workspace Federated Identity provider is being initialized. Use credentials for now.");
              }}
              className="w-full bg-[#020617]/40 hover:bg-[#020617]/80 text-white py-2.5 rounded-xl text-xs font-semibold border border-white/5 hover:border-white/10 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              <span>Sign in with Google Workspace</span>
            </button>

            {/* Verification & Trust Badge */}
            <div className="text-center text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
              Secure &bull; Reliable &bull; Intelligent
            </div>
          </div>

          {/* Collapsible Demo Login Credentials Section */}
          <div className="mt-4 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden transition-all duration-300">
            <button
              type="button"
              onClick={() => setIsDemoExpanded(!isDemoExpanded)}
              className="w-full flex items-center justify-between px-5 py-4 text-sm font-semibold text-white hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>Demo Login Credentials</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${isDemoExpanded ? "rotate-180" : ""}`} />
            </button>

            {isDemoExpanded && (
              <div className="px-5 pb-5 pt-1 border-t border-white/5 space-y-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search demo accounts..."
                    value={demoSearch}
                    onChange={(e) => setDemoSearch(e.target.value)}
                    className="w-full bg-[#020617]/60 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
                  />
                </div>

                <div className="overflow-x-auto max-h-60 overflow-y-auto custom-scrollbar rounded-lg border border-white/5">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#020617]/80 border-b border-white/5 text-slate-400 font-semibold">
                        <th className="p-2.5">Name</th>
                        <th className="p-2.5">Role</th>
                        <th className="p-2.5">Dept</th>
                        <th className="p-2.5">Email</th>
                        <th className="p-2.5">Password</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredDemos.length > 0 ? (
                        filteredDemos.map((demo, idx) => (
                          <tr 
                            key={idx} 
                            className="hover:bg-white/5 cursor-pointer text-slate-300 transition-colors"
                            onClick={() => {
                              setEmail(demo.email);
                              setPassword(demo.password);
                              // Determine matching role
                              let targetRole = UserRole.FACULTY;
                              if (demo.role === "Admin") targetRole = UserRole.ADMIN;
                              else if (demo.role === "Principal") targetRole = UserRole.PRINCIPAL;
                              else if (demo.role === "HOD") {
                                targetRole = UserRole.HOD;
                                // set department option
                                const matchingOption = [
                                  "Computer Science & Engineering (CSE)",
                                  "Artificial Intelligence & Machine Learning (AI & ML)",
                                  "Data Science (DS)",
                                  "Information Technology (IT)",
                                  "Electronics & Communication Engineering (ECE)",
                                  "Electrical & Electronics Engineering (EEE)",
                                  "Mechanical Engineering",
                                  "Civil Engineering",
                                  "MBA",
                                  "MCA"
                                ].find(opt => opt.includes(demo.department) || (demo.department.includes("Electrical") && opt.includes("EEE")));
                                if (matchingOption) {
                                  setSelectedDept(matchingOption);
                                }
                              }
                              else if (demo.role === "Staff") targetRole = UserRole.STAFF;
                              setSelectedRole(targetRole);
                            }}
                          >
                            <td className="p-2.5 font-medium text-white whitespace-nowrap">{demo.name}</td>
                            <td className="p-2.5">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase ${
                                demo.role === "Admin" ? "bg-purple-500/10 text-purple-400 border border-purple-500/10" :
                                demo.role === "Principal" ? "bg-blue-500/10 text-blue-400 border border-blue-500/10" :
                                demo.role === "HOD" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/10" :
                                demo.role === "Faculty" ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/10" :
                                "bg-orange-500/10 text-orange-400 border border-orange-500/10"
                              }`}>
                                {demo.role}
                              </span>
                            </td>
                            <td className="p-2.5 max-w-[100px] truncate text-slate-400">{demo.department}</td>
                            <td className="p-2.5 font-mono text-indigo-400">{demo.email}</td>
                            <td className="p-2.5 font-mono text-slate-500">{demo.password}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="p-4 text-center text-slate-500">No matching accounts</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="text-[10px] text-slate-500 italic text-center">
                  Tip: Click any row to automatically pre-fill the form!
                </p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
