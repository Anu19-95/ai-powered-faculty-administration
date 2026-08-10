import React, { useState, useEffect } from "react";
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Shield, 
  Award, 
  Save, 
  Key, 
  Camera, 
  Briefcase, 
  FileText, 
  CheckCircle,
  Clock,
  Venus,
  Mars,
  Sparkles
} from "lucide-react";

interface ProfileData {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    departmentId?: string;
    departmentName: string;
  };
  profile: {
    id: string;
    designation: string;
    qualification: string;
    specialization: string;
    dateOfJoining: string;
    phone?: string;
    gender?: string;
    experience?: number;
    bio?: string;
    profilePhoto?: string;
    burnoutScore: number;
    attritionRisk: string;
  } | null;
}

interface ProfileManagementProps {
  triggerToast: (msg: string) => void;
  onProfileUpdate?: (name: string) => void;
}

export default function ProfileManagement({ triggerToast, onProfileUpdate }: ProfileManagementProps) {
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("Other");
  const [designation, setDesignation] = useState("");
  const [qualification, setQualification] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [experience, setExperience] = useState(0);
  const [bio, setBio] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  
  // Security form state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/profile");
      if (res.ok) {
        const data: ProfileData = await res.json();
        setProfileData(data);
        
        // Populate inputs
        setName(data.user.name);
        setEmail(data.user.email);
        
        if (data.profile) {
          setPhone(data.profile.phone || "");
          setGender(data.profile.gender || "Other");
          setDesignation(data.profile.designation || "");
          setQualification(data.profile.qualification || "");
          setSpecialization(data.profile.specialization || "");
          setExperience(data.profile.experience || 0);
          setBio(data.profile.bio || "");
          setProfilePhoto(data.profile.profilePhoto || "");
        }
      }
    } catch (err) {
      console.error("Error fetching profile:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name,
      email,
      phone,
      gender,
      designation,
      qualification,
      specialization,
      experience,
      bio,
      profilePhoto
    };

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        triggerToast("Profile details updated successfully!");
        if (onProfileUpdate) {
          onProfileUpdate(name);
        }
        fetchProfile();
      } else {
        const errData = await res.json();
        triggerToast(errData.error || "Failed to update profile.");
      }
    } catch (err) {
      triggerToast("Network error updating profile.");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      triggerToast("Please enter a new password.");
      return;
    }
    if (password !== confirmPassword) {
      triggerToast("Passwords do not match.");
      return;
    }

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      
      if (res.ok) {
        triggerToast("Password successfully changed!");
        setPassword("");
        setConfirmPassword("");
      } else {
        const errData = await res.json();
        triggerToast(errData.error || "Failed to change password.");
      }
    } catch (err) {
      triggerToast("Network error changing password.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 space-x-2 text-slate-400">
        <span className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></span>
        <span className="text-sm font-mono">Synchronizing profile credentials...</span>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="text-center py-20 text-slate-500 font-medium">
        <p>Could not retrieve profile. Please authenticate again.</p>
      </div>
    );
  }

  const { user, profile } = profileData;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      
      {/* Portfolio overview card */}
      <div className="bg-gradient-to-r from-slate-900/60 to-slate-950/40 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-xl shadow-black/25 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
        
        {/* Glow accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        
        {/* Photo Container */}
        <div className="relative group shrink-0">
          <div className="w-24 h-24 rounded-2xl bg-indigo-500/10 border-2 border-indigo-500/20 flex items-center justify-center text-white text-3xl font-bold uppercase overflow-hidden shadow-lg shadow-indigo-500/10">
            {profilePhoto ? (
              <img src={profilePhoto} alt={user.name} className="w-full h-full object-cover referrerPolicy='no-referrer'" />
            ) : (
              <span>{user.name.substring(0, 2)}</span>
            )}
          </div>
          <button 
            type="button"
            onClick={() => {
              const url = window.prompt("Enter mock avatar image URL (or leave blank to reset):", profilePhoto);
              if (url !== null) {
                setProfilePhoto(url);
                triggerToast("Avatar reference staged. Click 'Save Portfolio changes' to commit.");
              }
            }}
            className="absolute -bottom-2 -right-2 p-2 bg-slate-950 border border-white/10 rounded-xl text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Update photo reference"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Portfolio text */}
        <div className="flex-1 text-center md:text-left space-y-2">
          <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
            <h2 className="text-xl font-bold text-white flex items-center justify-center md:justify-start gap-2">
              <span>{user.name}</span>
              <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-[10px] font-bold uppercase tracking-wider">
                {user.role}
              </span>
            </h2>
          </div>

          <p className="text-xs text-slate-400">
            Sector Department: <span className="text-indigo-300 font-semibold">{user.departmentName}</span>
          </p>

          <p className="text-xs text-slate-500 italic max-w-xl">
            {bio || "No portfolio biography staged yet. Use the fields below to customize."}
          </p>

          {profile && (
            <div className="flex flex-wrap gap-4 justify-center md:justify-start pt-2 text-[10px] font-mono text-slate-400">
              <span className="flex items-center space-x-1">
                <Briefcase className="w-3.5 h-3.5" />
                <span>{profile.designation}</span>
              </span>
              <span>•</span>
              <span className="flex items-center space-x-1">
                <Award className="w-3.5 h-3.5" />
                <span>Exp: {profile.experience} Years</span>
              </span>
              <span>•</span>
              <span className="flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Joined: {profile.dateOfJoining}</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Forms Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Profile form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white/5 border border-white/10 p-6 rounded-2xl shadow-xl shadow-black/10 space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-white/5">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-bold text-white">General & Professional Portfolio</h3>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs text-slate-300">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      required
                      value={name} 
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 pl-9 pr-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Email Credentials</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="email" 
                      required
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 pl-9 pr-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Phone Contact</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      value={phone} 
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 pl-9 pr-3 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      placeholder="e.g. +1 555 1234"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Gender Designation</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-200"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Experience (Years)</label>
                  <input 
                    type="number" 
                    value={experience} 
                    onChange={(e) => setExperience(Number(e.target.value))}
                    className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Designation</label>
                  <input 
                    type="text" 
                    value={designation} 
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    placeholder="e.g. Senior Professor"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Highest Qualification</label>
                  <input 
                    type="text" 
                    value={qualification} 
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    placeholder="e.g. PhD Computer Science"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Specialization Track</label>
                  <input 
                    type="text" 
                    value={specialization} 
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    placeholder="e.g. Distributed Systems"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Biography Overview</label>
                <textarea 
                  value={bio} 
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 h-24"
                  placeholder="Share a short bio summarizing your educational approach or research interests..."
                />
              </div>

              <div className="flex items-center justify-end pt-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold rounded-xl text-xs flex items-center space-x-2 transition-all shadow-lg shadow-indigo-500/25"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Portfolio Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Credentials / Password changes */}
        <div className="space-y-6">
          <div className="bg-white/5 border border-white/10 p-6 rounded-2xl shadow-xl shadow-black/10 space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-white/5">
              <Key className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-bold text-white">System Credentials</h3>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4 text-xs text-slate-300">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">New Password</label>
                <input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Confirm Password</label>
                <input 
                  type="password" 
                  value={confirmPassword} 
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full bg-white/5 border border-white/10 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-indigo-500/10 to-indigo-600/15 border border-indigo-500/30 text-indigo-400 hover:text-white hover:bg-indigo-600/30 font-semibold rounded-xl text-xs flex items-center justify-center space-x-2 transition-all"
              >
                <Shield className="w-4 h-4" />
                <span>Rotate Credentials</span>
              </button>
            </form>
          </div>

          {/* Institutional clearance Card */}
          <div className="bg-[#020617]/50 border border-white/10 p-5 rounded-2xl shadow-xl shadow-black/10 space-y-3">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 block">✓ CLEARANCE APPROVED</span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              This node has completed standard encryption Handshakes. Your active role clearance allows you full access to institutional modules.
            </p>
            <div className="pt-2 flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>Security Level: SHA-256</span>
              <span>Ref: {user.id.substring(0, 8)}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
