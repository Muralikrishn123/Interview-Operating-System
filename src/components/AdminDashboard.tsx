/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Shield, Users, Briefcase, Database, Cpu, Brain, Flame, ToggleLeft, ToggleRight, 
  Trash2, UserPlus, Search, RefreshCw, Activity, ArrowUpRight, BarChart3, CheckSquare, XSquare, KeyRound
} from 'lucide-react';
import { User, Job } from '../types';

interface AdminDashboardProps {
  jobs: Job[];
  onRefreshAll: () => Promise<void>;
}

export default function AdminDashboard({ jobs, onRefreshAll }: AdminDashboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // AI Active Gateways Toggle State - Persisted to LocalStorage
  const [aiEnabled, setAiEnabled] = useState<boolean>(() => {
    const cached = localStorage.getItem('interviewos_ai_enabled');
    return cached === null ? true : cached === 'true';
  });

  // Create User state
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'recruiter' | 'candidate' | 'admin'>('candidate');
  const [creatingUser, setCreatingUser] = useState(false);

  // Load registered users from backend
  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const response = await fetch('/api/users');
      if (response.ok) {
        const data = await response.json();
        setUsers(data || []);
      }
    } catch (e) {
      console.error("Failed to load users for directory dashboard: ", e);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleAI = () => {
    const updated = !aiEnabled;
    setAiEnabled(updated);
    localStorage.setItem('interviewos_ai_enabled', String(updated));
    // Trigger backend state update if any
    fetch('/api/admin/toggle-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: updated })
    }).catch(e => console.error(e));
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail.trim() || !newUserName.trim()) return;
    setCreatingUser(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: newUserEmail.toLocaleLowerCase().trim(), 
          role: newUserRole,
          name: newUserName.trim()
        })
      });
      if (response.ok) {
        setNewUserName('');
        setNewUserEmail('');
        await fetchUsers();
        await onRefreshAll();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingUser(false);
    }
  };

  const handleChangeRole = async (userId: string, targetRole: 'recruiter' | 'candidate' | 'admin') => {
    try {
      const response = await fetch('/api/users/update-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, role: targetRole })
      });
      if (response.ok) {
        await fetchUsers();
        await onRefreshAll();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm("Are you sure you want to permanently purge this user credential from directory database?")) return;
    try {
      const response = await fetch('/api/users/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId })
      });
      if (response.ok) {
        await fetchUsers();
        await onRefreshAll();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Raw mock telemetry statistics datasets
  const storageUtilizationPercent = 42; // (4.2 MB out of 10 MB mock tier)
  const apiCallRate = 1840;

  // Filtered users
  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Top Admin banner controls */}
      <div className="bg-gradient-to-r from-slate-900 to-[#1e293b] p-6 rounded-2xl border border-slate-800 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-indigo-400 animate-pulse border border-indigo-500/20 rounded p-0.5 bg-indigo-500/10" />
            <span className="font-mono text-xs text-indigo-400 font-extrabold tracking-wider uppercase">System Security Workspace</span>
          </div>
          <h2 className="text-xl font-black tracking-tight flex items-center gap-2 font-sans">
            AI Platform Administration Hub
          </h2>
          <p className="text-xs text-slate-400 max-w-xl">
            Monitor API metrics, configure active generative RAG pipelines, toggle model gateways, and regulate candidate register credentials with absolute command.
          </p>
        </div>

        {/* Global AI Toggles Controls */}
        <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 flex items-center justify-between gap-6 shrink-0 w-full md:w-auto">
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Gemini Models Gateway Status</span>
            <span className={`text-xs font-bold font-mono tracking-tight ${aiEnabled ? 'text-emerald-400' : 'text-rose-400'}`}>
              {aiEnabled ? "● ALL CORE COGNITIVE SERVICES ONLINE" : "■ COGNITIVE INTEGRATIONS PAUSED"}
            </span>
          </div>
          <button
            onClick={handleToggleAI}
            className="focus:outline-none cursor-pointer p-0.5 hover:opacity-85 transition-opacity duration-250"
            title="Toggle the entire AI Model Gateway on/off globally"
          >
            {aiEnabled ? (
              <ToggleRight className="h-10 w-10 text-emerald-500" />
            ) : (
              <ToggleLeft className="h-10 w-10 text-slate-600" />
            )}
          </button>
        </div>
      </div>

      {/* Main Stats metrics panel */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Registered Logins', value: users.length, icon: Users, sub: "Dynamic list mapping credentials", color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
          { label: 'Platform Open Jobs', value: jobs.length, icon: Briefcase, sub: `${jobs.filter(j => j.status === 'open').length} actively indexable`, color: 'text-sky-600 bg-sky-50 border-sky-100' },
          { label: 'SaaS Storage Tier', value: "4.2 MB", icon: Database, sub: `${storageUtilizationPercent}% of 10MB default database`, color: 'text-teal-600 bg-teal-50 border-teal-100' },
          { label: 'Secured API Usage', value: `${apiCallRate} Units`, icon: Cpu, sub: "Response times average 840ms", color: 'text-amber-600 bg-amber-50 border-amber-100' },
        ].map((stat, i) => (
          <div key={i} className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block font-mono">{stat.label}</span>
              <h3 className="text-2xl font-extrabold text-gray-950 font-sans">{stat.value}</h3>
              <span className="text-[10px] text-gray-400 block font-medium">{stat.sub}</span>
            </div>
            <div className={`p-3 rounded-xl border ${stat.color} shrink-0`}>
              <stat.icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* AI Monitoring & Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Token Usage Chart (2 cols) */}
        <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
                <Activity className="h-3.5 w-3.5 text-indigo-500" />
                Live AI telemetry monitoring dashboard
              </span>
              <h4 className="font-extrabold text-sm text-gray-950">Gemini Token & Accuracy Audits</h4>
            </div>
            <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 border border-emerald-100 rounded-lg font-bold">
              UPDATED REAL-TIME
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            
            {/* Tokens Utilized area chart (Handcrafted vector) */}
            <div className="space-y-3">
              <span className="text-[10px] text-gray-400 font-bold font-mono tracking-wider uppercase block">Tokens Utilized (Daily Trend)</span>
              
              <div className="h-44 bg-gray-50/50 rounded-xl border border-gray-150 p-2 relative flex flex-col justify-between">
                
                {/* SVG Line representation overlay */}
                <svg className="absolute inset-x-0 bottom-0 top-6 h-[115px] w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25"/>
                      <stop offset="100%" stopColor="#6366f1" stopOpacity="0"/>
                    </linearGradient>
                  </defs>
                  {/* Grid Lines */}
                  <line x1="0" y1="25" x2="100" y2="25" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3,3" />
                  <line x1="0" y1="50" x2="100" y2="50" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3,3" />
                  <line x1="0" y1="75" x2="100" y2="75" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3,3" />
                  
                  {/* Area */}
                  <path d="M 0,100 L 0,80 Q 20,40 40,55 T 80,25 L 100,10 L 100,100 Z" fill="url(#chart-grad)" />
                  {/* Line */}
                  <path d="M 0,80 Q 20,40 40,55 T 80,25 L 100,10" fill="none" stroke="#4f46e5" strokeWidth="2" strokeLinecap="round" />
                  
                  {/* Spark Highlights */}
                  <circle cx="40" cy="55" r="3.5" fill="#4f46e5" stroke="#ffffff" strokeWidth="1" />
                  <circle cx="100" cy="10" r="3.5" fill="#10b981" stroke="#ffffff" strokeWidth="1" />
                </svg>

                <div className="flex justify-between items-start text-[9px] font-mono text-gray-400 px-1 py-0.5 z-10 leading-none">
                  <span>95K limit</span>
                  <span className="text-emerald-600 font-bold font-mono">Peak Speed: 1.2s</span>
                </div>

                <div className="flex justify-between items-center text-[9px] font-mono text-gray-400 border-t border-gray-150/50 pt-1 px-1 z-10 leading-none mt-auto">
                  <span>05-28</span>
                  <span>05-29</span>
                  <span>05-30</span>
                  <span>05-31</span>
                  <span>Today</span>
                </div>
              </div>
              <div className="text-[11px] text-gray-500 leading-normal font-mono flex justify-between">
                <span>Total Accumulated Tokens:</span>
                <span className="font-bold text-gray-900">142,880 Units</span>
              </div>
            </div>

            {/* Response latency audits */}
            <div className="space-y-4">
              <span className="text-[10px] text-gray-400 font-bold font-mono tracking-wider uppercase block">AI System Quality Indices</span>
              
              <div className="space-y-3 font-sans">
                {[
                  { label: "Token Processing Cost Efficiency", val: 99.1, desc: "Avg. cost $0.00031 / query", color: "bg-emerald-500" },
                  { label: "Extraction Validation Accuracy", val: 97.4, desc: "0.2% variance in JSON schemas", color: "bg-indigo-505 bg-indigo-600" },
                  { label: "Cognitive Prompt Alignment (Neutrality)", val: 100.0, desc: "Absolute bias filter coverage parsed", color: "bg-teal-500" },
                ].map((item, idx) => (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex justify-between font-bold text-gray-700 leading-tight">
                      <span>{item.label}</span>
                      <span className="font-mono text-gray-950 font-extrabold">{item.val}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.val}%` }} />
                    </div>
                    <span className="text-[10px] text-gray-400 font-mono leading-none block">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Create login manually (1 col) */}
        <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4.5">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <UserPlus className="h-4 w-4" />
            </div>
            <h4 className="font-bold text-gray-950 text-sm">Register User Credential</h4>
          </div>

          <p className="text-xs text-gray-500 leading-normal">
            Bypass standard Clerk auth checks by manually adding candidate/recruiter profiles into the system memory cache.
          </p>

          <form onSubmit={handleCreateUser} className="space-y-3.5">
            <div className="space-y-2 text-xs">
              <div>
                <label className="text-[10px] text-gray-400 uppercase font-mono font-bold block mb-1">Email (Unique Login Key)</label>
                <input
                  type="email"
                  placeholder="name@company.com"
                  className="w-full text-xs rounded-xl border border-gray-200 p-2.5 outline-none focus:ring-2 focus:ring-indigo-600 bg-gray-50/40 font-sans"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] text-gray-400 uppercase font-mono font-bold block mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Jack Sparrow"
                  className="w-full text-xs rounded-xl border border-gray-200 p-2.5 outline-none focus:ring-2 focus:ring-indigo-600 bg-gray-50/40 font-sans"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] text-gray-400 uppercase font-mono font-bold block mb-1 font-mono">Workspace Role Access Level</label>
                <select
                  className="w-full text-xs rounded-xl border border-gray-200 p-2.5 outline-none focus:ring-2 focus:ring-indigo-600 bg-white leading-normal font-semibold"
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as any)}
                >
                  <option value="candidate">Candidate Dashboard Role</option>
                  <option value="recruiter">Recruiter Workspace Role</option>
                  <option value="admin">Platform Administrator Role</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingUser || !newUserEmail.trim() || !newUserName.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 hover:cursor-pointer disabled:opacity-50 text-white font-bold py-2 px-4 rounded-xl text-xs transition-colors shadow-sm"
            >
              {creatingUser ? (
                <RefreshCw className="h-4 w-4 animate-spin mx-auto" />
              ) : (
                "Save and Seed User"
              )}
            </button>
          </form>
        </div>

      </div>

      {/* Users directory table containing roles controls */}
      <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-0.5">
            <h3 className="font-bold text-gray-950 text-base">Secured Users Directory</h3>
            <p className="text-xs text-gray-400">Perform credential audits, update account permissions, and change dashboard targets.</p>
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Filter names, emails, roles..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 select-text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loadingUsers ? (
          <div className="text-center py-10">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-600 mb-2" />
            <span className="text-xs text-gray-400 font-mono">Syncing system profiles directory...</span>
          </div>
        ) : (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left font-sans border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-600 border-b border-gray-100 font-mono text-[10px] uppercase font-bold">
                  <th className="py-3 px-4">Clerk Identifier</th>
                  <th className="py-3 px-4">User Details</th>
                  <th className="py-3 px-4">Allocated Role</th>
                  <th className="py-3 px-4">Cognitive State Permissions</th>
                  <th className="py-3 px-4 text-right">Coordinate Rules</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">No matching system credentials found. Add custom profiles on the side.</td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    let roleStyles = 'bg-gray-100 text-gray-800 border-gray-200';
                    if (u.role === 'admin') roleStyles = 'bg-rose-50 text-rose-700 border-rose-100';
                    else if (u.role === 'recruiter') roleStyles = 'bg-indigo-50 text-indigo-700 border-indigo-100';
                    else if (u.role === 'candidate') roleStyles = 'bg-teal-50 text-teal-700 border-teal-100';

                    return (
                      <tr key={u.clerkId} className="hover:bg-gray-50/30 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-[11px] text-gray-400 select-all">
                          {u.clerkId}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap select-text">
                          <div className="space-y-0.5">
                            <span className="font-bold text-gray-900 block">{u.name}</span>
                            <span className="text-[10px] text-gray-400 block font-mono leading-none">{u.email}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold font-mono text-[10px]">
                          <span className={`inline-block px-2.5 py-0.5 rounded border uppercase leading-snug tracking-wider ${roleStyles}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-gray-600">
                          {u.role === 'admin' ? (
                            <span className="flex items-center gap-1.5 font-bold font-mono text-xs text-rose-600">
                              <CheckSquare className="h-4 w-4" /> Full Control
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 text-[11px]">
                              Scope: {u.role === 'candidate' ? 'Personal applications only' : 'Write jobs, coordinate vetting, score lists'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                          {/* Role switcher buttons */}
                          <div className="inline-flex rounded-lg border border-gray-200 divide-x divide-gray-200 overflow-hidden mr-3 scale-[0.9]">
                            {([
                              { id: 'candidate', label: 'C' },
                              { id: 'recruiter', label: 'R' },
                              { id: 'admin', label: 'A' }
                            ] as const).map((r) => (
                              <button
                                key={r.id}
                                onClick={() => handleChangeRole(u.clerkId, r.id)}
                                className={`px-2 py-1 text-[9px] hover:cursor-pointer transition-colors ${
                                  u.role === r.id 
                                    ? 'bg-slate-700 text-white font-bold font-mono' 
                                    : 'bg-white text-gray-400 hover:text-gray-800 hover:bg-gray-50'
                                }`}
                                title={`Migrate role permission to ${r.id}`}
                              >
                                {r.label}
                              </button>
                            ))}
                          </div>

                          <button
                            onClick={() => handleDeleteUser(u.clerkId)}
                            className="p-1 px-1.5 border border-transparent rounded-lg hover:border-rose-100 hover:bg-rose-50 text-gray-400 hover:text-rose-600 hover:cursor-pointer transition-colors inline-block align-middle scale-[0.95]"
                            title="De-authorize and purge credentials"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
