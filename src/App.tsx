/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Cpu, Users, Briefcase, FileText, Bell, Globe, Sparkles, CheckCircle2, 
  HelpCircle, ShieldCheck, RefreshCcw, LogOut, Terminal, Info, AlertCircle
} from 'lucide-react';

import Logo from './components/Logo';
import AgentLogsTerminal, { AgentLog } from './components/AgentLogsTerminal';
import RecruiterDashboard from './components/RecruiterDashboard';
import CandidatePortal from './components/CandidatePortal';
import AgentArchitectDashboard from './components/AgentArchitectDashboard';
import AdminDashboard from './components/AdminDashboard';
import LoginScreen from './components/LoginScreen';
import { Job, Candidate, Interview, AppNotification, DashboardStats } from './types';

export default function App() {
  // Authentication State
  const [user, setUser] = useState<{ email: string; role: 'recruiter' | 'candidate' | 'admin'; name: string } | null>(() => {
    const cached = localStorage.getItem('interviewos_user');
    return cached ? JSON.parse(cached) : null;
  });

  // Base Collections State Handled dynamically matching server DB
  const [jobs, setJobs] = useState<Job[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [stats, setStats] = useState<DashboardStats>({ totalJobs: 0, totalCandidates: 0, totalInterviews: 0, averageMatchScore: 0 });

  // WebSockets log stream
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [socketStatus, setSocketStatus] = useState<'connected' | 'reconnecting' | 'disconnected'>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);

  // Layout Notifications Dropdown active status
  const [showNotifications, setShowNotifications] = useState(false);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [currentView, setCurrentView] = useState<'workspace' | 'architecture'>('workspace');

  // Initialize data fetch
  const fetchDashboardData = async () => {
    try {
      const response = await fetch('/api/dashboard');
      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs || []);
        setCandidates(data.candidates || []);
        setInterviews(data.interviews || []);
        setNotifications(data.notifications || []);
        setStats(data.stats || { totalJobs: 0, totalCandidates: 0, totalInterviews: 0, averageMatchScore: 0 });
      }
    } catch (e) {
      console.error("Failed to load initial recruitment dossier: ", e);
    } finally {
      setIsLoadingDashboard(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Set up WebSocket Connection over port 3000
  useEffect(() => {
    function connectWS() {
      // Build protocol specific websocket path (mapping secure or standard ws)
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      
      console.log(`Synchronizing WebSockets over ${wsUrl}`);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setSocketStatus('connected');
        console.log('Real-Time WebSockets protocol bound successfully.');
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const { type, data } = payload;
          
          if (type === "SYSTEM_CONNECT") {
            setSocketStatus('connected');
          } else if (type === "AGENT_LOG") {
            setLogs(prev => [...prev, data]);
          } else if (type === "NOTIFICATION") {
            setNotifications(prev => [data, ...prev]);
            fetchDashboardData(); // Refresher metrics on active alert trigger
          } else if (type === "STATS") {
            setStats(data);
          } else if (type === "JOBS_UPDATE") {
            setJobs(data);
          } else if (type === "CANDIDATES_UPDATE") {
            setCandidates(data);
            fetchDashboardData();
          } else if (type === "INTERVIEWS_UPDATE") {
            setInterviews(data);
          }
        } catch (e) {
          console.error("Failed parsing real-time frame event: ", e);
        }
      };

      ws.onerror = (e) => {
        console.error("WS Link exception detected:", e);
        setSocketStatus('disconnected');
      };

      ws.onclose = () => {
        setSocketStatus('reconnecting');
        // Attempt reconnection threshold after 4 seconds
        setTimeout(() => connectWS(), 4000);
      };
    }

    connectWS();

    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('interviewos_user');
  };

  // --- Core API Handlers Proxy ---
  const handleUploadJob = async (text: string) => {
    const response = await fetch('/api/upload-job', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requirementsText: text })
    });
    if (!response.ok) {
      throw new Error("JD Parser compilation error.");
    }
    await fetchDashboardData();
  };

  const handleUploadResume = async (name: string, email: string, text: string) => {
    const response = await fetch('/api/upload-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, resumeText: text })
    });
    if (!response.ok) {
      throw new Error("Resume profiling pipeline failed.");
    }
    await fetchDashboardData();
  };

  const handleTriggerMatch = async (jobId: string, candidateId: string) => {
    const response = await fetch('/api/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId, candidateId })
    });
    if (!response.ok) {
      throw new Error("Match evaluation error.");
    }
    await fetchDashboardData();
  };

  const handleGenerateInterview = async (jobId: string, candidateId: string, difficulty: 'easy' | 'medium' | 'hard') => {
    const response = await fetch('/api/generate-interview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidateId, jobId, difficulty })
    });
    if (!response.ok) {
      throw new Error("Interview Agent setup error.");
    }
    await fetchDashboardData();
  };

  const handleSubmitInterviewAnswers = async (interviewId: string, responsesArray: string[]) => {
    const response = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ interviewId, responses: responsesArray })
    });
    if (!response.ok) {
      throw new Error("Evaluation Agent scoring exception.");
    }
    await fetchDashboardData();
  };

  const handleUpdateCandidateStatus = async (candidateId: string, status: 'pending' | 'matched' | 'interviewing' | 'evaluated' | 'rejected' | 'offered') => {
    const response = await fetch('/api/candidates/update-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidateId, status })
    });
    if (!response.ok) {
      throw new Error("Unable to update candidate status");
    }
    await fetchDashboardData();
  };

  const handleResetDatabase = async () => {
    try {
      const response = await fetch('/api/db/reset', { method: 'POST' });
      if (response.ok) {
        localStorage.removeItem('interviewos_user');
        // Reset user to the default Sarah Jenkins Recruiter immediately
        setUser({ email: 'recruiter@platform.com', role: 'recruiter', name: 'Sarah Jenkins (Recruiter)' });
        await fetchDashboardData();
      }
    } catch (e) {
      console.error("Failed to clear simulated database: ", e);
    }
  };

  const readAllNotifications = async () => {
    try {
      await fetch('/api/notifications/read', { method: 'POST' });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  // Find active candidates profiles mirroring role logins
  const activeCandidateProfile = user?.role === 'candidate' 
    ? candidates.find(c => c.email.toLowerCase() === user.email.toLowerCase()) || null
    : null;

  if (!user) {
    return (
      <LoginScreen
        onLoginSuccess={(loggedUser) => {
          setUser(loggedUser);
          localStorage.setItem('interviewos_user', JSON.stringify(loggedUser));
          fetchDashboardData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFBFF] text-gray-800 antialiased flex flex-col font-sans select-none">

      {/* Main master visual Header */}
      <header className="bg-white border-b border-gray-150 py-4 px-6 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <Logo />

          {/* View Switcher Controls */}
          <div className="flex items-center bg-gray-100/95 p-1 rounded-xl border border-gray-150 text-xs font-semibold gap-1 shrink-0">
            <button
              onClick={() => setCurrentView('workspace')}
              className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all hover:cursor-pointer ${
                currentView === 'workspace' 
                  ? 'bg-white shadow-sm text-indigo-750 font-bold border border-gray-150/40' 
                  : 'text-gray-500 hover:text-indigo-650'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Interactive Workspace</span>
            </button>
            <button
              onClick={() => setCurrentView('architecture')}
              className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all hover:cursor-pointer ${
                currentView === 'architecture' 
                  ? 'bg-white shadow-sm text-indigo-750 font-bold border border-gray-150/40' 
                  : 'text-gray-500 hover:text-indigo-650'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>AI Architecture & RAG Playground</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            
            {/* Real-time websockets status banner */}
            <div id="ws-status" className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono leading-none ${
              socketStatus === 'connected' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
              socketStatus === 'reconnecting' ? 'bg-amber-50 text-amber-700 border-amber-100 animate-pulse' :
              'bg-gray-50 text-gray-500 border-gray-200'
            }`}>
              <Globe className="h-3 w-3" />
              <span className="capitalize font-semibold">{socketStatus}</span>
            </div>

            {/* Notifications Alert Dropdown trigger */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 hover:cursor-pointer transition-colors relative"
              >
                <Bell className="h-4.5 w-4.5 text-gray-600" />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 animate-pulse border border-white" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2.5 w-80 rounded-2xl bg-white border border-gray-150 shadow-xl overflow-hidden py-2 z-50">
                  <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                    <span className="font-bold text-xs text-gray-800">Coordinator Alerts</span>
                    <button
                      onClick={readAllNotifications}
                      className="text-[10px] text-indigo-600 font-semibold hover:underline hover:cursor-pointer"
                    >
                      Clear All Messages
                    </button>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-gray-50">
                    {notifications.length === 0 ? (
                      <p className="text-center py-6 text-gray-400 text-xs italic">No alerts logged in directory.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`p-3 text-[11px] leading-snug space-y-1 ${n.read ? 'bg-white/50' : 'bg-indigo-50/20'}`}>
                          <p className="text-gray-700">{n.message}</p>
                          <span className="text-[9px] text-gray-400 block font-mono">
                            {new Date(n.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Active profile name card display */}
            <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
              <div className="text-right">
                <span className="text-xs font-bold text-gray-800 block text-right">{user.name}</span>
                <span className="text-[10px] text-gray-400 font-mono text-[9px] uppercase leading-none block text-right">
                  {user.role} workspace
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="p-1 px-1.5 border border-transparent rounded hover:bg-rose-50 hover:text-rose-600 hover:cursor-pointer text-gray-400 transition-colors"
                title="Sign out profile"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        
        {isLoadingDashboard ? (
          <div className="text-center py-20 space-y-4">
            <RefreshCcw className="h-10 w-10 animate-spin text-indigo-600 mx-auto" />
            <p className="text-xs text-gray-500 font-mono uppercase">Retrieving secure candidate ledger databases...</p>
          </div>
        ) : currentView === 'architecture' ? (
          <AgentArchitectDashboard
            jobs={jobs}
            candidates={candidates}
            interviews={interviews}
            onTriggerMatch={handleTriggerMatch}
          />
        ) : user?.role === 'admin' ? (
          
          /* VIEW 3: SYSTEM ADMINISTRATOR WORKSPACE */
          <div className="space-y-6">
            <AdminDashboard
              jobs={jobs}
              onRefreshAll={fetchDashboardData}
            />
          </div>

        ) : user?.role === 'recruiter' ? (
          
          /* VIEW 1: RECRUITER EXECUTIVE ROADMAPS & SIM MATCHING */
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-sky-50/70 p-5 shadow-sm">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-indigo-700">
                    <Sparkles className="h-4.5 w-4.5 animate-pulse" />
                    <span className="text-xs font-bold font-mono tracking-wider uppercase">Active Agentic Strategy</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-gray-900 leading-snug">Coordinator Agent Command Hub</h3>
                  <p className="text-xs text-gray-500 leading-normal max-w-xl">
                    Sarah Jenkins workspace. Coordinate JD Extractions, build custom interview questions, evaluate transcribing scorecard assessments, and clear biases inside seconds.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs bg-indigo-650 text-indigo-700 border border-indigo-200 px-3.5 py-2 rounded-xl">
                  <Info className="h-4 w-4 text-indigo-600" />
                  <span className="font-semibold font-sans">Role base layout applied</span>
                </div>
              </div>
            </div>

            <RecruiterDashboard
              jobs={jobs}
              candidates={candidates}
              interviews={interviews}
              stats={stats}
              onUploadJob={handleUploadJob}
              onUploadResume={handleUploadResume}
              onTriggerMatch={handleTriggerMatch}
              onGenerateInterview={handleGenerateInterview}
              onUpdateCandidateStatus={handleUpdateCandidateStatus}
            />
          </div>

        ) : (

          /* VIEW 2: INDIVIDUAL CANDIDATE MOCK VETTING INTERFACES */
          <div className="space-y-6">
            <div className="rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-emerald-50/70 p-5 shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-teal-700">
                  <Sparkles className="h-4.5 w-4.5 animate-pulse text-teal-600" />
                  <span className="text-xs font-bold font-mono tracking-wider uppercase">Mock Assessment Portal</span>
                </div>
                <h3 className="text-lg font-extrabold text-gray-900 leading-snug">Autonomous Candidate Vetting Workbench</h3>
                <p className="text-xs text-gray-500 leading-normal max-w-xl">
                  Log in as Alice Vance or Bob Carter to solve challenges customized based on profile gaps. Check overall fit metrics and get evaluated results instantly.
                </p>
              </div>
            </div>

            <CandidatePortal
              candidate={activeCandidateProfile}
              activeJobs={jobs}
              interviews={interviews}
              onSubmitInterview={handleSubmitInterviewAnswers}
              onUploadResume={handleUploadResume}
              onTriggerMatch={handleTriggerMatch}
              onGenerateInterview={handleGenerateInterview}
              userEmail={user?.email || 'newcandidate@platform.com'}
              userName={user?.name || ''}
            />
          </div>

        )}

        {/* Dynamic Multi-Agent Logging Terminal Console (Fixed Foot-panel on both views) */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-emerald-500" />
            <h4 className="text-xs font-bold text-gray-900 uppercase font-mono">Agent Communication Telemetry Log Stream</h4>
          </div>
          <AgentLogsTerminal logs={logs} />
        </div>

      </main>

      {/* Aesthetic Footer */}
      <footer className="bg-white border-t border-gray-150 py-5 px-6 shrink-0 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>InterviewOS operates strictly inside bias-free algorithmic criteria guidelines.</span>
          </div>
          <p>© 2026 InterviewOS Platform. Generated on Gemini 3.5 AI Core.</p>
        </div>
      </footer>

    </div>
  );
}
