/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import LoginForm from "./components/LoginForm";
import DashboardLayout from "./components/DashboardLayout";

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check current session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch("/api/auth/session");
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch (err) {
        console.error("No active session initialized:", err);
      } finally {
        setCheckingSession(false);
      }
    };
    checkSession();
  }, []);

  const handleLoginSuccess = (userData: any, token: string) => {
    // Store token in localStorage for reference if needed, although HttpOnly cookie handles it
    localStorage.setItem("session_token", token);
    setUser(userData);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error(err);
    }
    localStorage.removeItem("session_token");
    setUser(null);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 text-slate-400 font-sans">
        <span className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></span>
        <span className="text-xs tracking-widest uppercase font-semibold">
          Authenticating Institution Portal...
        </span>
      </div>
    );
  }

  return (
    <>
      {user ? (
        <DashboardLayout user={user} onLogout={handleLogout} />
      ) : (
        <LoginForm onLoginSuccess={handleLoginSuccess} />
      )}
    </>
  );
}
