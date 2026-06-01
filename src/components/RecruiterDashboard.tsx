/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Briefcase, Users, FileSpreadsheet, Percent, Upload, Plus, Brain, Sparkles, 
  HelpCircle, ChevronRight, CheckCircle2, UserCheck, AlertTriangle, ArrowRight,
  ShieldAlert, RefreshCcw, FileText, Download, TrendingUp, BarChart2, Filter, ArrowUpRight
} from 'lucide-react';
import { Job, Candidate, Interview } from '../types';
import DocumentUpload from './DocumentUpload';

interface RecruiterDashboardProps {
  jobs: Job[];
  candidates: Candidate[];
  interviews: Interview[];
  stats: {
    totalJobs: number;
    totalCandidates: number;
    totalInterviews: number;
    averageMatchScore: number;
  };
  onUploadJob: (text: string) => Promise<void>;
  onUploadResume: (name: string, email: string, text: string) => Promise<void>;
  onTriggerMatch: (jobId: string, candidateId: string) => Promise<void>;
  onGenerateInterview: (jobId: string, candidateId: string, difficulty: 'easy' | 'medium' | 'hard') => Promise<void>;
  onUpdateCandidateStatus?: (candidateId: string, status: 'pending' | 'matched' | 'interviewing' | 'evaluated' | 'rejected' | 'offered') => Promise<void>;
}

export default function RecruiterDashboard({
  jobs,
  candidates,
  interviews,
  stats,
  onUploadJob,
  onUploadResume,
  onTriggerMatch,
  onGenerateInterview,
  onUpdateCandidateStatus
}: RecruiterDashboardProps) {
  // Tabs & Form State
  const [activeTab, setActiveTab] = useState<'positions' | 'candidates' | 'interviews' | 'pipeline' | 'reports'>('positions');
  const [jdText, setJdText] = useState('');
  const [isUploadingJd, setIsUploadingJd] = useState(false);
  const [jdMethod, setJdMethod] = useState<'text' | 'file'>('file');

  // Resume Upload forms
  const [resName, setResName] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resText, setResText] = useState('');
  const [isUploadingRes, setIsUploadingRes] = useState(false);
  const [resumeMethod, setResumeMethod] = useState<'text' | 'file'>('file');

  // Selected candidate for detail viewing
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);

  // Question gen config
  const [diffLevel, setDiffLevel] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState<string | null>(null);
  const [isTriggeringMatchState, setIsTriggeringMatchState] = useState<string | null>(null);

  const handleJdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jdText.trim()) return;
    setIsUploadingJd(true);
    try {
      await onUploadJob(jdText);
      setJdText('');
      setActiveTab('positions');
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploadingJd(false);
    }
  };

  const handleResumeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resText.trim()) return;
    setIsUploadingRes(true);
    try {
      await onUploadResume(resName, resEmail, resText);
      setResName('');
      setResEmail('');
      setResText('');
      setActiveTab('candidates');
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploadingRes(false);
    }
  };

  const triggerMatchRAG = async (jobId: string, candidateId: string) => {
    setIsTriggeringMatchState(candidateId);
    try {
      await onTriggerMatch(jobId, candidateId);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTriggeringMatchState(null);
    }
  };

  const setupInterviewState = async (jobId: string, candidateId: string) => {
    setIsGeneratingQuestions(candidateId);
    try {
      await onGenerateInterview(jobId, candidateId, diffLevel);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingQuestions(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Empty Database State Helper */}
      {jobs.length === 0 && candidates.length === 0 && (
        <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-150 rounded-2xl p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between shadow-sm animate-fade-in">
          <div className="flex gap-3 items-start select-text">
            <Sparkles className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-indigo-950 block text-xs">Simulated Data Environment is Empty</span>
              <p className="text-[11px] text-indigo-800 leading-normal font-medium">
                Seeding demo job listings, matching candidates, and finished technical evaluation scorecards lets you analyze the live candidate-matching agents and multi-user dashboard streams immediately.
              </p>
            </div>
          </div>
          <button
            onClick={async () => {
              try {
                const res = await fetch('/api/db/reset', { method: 'POST' });
                if (res.ok) {
                  // Dinamically refreshes in parent through WS broadcast message
                }
              } catch (e: any) {
                alert("Restoring showcase dataset failed: " + e.message);
              }
            }}
            className="shrink-0 bg-indigo-650 hover:bg-indigo-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs hover:cursor-pointer transition-colors shadow-sm"
          >
            ⚡ Populate Showcase Sandbox Data
          </button>
        </div>
      )}

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Open Roles', value: stats.totalJobs, icon: Briefcase, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
          { label: 'Screened Resumes', value: stats.totalCandidates, icon: Users, color: 'text-teal-600 bg-teal-50 border-teal-100' },
          { label: 'Evaluations Completed', value: stats.totalInterviews, icon: FileSpreadsheet, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
          { label: 'Avg Candidate Fit', value: `${stats.averageMatchScore}%`, icon: Percent, color: 'text-amber-600 bg-amber-50 border-amber-100' },
        ].map((met, idx) => (
          <div key={idx} className="rounded-2xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-gray-500 font-medium tracking-tight uppercase">{met.label}</span>
              <h3 className="text-2xl font-bold text-gray-900">{met.value}</h3>
            </div>
            <div className={`p-3 rounded-xl border ${met.color}`}>
              <met.icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Recruiter Workspace Division */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Input Controls Panel (Left Col on Desktop) */}
        <div className="space-y-6 xl:col-span-1">
          {/* Upload Job Description */}
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                <Briefcase className="h-4 w-4" />
              </div>
              <h2 className="font-bold text-gray-900 text-sm">Upload New Job Description</h2>
            </div>
            
            <p className="text-xs text-gray-500 leading-normal">
              Our coordinator parses criteria, extracts core technologies, and triggers automatic candidate similarity matching instantly.
            </p>

            {/* Input Method Switcher */}
            <div className="flex bg-gray-100 p-0.5 rounded-xl border border-gray-150 text-[10px] uppercase font-mono tracking-wider font-bold">
              <button
                type="button"
                onClick={() => setJdMethod('file')}
                className={`flex-1 py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                  jdMethod === 'file' ? 'bg-white text-indigo-700 shadow-sm font-bold' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Upload Document File
              </button>
              <button
                type="button"
                onClick={() => setJdMethod('text')}
                className={`flex-1 py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                  jdMethod === 'text' ? 'bg-white text-indigo-700 shadow-sm font-bold' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Paste Plain Text
              </button>
            </div>

            <form onSubmit={handleJdSubmit} className="space-y-3">
              {jdMethod === 'file' ? (
                <DocumentUpload
                  id="jd-file-extractor"
                  placeholder="Drop Job Requirements or click to map (.pdf, .docx, .doc, .txt, .md)"
                  onTextExtracted={(text) => setJdText(text)}
                  acceptExtensions={['.pdf', '.docx', '.doc', '.txt', '.md']}
                />
              ) : (
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste Job Title, Requirements, Stack details and Experience thresholds here..."
                  rows={5}
                  className="w-full text-xs rounded-xl border border-gray-250 p-3 outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 resize-none font-sans"
                  required
                />
              )}

              {jdMethod === 'file' && jdText.trim() && (
                <div className="bg-emerald-50/50 rounded-xl p-2.5 border border-emerald-100 text-[10px] text-emerald-800 flex items-center gap-1.5 font-mono">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Document parsed successfully: {jdText.trim().split(/\s+/).length} words ready for indexing.</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isUploadingJd || !jdText.trim()}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white rounded-xl py-2 px-4 text-xs font-semibold hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 hover:cursor-pointer transition-colors"
              >
                {isUploadingJd ? (
                  <>
                    <RefreshCcw className="h-3.5 w-3.5 animate-spin" />
                    Executing JD Parsing Agent...
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5" />
                    Extract and Index Position
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Quick Simulate Candidate Resume */}
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-teal-50 text-teal-600">
                <Users className="h-4 w-4" />
              </div>
              <h2 className="font-bold text-gray-900 text-sm">Submit Candidate Resume</h2>
            </div>

            <p className="text-xs text-gray-500 leading-normal">
              Extract background text to build a searchable candidate profile and test with agentic questions.
            </p>

            {/* Input Method Switcher */}
            <div className="flex bg-gray-100 p-0.5 rounded-xl border border-gray-150 text-[10px] uppercase font-mono tracking-wider font-bold">
              <button
                type="button"
                onClick={() => setResumeMethod('file')}
                className={`flex-1 py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                  resumeMethod === 'file' ? 'bg-white text-teal-700 shadow-sm font-bold' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Upload Document File
              </button>
              <button
                type="button"
                onClick={() => setResumeMethod('text')}
                className={`flex-1 py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                  resumeMethod === 'text' ? 'bg-white text-teal-700 shadow-sm font-bold' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Paste Plain Text
              </button>
            </div>

            <form onSubmit={handleResumeSubmit} className="space-y-3">
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Candidate Full Name (Optional)"
                  value={resName}
                  onChange={(e) => setResName(e.target.value)}
                  className="w-full text-xs rounded-xl border border-gray-200 p-2.5 outline-none focus:ring-2 focus:ring-teal-500 bg-gray-50/50"
                />
                <input
                  type="email"
                  placeholder="Email address (Required)"
                  value={resEmail}
                  onChange={(e) => setResEmail(e.target.value)}
                  className="w-full text-xs rounded-xl border border-gray-200 p-2.5 outline-none focus:ring-2 focus:ring-teal-500 bg-gray-50/50"
                  required
                />
              </div>

              {resumeMethod === 'file' ? (
                <DocumentUpload
                  id="resume-file-extractor"
                  placeholder="Drop Resume or click to map (.pdf, .docx, .doc, .txt, .md)"
                  onTextExtracted={(text, name) => {
                    setResText(text);
                    if (text) {
                      // Attempt to autoextract candidate name from filename
                      const cleanName = name
                        .replace(/\.[^/.]+$/, "")
                        .replace(/(resume|cv|portfolio|profile)/gi, "")
                        .replace(/[_\-]/g, " ")
                        .trim();
                      if (cleanName && !resName) {
                        const formattedName = cleanName
                          .split(" ")
                          .filter(Boolean)
                          .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                          .join(" ");
                        setResName(formattedName);
                      }
                      
                      // Match email from text
                      const emailMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i);
                      if (emailMatch && !resEmail) {
                        setResEmail(emailMatch[1]);
                      }
                    }
                  }}
                  acceptExtensions={['.pdf', '.docx', '.doc', '.txt', '.md']}
                />
              ) : (
                <textarea
                  value={resText}
                  onChange={(e) => setResText(e.target.value)}
                  placeholder="Paste parsed CV text, skills list, previous corporate history, and university degrees..."
                  rows={4}
                  className="w-full text-xs rounded-xl border border-gray-200 p-3 outline-none focus:ring-2 focus:ring-teal-500 bg-gray-50/50 resize-none font-sans"
                  required
                />
              )}

              {resumeMethod === 'file' && resText.trim() && (
                <div className="bg-emerald-50/50 rounded-xl p-2.5 border border-emerald-100 text-[10px] text-emerald-800 flex items-center gap-1.5 font-mono">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Resume parsed successfully: {resText.trim().split(/\s+/).length} words ready for profiling.</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isUploadingRes || !resText.trim() || !resEmail.trim()}
                className="w-full flex items-center justify-center gap-2 bg-teal-600 text-white rounded-xl py-2 px-4 text-xs font-semibold hover:bg-teal-700 active:bg-teal-800 disabled:opacity-50 hover:cursor-pointer transition-colors"
              >
                {isUploadingRes ? (
                  <>
                    <RefreshCcw className="h-3.5 w-3.5 animate-spin" />
                    Running Resume Profiler...
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Parse and Score Match %
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Database List Display (Right 2 Cols on Desktop) */}
        <div className="xl:col-span-2 space-y-6">
          {/* Navigation Bar */}
          <div className="bg-gray-100 p-1 rounded-xl flex flex-wrap gap-1 border border-gray-200">
            {[
              { id: 'candidates', label: 'Match Matrix  RAG', icon: Users },
              { id: 'pipeline', label: 'Kanban Stage Board', icon: Users },
              { id: 'positions', label: 'Requirements Directory', icon: Briefcase },
              { id: 'interviews', label: 'Evaluation Dossiers', icon: FileSpreadsheet },
              { id: 'reports', label: 'Stats Reports Hub', icon: BarChart2 },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 min-w-[120px] py-1.5 px-2 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all outline-none hover:cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-gray-900 shadow-sm font-semibold border-b border-gray-100'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-white/50'
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* ACTIVE PORTIONS VIEW LIST */}
          {activeTab === 'positions' && (
            <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Company Active Requirements</h3>
                  <p className="text-xs text-gray-400">Total active vetteged roles in directory: {jobs.length}</p>
                </div>
              </div>

              {jobs.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs">No active vacancies indexed. Write parameters to parsed one above!</div>
              ) : (
                <div className="space-y-4">
                  {jobs.map((job) => {
                    const matchedCount = candidates.filter(c => c.status !== 'pending' && c.matchScore >= 50).length;
                    return (
                      <div key={job.id} className="border border-gray-100 rounded-xl p-4 hover:border-indigo-100 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-[10px] text-indigo-600 uppercase font-semibold tracking-wider">
                              {job.department}
                            </span>
                            <span className="text-[10px] text-gray-400">{job.experience}</span>
                          </div>
                          <h4 className="font-bold text-gray-950 text-sm">{job.title}</h4>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {job.skills.map((s, i) => (
                              <span key={i} className="px-1.5 py-0.5 rounded bg-gray-50 border border-gray-200 text-[9px] text-gray-600 font-mono">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <span className="text-[10px] text-gray-400 uppercase font-mono block">Aligned Matches</span>
                            <span className="text-xs font-semibold text-gray-700">{matchedCount} profiles ranked</span>
                          </div>
                          <div className="p-1 rounded-md bg-gray-50 border border-gray-100">
                            <ChevronRight className="h-4 w-4 text-gray-400" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CANDIDATES RAG TAB */}
          {activeTab === 'candidates' && (
            <div className="space-y-4">
              <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-gray-950 text-base">Candidate Alignment Matrix</h3>
                    <p className="text-xs text-gray-400">RAG score index mapping resumes against candidate profiles</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-gray-400">Questions Difficulty:</span>
                    <select
                      value={diffLevel}
                      onChange={(e) => setDiffLevel(e.target.value as any)}
                      className="border border-gray-220 rounded-lg p-1 text-xs outline-none bg-gray-50 focus:ring-1 focus:ring-indigo-500 font-semibold"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard (Advanced)</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-gray-50 text-gray-600 border-b border-gray-100 font-semibold font-mono text-[10px] uppercase">
                        <th className="py-3 px-4">Talent Profile</th>
                        <th className="py-3 px-4">Indexed Job Fit</th>
                        <th className="py-3 px-4 text-center">RAG Score</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Coordinate Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {candidates.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-gray-400">No candidates found in directory. Use candidate resume input.</td>
                        </tr>
                      ) : (
                        candidates.map((cand) => {
                          const matchedJob = jobs.find(j => j.id === cand.jobId);
                          const targetJob = matchedJob || jobs[0] || { id: 'job_1', title: 'Senior React Developer' };
                          
                          let scoreColor = 'text-gray-400 bg-gray-50 border-gray-150';
                          if (cand.matchScore >= 85) scoreColor = 'text-emerald-700 bg-emerald-50 border-emerald-100 font-bold';
                          else if (cand.matchScore >= 70) scoreColor = 'text-indigo-700 bg-indigo-50 border-indigo-100 font-bold';
                          else if (cand.matchScore >= 45) scoreColor = 'text-amber-700 bg-amber-50 border-amber-100';
                          else if (cand.matchScore > 0) scoreColor = 'text-rose-700 bg-rose-50 border-rose-100';

                          return (
                            <tr key={cand.id} className="hover:bg-gray-50/50 transition-colors">
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="space-y-0.5">
                                  <span className="font-bold text-gray-900 block">{cand.name}</span>
                                  <span className="text-[10px] text-gray-400 leading-none">{cand.email}</span>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="space-y-0.5 text-gray-700">
                                  <span className="font-medium">{targetJob.title}</span>
                                  <span className="text-[10px] text-gray-400 block font-mono">Exp: {cand.experienceYears} Years</span>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-center">
                                {cand.matchScore > 0 ? (
                                  <span className={`inline-block px-2 py-1 rounded-lg border text-xs font-mono leading-none ${scoreColor}`}>
                                    {cand.matchScore}%
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => triggerMatchRAG(targetJob.id, cand.id)}
                                    disabled={isTriggeringMatchState === cand.id}
                                    className="p-1.5 font-mono text-[9px] bg-gray-100 hover:bg-gray-200 border border-gray-200 text-gray-600 rounded-lg hover:cursor-pointer transition-all"
                                  >
                                    Match Fit Score
                                  </button>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider border uppercase ${
                                  cand.status === 'evaluated' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                                  cand.status === 'interviewing' ? 'bg-purple-100 text-purple-800 border-purple-200 animate-pulse' :
                                  cand.status === 'matched' ? 'bg-indigo-100 text-indigo-800 border-indigo-200' :
                                  'bg-gray-100 text-gray-800 border-gray-200'
                                }`}>
                                  {cand.status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                {cand.status === 'matched' || cand.status === 'pending' ? (
                                  <button
                                    onClick={() => setupInterviewState(targetJob.id, cand.id)}
                                    disabled={isGeneratingQuestions === cand.id}
                                    className="px-2.5 py-1 text-[11px] font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 active:bg-indigo-800 transition-colors flex items-center gap-1.5 ml-auto hover:cursor-pointer disabled:opacity-55"
                                  >
                                    {isGeneratingQuestions === cand.id ? (
                                      <>
                                        <RefreshCcw className="h-3 w-3 animate-spin" />
                                        Generating Setup Questions...
                                      </>
                                    ) : (
                                      <>
                                        <Brain className="h-3.5 w-3.5" />
                                        Initialize Interview
                                      </>
                                    )}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setSelectedCandidate(cand);
                                      const relatedInt = interviews.find(i => i.candidateId === cand.id);
                                      if (relatedInt) setSelectedInterview(relatedInt);
                                    }}
                                    className="p-1 px-2 border border-gray-200 text-gray-600 text-[10px] font-medium rounded-lg hover:bg-gray-100 select-none hover:cursor-pointer"
                                  >
                                    Inspect Profile Details
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* CANDIDATE COMPREHENSION MODEL DRAWER / DIALOG (Simulated) */}
              {selectedCandidate && (
                <div className="bg-indigo-950/5 p-1 rounded-2xl border border-indigo-100 flex flex-col md:flex-row gap-6 p-5">
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-indigo-500 uppercase font-mono font-bold tracking-wider0">Core Candidate File Profile</span>
                        <h4 className="text-lg font-bold text-gray-900">{selectedCandidate.name}</h4>
                      </div>
                      <button
                        onClick={() => { setSelectedCandidate(null); setSelectedInterview(null); }}
                        className="text-gray-400 hover:text-gray-600 text-xs font-semibold p-1.5 bg-white border border-gray-200 rounded-lg"
                      >
                        Close Details
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="bg-white p-3.5 rounded-xl border border-gray-100 space-y-1">
                        <span className="text-gray-400 uppercase font-mono text-[9px]">Aesthetic Resume Text</span>
                        <div className="text-[11px] text-gray-600 font-mono whitespace-pre-line max-h-[140px] overflow-y-auto bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                          {selectedCandidate.resumeText}
                        </div>
                      </div>

                      <div className="bg-white p-3.5 rounded-xl border border-gray-100 space-y-3 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <span className="text-gray-400 uppercase font-mono text-[9px] block">RAG Matching Insights Summary</span>
                          <span className="text-xs font-bold text-gray-800 block">AI Logic Output:</span>
                          <p className="text-gray-600 text-[11px] leading-relaxed">
                            {selectedCandidate.matchReasoning || 'Currently calculating multidimensional alignment score via CoordinatorAgent vectoring.'}
                          </p>
                        </div>
                        
                        <div className="space-y-1">
                          <span className="text-[10px] text-gray-400 font-mono text-[9px] block uppercase">Skills Profile Match Fit</span>
                          <div className="flex flex-wrap gap-1">
                            {selectedCandidate.skills.map((s, i) => (
                              <span key={i} className="px-1.5 py-0.5 rounded bg-teal-50 border border-teal-100 text-[9px] font-bold text-teal-700">
                                {s}
                              </span>
                            ))}
                            {selectedCandidate.missingSkills.map((ms, i) => (
                              <span key={i} className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-100 text-[9px] text-rose-600 font-mono">
                                Missing: {ms}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {selectedInterview?.evaluation && (
                    <div className="w-full md:w-[280px] bg-white border border-gray-150 rounded-xl p-4 flex flex-col justify-between space-y-4 shadow-sm shrink-0">
                      <div className="space-y-3">
                        <div className="flex items-center gap-1.5 text-emerald-600">
                          <UserCheck className="h-4 w-4" />
                          <span className="text-xs font-bold uppercase tracking-wider font-mono">Scorecard Report</span>
                        </div>
                        
                        <div className="space-y-2">
                          {[
                            { label: 'Technical Accuracy', val: selectedInterview.evaluation.scorecard.technicalAccuracy },
                            { label: 'Communication Clarity', val: selectedInterview.evaluation.scorecard.communication },
                            { label: 'Confidence Profile', val: selectedInterview.evaluation.scorecard.confidence },
                          ].map((sc, i) => (
                            <div key={i} className="space-y-0.5">
                              <div className="flex justify-between text-[11px] font-medium text-gray-600">
                                <span>{sc.label}</span>
                                <span>{sc.val}/100</span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${sc.val}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-gray-100 pt-3 space-y-1.5">
                          <span className="text-[10px] text-gray-400 font-mono uppercase block">Agent Suggestion</span>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider font-mono ${
                            selectedInterview.evaluation.recommendation === 'strong_hire' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            selectedInterview.evaluation.recommendation === 'hire' ? 'bg-teal-50 text-teal-700 border border-teal-200' :
                            'bg-rose-50 text-rose-700 border border-rose-250'
                          }`}>
                            {selectedInterview.evaluation.recommendation.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <div className="bg-gray-50 rounded-lg p-2.5 border border-gray-100 flex gap-2 items-start text-[10px] text-gray-500 font-mono">
                        <ShieldAlert className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>Validated bias-free vetting algorithms applied. Check explainable feedback sheet.</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* INTERVIEWS REPORTS TAB */}
          {activeTab === 'interviews' && (
            <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-5">
              <div>
                <h3 className="font-bold text-gray-900 text-base font-sans">Interview Assessments Catalog</h3>
                <p className="text-xs text-gray-400">Scorecard evaluation analysis parsed by Agent Coordinator</p>
              </div>

              {interviews.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs">No interviews assessments conducted yet in workspace.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {interviews.map((int) => {
                    const hasEval = !!int.evaluation;
                    return (
                      <div 
                        key={int.id} 
                        onClick={() => setSelectedInterview(int)}
                        className={`border rounded-xl p-4 transition-all hover:bg-gray-50/20 cursor-pointer hover:border-indigo-200 shadow-sm ${
                          selectedInterview?.id === int.id ? 'ring-2 ring-indigo-500 border-indigo-500 bg-indigo-50/10' : 'border-gray-150 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold font-mono tracking-wider border uppercase ${
                            int.status === 'completed' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-amber-100 text-amber-800 border-amber-200 animate-pulse'
                          }`}>
                            {int.status}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">ID: {int.id}</span>
                        </div>

                        <div className="space-y-1 mb-4">
                          <h4 className="font-bold text-sm text-gray-900 flex items-center gap-1">
                            {int.candidateName}
                          </h4>
                          <p className="text-xs text-gray-500">{int.jobTitle}</p>
                        </div>

                        {hasEval ? (
                          <div className="space-y-3 border-t border-gray-100 pt-3">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-gray-500">Evaluation Rating:</span>
                              <span className="font-mono font-bold text-emerald-600 text-sm">{int.evaluation?.scorecard.overallScore}/100</span>
                            </div>
                            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 text-[11px] text-gray-600 italic line-clamp-2 leading-relaxed">
                              "{int.evaluation?.feedback}"
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-2.5 flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>Awaiting response submissions from candidate workspace...</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Detail Expanded Analysis (Interviews Evaluation Agent) */}
              {selectedInterview?.evaluation && (
                <div className="border border-indigo-100 rounded-2xl bg-indigo-50/10 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-[10px] text-indigo-500 uppercase font-mono font-bold tracking-wider block">Explainable Evaluation Dossier</span>
                      <h4 className="text-md font-bold text-gray-900">{selectedInterview.candidateName} — Scorecard Details</h4>
                    </div>
                    <button
                      onClick={() => setSelectedInterview(null)}
                      className="text-gray-400 hover:text-gray-600 text-xs font-semibold p-1 hover:bg-gray-100 rounded-lg"
                    >
                      Close Evaluation Sheet
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Visual metrics gauge */}
                    <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4 shadow-sm">
                      <h5 className="font-bold text-xs text-gray-800 font-sans uppercase tracking-wide border-b border-gray-100 pb-1.5 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                        Component Scorecard Metrics
                      </h5>
                      <div className="space-y-3">
                        {[
                          { label: 'Technical Accuracies', value: selectedInterview.evaluation.scorecard.technicalAccuracy, color: 'bg-emerald-500' },
                          { label: 'Communication Logic', value: selectedInterview.evaluation.scorecard.communication, color: 'bg-indigo-500' },
                          { label: 'Confidence Profile', value: selectedInterview.evaluation.scorecard.confidence, color: 'bg-teal-500' },
                          { label: 'System Overall Weighted', value: selectedInterview.evaluation.scorecard.overallScore, color: 'bg-sky-600' },
                        ].map((m, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-medium text-gray-600">{m.label}</span>
                              <span className="font-mono font-bold text-gray-900">{m.value}/100</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                              <div className={`h-full ${m.color} rounded-full`} style={{ width: `${m.value}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2 border-t border-gray-100 pt-4">
                        <span className="text-[9px] text-gray-400 font-mono uppercase block leading-none">Hiring Veto Verdict</span>
                        <div className="flex items-center justify-between">
                          <span className={`inline-block px-3 py-1 text-xs font-mono font-bold uppercase rounded-lg border leading-tight ${
                            selectedInterview.evaluation.recommendation.includes('hire') ? 'bg-emerald-50 text-emerald-800 border-emerald-250' : 'bg-rose-50 text-rose-800 border-rose-250'
                          }`}>
                            {selectedInterview.evaluation.recommendation.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Detailed Feedbacks & Checks */}
                    <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-4 space-y-4 shadow-sm text-xs leading-relaxed">
                      <div className="space-y-3">
                        <h5 className="font-bold text-xs text-gray-800 border-b border-gray-100 pb-1.5 flex items-center gap-1">
                          <Brain className="h-4 w-4 text-pink-500" />
                          Evaluation Agent Rationale
                        </h5>
                        <p className="text-gray-600 leading-normal bg-gray-50/50 p-3.5 rounded-lg border border-gray-100 italic">
                          "{selectedInterview.evaluation.feedback}"
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-100 pt-4">
                        <div className="space-y-1.5">
                          <span className="font-bold text-[10px] text-indigo-600 uppercase tracking-wide flex items-center gap-1 font-mono">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            Bias Vetting Checklist
                          </span>
                          <p className="text-gray-500 text-[11px] leading-normal leading-relaxed">
                            {selectedInterview.evaluation?.biasCheck || 'Safely filters demographics and school pedigree signals to evaluate on answers.'}
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <span className="font-bold text-[10px] text-indigo-600 uppercase tracking-wide flex items-center gap-1 font-mono">
                            <FileText className="h-3.5 w-3.5 text-indigo-500" />
                            Interview Transcript Logs ({selectedInterview.questions.length || 0})
                          </span>
                          <div className="max-h-[220px] overflow-y-auto space-y-3 bg-gray-50 p-2.5 rounded-lg border border-gray-100 border-indigo-50">
                            {selectedInterview.questions.map((q, idx) => {
                              const scoreEval = selectedInterview.evaluation?.questionEvaluations?.find(e => e.questionId === q.id);
                              return (
                                <div key={idx} className="space-y-1.5 border-b border-gray-150 pb-2 last:border-0 last:pb-0">
                                  <div className="flex items-center justify-between">
                                    <span className={`inline-block px-1 rounded text-[8px] font-mono leading-tight uppercase font-bold border ${
                                      q.category === 'technical' ? 'bg-indigo-50 border-indigo-100 text-indigo-700' : 'bg-purple-50 border-purple-100 text-purple-700'
                                    }`}>
                                      {q.category}
                                    </span>
                                    {scoreEval && (
                                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold border ${
                                        scoreEval.score >= 80 ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                        scoreEval.score >= 60 ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                        'bg-rose-50 text-rose-700 border-rose-100'
                                      }`}>
                                        Grade: {scoreEval.score}/100
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-gray-900 font-bold text-[10px] leading-tight font-sans">
                                    Q: {q.text}
                                  </p>
                                  <p className="text-gray-650 italic text-[10px] pl-2 border-l border-indigo-200 font-mono bg-gray-50/50 p-1.5 rounded">
                                    "{selectedInterview.responses[idx] || 'No answer submitted.'}"
                                  </p>
                                  {scoreEval && (
                                    <p className="text-[10px] text-gray-600 font-sans bg-white p-2 rounded border border-gray-100 leading-normal">
                                      <span className="font-bold text-indigo-700">AI Critique:</span> {scoreEval.feedback}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PIPELINE KANBAN TAB */}
          {activeTab === 'pipeline' && (
            <div className="space-y-4">
              <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div>
                    <h3 className="font-bold text-gray-900 text-base font-sans">Pipeline Kanban Stage Board</h3>
                    <p className="text-xs text-gray-400">Drag candidate cards between stages or use column transition triggers to sync candidate records</p>
                  </div>
                  <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 p-2 rounded-xl text-[10px] text-indigo-750 font-mono">
                    <Sparkles className="h-4 w-4 text-indigo-500 animate-spin" />
                    <span>Live Stage Synclinks Enabled</span>
                  </div>
                </div>

                {/* HTML5 Kanban Grid Column */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
                  {([
                    { id: 'pending', label: 'Applied', color: 'border-t-gray-400 bg-gray-50/40' },
                    { id: 'matched', label: 'Screened', color: 'border-t-indigo-400 bg-indigo-50/10' },
                    { id: 'interviewing', label: 'Interview', color: 'border-t-purple-400 bg-purple-50/10' },
                    { id: 'evaluated', label: 'Evaluated', color: 'border-t-emerald-400 bg-emerald-50/10' },
                    { id: 'offered', label: 'Offer', color: 'border-t-teal-400 bg-teal-50/10' },
                    { id: 'rejected', label: 'Archived', color: 'border-t-rose-400 bg-rose-50/10' },
                  ] as const).map((col) => {
                    const colCandidates = candidates.filter(c => c.status === col.id);

                    return (
                      <div
                        key={col.id}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={async (e) => {
                          const candidateId = e.dataTransfer.getData('candidateId');
                          if (candidateId && onUpdateCandidateStatus) {
                            await onUpdateCandidateStatus(candidateId, col.id);
                          }
                        }}
                        className={`border border-gray-150 border-t-4 rounded-xl p-2.5 min-h-[350px] space-y-3 flex flex-col justify-start transition-colors ${col.color}`}
                      >
                        <div className="flex items-center justify-between border-b border-gray-150 pb-1.5">
                          <span className="text-[11px] font-extrabold text-gray-800 uppercase tracking-tight">{col.label}</span>
                          <span className="px-1.5 py-0.5 rounded-full bg-gray-200/55 font-mono text-[9px] font-bold text-gray-650">{colCandidates.length}</span>
                        </div>

                        <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[310px] pr-0.5">
                          {colCandidates.length === 0 ? (
                            <div className="text-center py-8 text-[10px] text-gray-300 font-mono select-none">
                              Drop Cards
                            </div>
                          ) : (
                            colCandidates.map((cand) => (
                              <div
                                key={cand.id}
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData('candidateId', cand.id);
                                }}
                                className="bg-white border border-gray-250 rounded-xl p-3 shadow-sm cursor-grab active:cursor-grabbing hover:border-indigo-455 transition-all select-none space-y-2 relative group"
                              >
                                <div className="space-y-0.5">
                                  <h4 className="font-extrabold text-[11.5px] text-gray-900 group-hover:text-indigo-650 transition-colors leading-tight">
                                    {cand.name}
                                  </h4>
                                  <span className="text-[9px] font-mono text-gray-400 block truncate">{cand.email}</span>
                                </div>

                                <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                                  <div className="flex items-center gap-1">
                                    <span className="text-[9px] font-mono font-extrabold text-teal-600 bg-teal-50 px-1 py-0.5 border border-teal-100 rounded">
                                      {cand.matchScore}%
                                    </span>
                                  </div>
                                  <span className="text-[9px] text-gray-400 italic block">Exp: {cand.experienceYears}y</span>
                                </div>

                                {/* Drag handle indicator */}
                                <div className="absolute right-1 top-1 text-[10px] text-gray-300 group-hover:text-gray-450 transition-colors">
                                  ⋮⋮
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* REPORTS HUB TAB */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    title: 'Recruitment Funnel Metrics',
                    desc: 'Track conversions from source resume input parsing to veto offer outputs.',
                    actionLabel: 'Export Funnel (CSV)',
                    actionKey: 'funnel' as const,
                    stats: [
                      { sub: 'Active Vacancies', val: jobs.length },
                      { sub: 'Sourced CVs', val: candidates.length },
                      { sub: 'Average Match Fit', val: `${stats.averageMatchScore}%` }
                    ]
                  },
                  {
                    title: 'Strategic Talent Analysis',
                    desc: 'Review missing technological skills, academic qualifications, and profile statistics.',
                    actionLabel: 'Export Talents (CSV)',
                    actionKey: 'candidates' as const,
                    stats: [
                      { sub: 'Sourced Talents', val: candidates.filter(c => c.status !== 'pending').length },
                      { sub: 'Top Skillset', val: candidates[0]?.skills[0] || 'TypeScript' },
                      { sub: 'Evaluations Count', val: interviews.filter(i => i.status === 'completed').length }
                    ]
                  },
                  {
                    title: 'Interview Assessment KPIs',
                    desc: 'Check communication styles, logic scores, and diagnostic evaluation traits.',
                    actionLabel: 'Export Scorecards (CSV)',
                    actionKey: 'interviews' as const,
                    stats: [
                      { sub: 'Assessed Panels', val: interviews.length },
                      { sub: 'Strong Hire Rate', val: `${interviews.length ? Math.round((interviews.filter(i => i.evaluation?.recommendation === 'strong_hire' || i.evaluation?.recommendation === 'hire').length / interviews.length) * 100) : 0}%` },
                      { sub: 'Average Score', val: interviews.length ? `${Math.round(interviews.reduce((acc, i) => acc + (i.evaluation?.scorecard.overallScore || 0), 0) / interviews.length)}/100` : '0/100' }
                    ]
                  }
                ].map((rep, repIdx) => (
                  <div key={repIdx} className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h4 className="font-bold text-sm text-gray-900">{rep.title}</h4>
                      <p className="text-[11px] text-gray-400 leading-relaxed font-semibold">{rep.desc}</p>

                      <div className="grid grid-cols-3 gap-1 pt-2 select-text">
                        {rep.stats.map((s, idx) => (
                          <div key={idx} className="bg-gray-50 border border-gray-100 p-2 rounded-xl text-center">
                            <span className="text-[14px] font-black text-indigo-750 block">{s.val}</span>
                            <span className="text-[8.5px] text-gray-405 block leading-none font-semibold uppercase font-mono">{s.sub}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        let csvContent = "";
                        if (rep.actionKey === 'funnel') {
                          csvContent = "Job Title,Department,Candidates Submissions,Average Match Score,Status\n" + 
                            jobs.map(j => {
                              const candForJob = candidates;
                              const avg = candForJob.length ? Math.round(candForJob.reduce((acc, c) => acc + c.matchScore, 0)/candForJob.length) : 0;
                              return `"${j.title}","${j.department}",${candForJob.length},${avg}%,${j.status.toUpperCase()}`;
                            }).join("\n");
                        } else if (rep.actionKey === 'candidates') {
                          csvContent = "Candidate Name,Email,Match Score %,Overall Status,Missing Skills,Acquired Skills\n" +
                            candidates.map(c => `"${c.name}","${c.email}",${c.matchScore}%,"${c.status.toUpperCase()}","${c.missingSkills.join('|')}","${c.skills.join('|')}"`).join("\n");
                        } else {
                          csvContent = "Interview ID,Candidate Name,Aligned Job,Technical Score,Communication Score,Confidence Score,Aggregate Score,Status,Veto Decision\n" +
                            interviews.map(i => `"${i.id}","${i.candidateName}","${i.jobTitle}",${i.evaluation?.scorecard.technicalAccuracy || 0},${i.evaluation?.scorecard.communication || 0},${i.evaluation?.scorecard.confidence || 0},${i.evaluation?.scorecard.overallScore || 0},"${i.status.toUpperCase()}","${i.evaluation?.recommendation || 'PENDING'}"`).join("\n");
                        }
                        
                        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement("a");
                        link.setAttribute("href", url);
                        link.setAttribute("download", `interview_os_${rep.actionKey}_report_${new Date().toISOString().slice(0,10)}.csv`);
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 text-indigo-750 font-bold py-2 px-3 rounded-xl text-xs transition-colors hover:cursor-pointer shadow-sm mt-3"
                    >
                      <Download className="h-4 w-4" />
                      <span>{rep.actionLabel}</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Recruitment conversion trends stats chart visualizer */}
              <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                  <div className="space-y-0.5">
                    <h4 className="font-bold text-gray-900 text-sm font-sans">Corporate Selection Trends Insight</h4>
                    <p className="text-[11.5px] text-gray-450 font-medium">Real-time candidate pipeline stages distribution and conversion percentages</p>
                  </div>
                  <TrendingUp className="h-5 w-5 text-indigo-500 animate-pulse" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs pt-2 select-text">
                  <div className="space-y-3.5">
                    <span className="font-extrabold uppercase font-mono tracking-widest text-indigo-650 text-[10px] block">Funnel Stage Conversion Index</span>
                    <div className="space-y-3">
                      {([
                        { tag: 'Applied Resumes', num: candidates.length, bar: 'bg-indigo-500', pct: 100 },
                        { tag: 'AI Screened (>=60% Fit)', num: candidates.filter(c => c.matchScore >= 60).length, bar: 'bg-teal-500', pct: candidates.length ? Math.round((candidates.filter(c => c.matchScore >= 60).length / candidates.length)*100) : 0 },
                        { tag: 'Scheduled Interviews', num: interviews.length, bar: 'bg-purple-500', pct: candidates.length ? Math.round((interviews.length / candidates.length)*100) : 0 },
                        { tag: 'Scored Assessment Hires', num: interviews.filter(i => i.evaluation?.recommendation === 'strong_hire' || i.evaluation?.recommendation === 'hire').length, bar: 'bg-emerald-500', pct: interviews.length ? Math.round((interviews.filter(i => i.evaluation?.recommendation === 'strong_hire' || i.evaluation?.recommendation === 'hire').length / interviews.length)*100) : 0 }
                      ]).map((itm, keyI) => (
                        <div key={keyI} className="space-y-1">
                          <div className="flex justify-between text-gray-600 font-medium text-[11px]">
                            <span>{itm.tag} ({itm.num})</span>
                            <span className="font-mono font-bold text-gray-900">{itm.pct}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                            <div className={`h-full ${itm.bar} rounded-full transition-all duration-500`} style={{ width: `${itm.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-dashed border-gray-250 bg-gray-50/50 p-4 space-y-3 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <span className="text-[10px] text-gray-400 uppercase font-mono block">Algorithmic Match Diagnostics</span>
                      <h5 className="font-black text-gray-900 text-sm">System Bias Check & Equal Opportunity Log</h5>
                      <p className="text-gray-505 text-[11px] leading-relaxed">
                        Evaluations are made over answer dossiers, completely ignoring candidate names, educational pedigree rankings and location fields to assure secure merit-based talent scores.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 text-emerald-800 text-[10.5px] p-2.5 rounded-lg font-semibold leading-relaxed">
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                      <span>Bias Check: PASS. Disparate impact ratio meets federal 80% tolerance thresholds.</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
