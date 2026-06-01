/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  User, Briefcase, Play, ArrowRight, CheckCircle2, ChevronRight, 
  HelpCircle, RefreshCcw, Sparkles, MessageSquareCode, ShieldAlert,
  Send, Clock, PlayCircle, Brain, FileText, Upload, Award, Search, Check, AlertCircle
} from 'lucide-react';
import { Job, Candidate, Interview } from '../types';
import DocumentUpload from './DocumentUpload';

interface CandidatePortalProps {
  candidate: Candidate | null;
  activeJobs: Job[];
  interviews: Interview[];
  onSubmitInterview: (interviewId: string, responses: string[]) => Promise<void>;
  onUploadResume: (name: string, email: string, text: string) => Promise<void>;
  onTriggerMatch: (jobId: string, candidateId: string) => Promise<void>;
  onGenerateInterview?: (jobId: string, candidateId: string, difficulty: 'easy' | 'medium' | 'hard') => Promise<void>;
  userEmail: string;
  userName: string;
}

export default function CandidatePortal({
  candidate,
  activeJobs,
  interviews,
  onSubmitInterview,
  onUploadResume,
  onTriggerMatch,
  onGenerateInterview,
  userEmail,
  userName
}: CandidatePortalProps) {
  const [activeTab, setActiveTab] = useState<'jobs' | 'resume' | 'pipeline' | 'assessment'>('jobs');
  
  // Resume Edit / Registration States
  const [candName, setCandName] = useState(userName || '');
  const [resumeText, setResumeText] = useState('');
  const [isProcessingResume, setIsProcessingResume] = useState(false);
  const [resumeUploadedFileName, setResumeUploadedFileName] = useState('');
  const [resumeSuccessBanner, setResumeSuccessBanner] = useState('');

  // Sourcing & Job Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);

  // Sync details when user changes
  useEffect(() => {
    if (candidate) {
      setCandName(candidate.name);
      setResumeText(candidate.resumeText || '');
    } else {
      setCandName(userName || '');
      setResumeText('');
    }
  }, [candidate, userName]);

  // Real-time answer checks status list
  const [evaluationsOneByOne, setEvaluationsOneByOne] = useState<Record<number, { score?: number; feedback?: string; loading?: boolean }>>({});
  
  // Active assessment states
  const [isSubmittingAssessment, setIsSubmittingAssessment] = useState(false);
  const [activeInterview, setActiveInterview] = useState<Interview | null>(null);
  const [responses, setResponses] = useState<string[]>([]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);

  // Sync interviews list
  useEffect(() => {
    if (candidate) {
      const activeInt = interviews.find(i => i.candidateId === candidate.id);
      if (activeInt) {
        setActiveInterview(activeInt);
        if (responses.length !== activeInt.questions.length) {
          setResponses(new Array(activeInt.questions.length).fill(''));
        }
      } else {
        setActiveInterview(null);
      }
    } else {
      setActiveInterview(null);
    }
  }, [interviews, candidate]);

  const handleDocumentTextExtracted = (text: string, fileName: string) => {
    setResumeText(text);
    setResumeUploadedFileName(fileName);
  };

  const handleRegisterOrUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candName.trim()) {
      alert("Please provide the candidate's name.");
      return;
    }
    if (!resumeText.trim()) {
      alert("Please enter or upload a resume content dossier first.");
      return;
    }

    setIsProcessingResume(true);
    setResumeSuccessBanner('');
    try {
      await onUploadResume(candName.trim(), userEmail.toLowerCase().trim(), resumeText);
      setResumeSuccessBanner("Resume profiling processed completely on Gemini Core! Your talent scorecards are now active.");
      setTimeout(() => {
        setResumeSuccessBanner('');
        setActiveTab('jobs'); // send them to jobs to apply!
      }, 3000);
    } catch (err: any) {
      alert("Error parsing resume: " + err.message);
    } finally {
      setIsProcessingResume(false);
    }
  };

  const handleApplyToJob = async (jobId: string) => {
    if (!candidate) {
      alert("Please upload your resume in the 'My Profile & Resume' tab first to create your candidate record.");
      setActiveTab('resume');
      return;
    }

    setApplyingJobId(jobId);
    try {
      // Trigger AI profile-to-job matching pipeline
      await onTriggerMatch(jobId, candidate.id);
      
      // Auto unlock mock interview questions for demo testing ease
      if (onGenerateInterview) {
        await onGenerateInterview(jobId, candidate.id, 'medium');
      }

      alert("Applied Successfully! AI matching is processed and a custom technical assessment has been unlocked.");
      setActiveTab('pipeline');
    } catch (e: any) {
      alert("Failed applying: " + e.message);
    } finally {
      setApplyingJobId(null);
    }
  };

  const handleTextAnswerChange = (idx: number, val: string) => {
    const updated = [...responses];
    updated[idx] = val;
    setResponses(updated);
  };

  const evaluateAnswerOneByOne = async (idx: number) => {
    const activeQ = activeInterview?.questions[idx];
    const candAnswer = responses[idx];
    if (!activeQ || !candAnswer?.trim()) return;

    setEvaluationsOneByOne(prev => ({
      ...prev,
      [idx]: { score: undefined, feedback: undefined, loading: true }
    }));

    try {
      const res = await fetch('/api/evaluate-single-response', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: activeQ.text,
          candidateResponse: candAnswer,
          category: activeQ.category,
          targetSkill: activeQ.targetSkill
        })
      });
      if (res.ok) {
        const data = await res.json();
        setEvaluationsOneByOne(prev => ({
          ...prev,
          [idx]: { score: data.score, feedback: data.feedback, loading: false }
        }));
      } else {
        throw new Error('Evaluation request rejected');
      }
    } catch (e: any) {
      console.error(e);
      setEvaluationsOneByOne(prev => ({
        ...prev,
        [idx]: { score: undefined, feedback: 'Failed to connect to evaluation services. Please try again.', loading: false }
      }));
    }
  };

  const submitAssessment = async () => {
    if (!activeInterview) return;
    setIsSubmittingAssessment(true);
    try {
      await onSubmitInterview(activeInterview.id, responses);
      alert("Mock assessment submitted! Review your scorecard evaluations summary below.");
      setActiveTab('pipeline');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingAssessment(false);
    }
  };

  // Sourcing Filters
  const filteredJobs = activeJobs.filter(j => 
    j.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    j.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      
      {/* Candidate Top Profile Header with Status indicator */}
      <div className="rounded-2xl border border-teal-100 bg-gradient-to-tr from-slate-900 to-[#111c2e] p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <span className="font-mono text-[9px] uppercase text-teal-400 font-extrabold tracking-widest block bg-teal-950/80 px-2 py-0.5 border border-teal-800 rounded-lg w-max">
              Algorithmic Talent Portal
            </span>
            <h2 className="text-xl font-bold tracking-tight">
              {candidate ? candidate.name : "Unregistered Candidate Profile"}
            </h2>
            <p className="text-xs text-slate-300">
              {userEmail} {candidate ? `| ${candidate.education}` : "| Connect your profile to start matchmaking"}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white/5 border border-white/10 p-3 rounded-xl">
            <div className="text-right space-y-0.5">
              <span className="text-[9px] text-gray-400 font-mono block uppercase">Active Fitting Percentile</span>
              <span className="text-sm font-bold text-teal-400">
                {candidate ? `${candidate.matchScore || '--'}% Match Index` : "No CV uploaded"}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
          </div>
        </div>

        {candidate && (
          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/5 leading-none mt-2">
            {candidate.skills.slice(0, 6).map((s, i) => (
              <span key={i} className="px-2 py-0.5 rounded-lg bg-white/5 text-[9.5px] text-slate-300 border border-white/5 uppercase font-semibold">
                {s}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Main Grid: Sidebar Menu + Tab view panels */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Navigation Sidebar Drawer */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-sm space-y-1.5 flex flex-col">
            
            {([
              { id: 'jobs', label: 'Explore Jobs & Apply', desc: 'Browse available listings' },
              { id: 'resume', label: 'My Resume & Profile', desc: 'Upload or modify your CV details' },
              { id: 'pipeline', label: 'My Pipeline Status', desc: 'Track application stages' },
              { id: 'assessment', label: 'Coding Assessment', desc: 'Attend your mock interview' },
            ] as const).map((tab) => {
              const isActive = activeTab === tab.id;
              
              // Disable / indicate active state
              let titleColor = isActive ? 'text-indigo-650' : 'text-gray-700';
              let borderStyle = isActive ? 'border-indigo-100 bg-indigo-50/20' : 'border-transparent text-gray-500 hover:bg-gray-50';

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`text-left p-3 rounded-xl transition-all border ${borderStyle} cursor-pointer`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-xs font-bold leading-none ${titleColor}`}>
                      {tab.label}
                    </span>
                    <ChevronRight className={`h-3 w-3 ${isActive ? 'text-indigo-500' : 'text-gray-400'}`} />
                  </div>
                  <p className="text-[10px] text-gray-400 font-medium leading-normal">{tab.desc}</p>
                </button>
              );
            })}

          </div>

          {/* Quick-tips card */}
          <div className="rounded-2xl border border-gray-150 bg-white p-4.5 shadow-sm space-y-3">
            <h4 className="font-extrabold text-[10px] text-gray-500 uppercase tracking-wider font-mono flex items-center gap-1.5 leading-none">
              <Brain className="h-3.5 w-3.5 text-indigo-500" />
              Pre-Vetting Hints
            </h4>
            <p className="text-[10.5px] text-gray-500 leading-relaxed font-sans">
              To test the platform's multi-agent evaluation scoring loops, apply for jobs, edit your resume gaps, and solve assessment scenarios. Answers are assessed in real-time.
            </p>
          </div>
        </div>

        {/* Tab content screens */}
        <div className="lg:col-span-3">
          
          {/* TAB 1: EXPLORE JOBS & APPLY */}
          {activeTab === 'jobs' && (
            <div className="space-y-6">
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-0.5">
                  <h3 className="font-bold text-gray-950 text-base leading-snug">Available Positions Directory</h3>
                  <p className="text-xs text-gray-400">Match credentials automatically and receive personalized assessment prep.</p>
                </div>

                {/* Sourcing Search bar */}
                <div className="relative w-full md:w-64 select-text">
                  <Search className="absolute left-3 top-2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search titles or skills..."
                    className="w-full text-xs border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 rounded-xl pl-9 pr-3 py-1.5"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {/* Step 2 Guidance Alert - Explaining why dashboard might seem empty before applying */}
              {candidate && (candidate.status === 'pending' || candidate.matchScore === 0) && activeJobs.length > 0 && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-150 rounded-2xl p-5 text-xs text-amber-900 space-y-2 flex gap-3.5 items-start shadow-sm animate-fade-in">
                  <Sparkles className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  <div className="space-y-1 select-text">
                    <span className="font-bold text-slate-900 block leading-none text-xs">Step 2: Apply to a Position to Calculate Match Scoring!</span>
                    <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                      You have successfully uploaded your resume! Your candidate record is saved. To find your matching fit index and automatically generate a custom tech <strong>Coding Assessment</strong> based on your specific profile gaps, click <strong className="text-indigo-650">"Apply with Profile"</strong> on any position below. This starts the live AI evaluation agent!
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {activeJobs.length === 0 ? (
                  <div className="border border-dashed border-indigo-200 bg-indigo-50/10 rounded-2xl p-10 text-center space-y-4 max-w-xl mx-auto shadow-sm">
                    <Briefcase className="h-10 w-10 text-indigo-500 mx-auto animate-pulse" />
                    <div className="space-y-1.5 select-text">
                      <h4 className="font-bold text-gray-950 text-sm">No Active Job Openings Found</h4>
                      <p className="text-xs text-gray-500 leading-relaxed">
                        To test the automated matching agents, fit-percentile scoring, and assessment engines, we need job postings in the system. Populate pre-configured showcase corporate positions with a single click (your uploaded profile will not be affected):
                      </p>
                    </div>
                    <div className="pt-2 flex justify-center">
                      <button
                        onClick={async () => {
                          try {
                            const res = await fetch('/api/db/seed-jobs', { method: 'POST' });
                            if (res.ok) {
                              alert("Showcase job roles populated successfully! You can now analyze and apply to matching roles.");
                              // State refreshes dynamically in parent over WS broadcast
                            }
                          } catch (e: any) {
                            alert("Seeding failed: " + e.message);
                          }
                        }}
                        className="bg-indigo-650 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs hover:cursor-pointer transition-colors shadow-sm"
                      >
                        ⚡ Populate Showcase Mock Jobs
                      </button>
                    </div>
                  </div>
                ) : filteredJobs.length === 0 ? (
                  <div className="border border-dashed border-gray-200 rounded-2xl p-10 text-center text-gray-400 text-xs">
                    No active corporate job description matches your query.
                  </div>
                ) : (
                  filteredJobs.map((j) => {
                    const isAlreadyApplied = candidate && interviews.some(i => i.candidateId === candidate.id && i.jobId === j.id);

                    return (
                      <div key={j.id} className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between md:flex-row md:items-center md:gap-6">
                        <div className="space-y-2 select-text">
                          <div className="space-y-1">
                            <span className="text-[9px] font-mono font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded px-2 py-0.5 leading-none w-max block uppercase">
                              {j.department}
                            </span>
                            <h4 className="font-bold text-gray-950 text-sm leading-snug">{j.title}</h4>
                            <p className="text-[11px] text-gray-400 font-medium font-mono leading-none">Experience Index Required: {j.experience || 'Not listed'}</p>
                          </div>
                          
                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {j.requirements}
                          </p>

                          <div className="flex flex-wrap gap-1 leading-none mt-1">
                            {j.skills.map((skill, index) => (
                              <span key={index} className="text-[9px] font-semibold text-slate-600 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded uppercase">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Interactive application action */}
                        <div className="shrink-0 pt-4 md:pt-0">
                          {isAlreadyApplied ? (
                            <div className="space-y-1.5 text-right">
                              <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 font-mono text-[10px] font-bold px-3 py-1.5 rounded-xl uppercase">
                                <Check className="h-3.5 w-3.5" /> Applied / Scheduled
                              </span>
                              <p className="text-[9px] text-gray-450 block font-medium leading-none">Assessment unlocked</p>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleApplyToJob(j.id)}
                              disabled={applyingJobId === j.id}
                              className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 hover:cursor-pointer disabled:opacity-50 text-white font-bold py-2 px-4 rounded-xl text-xs transition-colors"
                            >
                              {applyingJobId === j.id ? (
                                <RefreshCcw className="h-3.5 w-3.5 animate-spin mx-auto" />
                              ) : (
                                "Apply with Profile"
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

            </div>
          )}

          {/* TAB 2: MY RESUME & PROFILE */}
          {activeTab === 'resume' && (
            <div className="space-y-6">
              
              <div className="space-y-1">
                <h3 className="font-bold text-gray-950 text-base leading-snug">My Talent Dossier Resume</h3>
                <p className="text-xs text-gray-400">Upload documents or edit raw text below. Your background is evaluated in seconds.</p>
              </div>

              {resumeSuccessBanner && (
                <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-4 rounded-2xl text-xs flex gap-2.5 items-start">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{resumeSuccessBanner}</span>
                </div>
              )}

              <form onSubmit={handleRegisterOrUpdateProfile} className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono block">Candidates Full Name</label>
                    <input
                      type="text"
                      className="w-full text-xs border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50/40 p-2.5 rounded-xl font-semibold"
                      value={candName}
                      onChange={(e) => setCandName(e.target.value)}
                      placeholder="e.g. Jack Vance"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono block">Personal Email address (Locked Login Key)</label>
                    <input
                      type="email"
                      className="w-full text-xs border border-gray-200 outline-none p-2.5 rounded-xl bg-gray-100 text-gray-400 cursor-not-allowed font-medium font-mono"
                      value={userEmail}
                      disabled
                    />
                  </div>
                </div>

                {/* Drag & Drop File Upload system Integration */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono block">Upload CV File (.txt, .md, .pdf, or .docx)</label>
                  <DocumentUpload 
                    id="candidate-cv-upload"
                    placeholder="Drag and drop your CV file, or click to extract ASCII text"
                    onTextExtracted={handleDocumentTextExtracted}
                  />
                  {resumeUploadedFileName && (
                    <span className="text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-100 rounded px-2 py-0.5 font-semibold font-mono block w-max leading-none mt-1">
                      Extracted source: {resumeUploadedFileName}
                    </span>
                  )}
                </div>

                {/* Text editor option */}
                <div className="space-y-1 pt-1 select-text">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono block">Or Copy & Paste CV Raw content:</label>
                  <textarea
                    rows={12}
                    className="w-full text-[10.5px] border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50/40 p-3 rounded-xl resize-none font-mono leading-relaxed"
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste skills, experiences, and school credentials details here..."
                    required
                  />
                </div>

                <div className="pt-2 border-t border-gray-150 flex justify-end">
                  <button
                    type="submit"
                    disabled={isProcessingResume || !candName.trim() || !resumeText.trim()}
                    className="flex items-center gap-1.5 bg-indigo-650 hover:bg-indigo-700 hover:cursor-pointer disabled:opacity-50 text-white font-bold py-2.5 px-6 rounded-xl text-xs transition-colors shadow-sm"
                  >
                    {isProcessingResume ? (
                      <>
                        <RefreshCcw className="h-4.5 w-4.5 animate-spin" />
                        <span>Cognitive Profiling Active...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        <span>Activate & Process Profile CV</span>
                      </>
                    )}
                  </button>
                </div>

              </form>

            </div>
          )}

          {/* TAB 3: MY PIPELINE STATUS */}
          {activeTab === 'pipeline' && (
            <div className="space-y-6">
              
              <div className="space-y-1">
                <h3 className="font-bold text-gray-950 text-base leading-snug">My Application Pipeline Tracking</h3>
                <p className="text-xs text-gray-400">Verifying live algorithmic matching stages, assessment scorings, and outcomes.</p>
              </div>

              {!candidate ? (
                <div className="border border-dashed border-gray-200 rounded-2xl p-10 text-center text-gray-400 text-xs">
                  Upload your CV profile first to initialize pipeline tracks.
                </div>
              ) : (
                <div className="space-y-6">
                  
                  {/* Pipeline Stepper Visualizer Block */}
                  <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-6">
                    
                    <div className="flex flex-col md:flex-row items-stretch select-none md:items-center justify-between gap-4">
                      
                      {([
                        { tag: 'Applied', step: '1', checked: true },
                        { tag: 'Screening', step: '2', checked: candidate.status !== 'pending' },
                        { tag: 'Shortlisted', step: '3', checked: ['matched', 'interviewing', 'evaluated', 'offered'].includes(candidate.status) },
                        { tag: 'Assessment', step: '4', checked: ['interviewing', 'evaluated', 'offered'].includes(candidate.status) },
                        { tag: 'Scored Evaluation', step: '5', checked: ['evaluated', 'offered'].includes(candidate.status) },
                        { tag: 'Decision', step: '6', checked: ['offered', 'rejected'].includes(candidate.status) }
                      ] as const).map((block, idx) => (
                        <React.Fragment key={block.tag}>
                          <div className="flex items-center gap-2.5 flex-1 select-none">
                            <div className={`h-8 w-8 rounded-full border flex items-center justify-center font-mono text-xs font-bold ${
                              block.checked 
                                ? 'bg-indigo-600 text-white border-indigo-650 shadow-sm' 
                                : 'bg-gray-50 text-gray-400 border-gray-200'
                            }`}>
                              {block.checked ? <Check className="h-4 w-4" /> : block.step}
                            </div>
                            <div className="space-y-0.5">
                              <span className={`text-[11px] block font-bold leading-none ${block.checked ? 'text-gray-900' : 'text-gray-400'}`}>
                                {block.tag}
                              </span>
                              <span className="text-[9px] text-gray-400 leading-none font-medium block">
                                {block.checked ? 'Status Active' : 'Pending'}
                              </span>
                            </div>
                          </div>
                          {idx < 5 && (
                            <div className="hidden md:block h-px bg-gray-150 w-6 shrink-0" />
                          )}
                        </React.Fragment>
                      ))}

                    </div>

                  </div>

                  {/* Active match reasoning description */}
                  <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-4">
                    <div className="flex items-center gap-2">
                      <Award className="h-4.5 w-4.5 text-indigo-600 animate-pulse" />
                      <h4 className="font-bold text-gray-950 text-sm">Matching Agent Fitting Decisions</h4>
                    </div>

                    <div className="bg-gray-50/50 p-4 border border-gray-100 rounded-xl text-xs space-y-2 select-text">
                      <span className="text-[9px] text-gray-400 font-mono block uppercase">Cognitive Match Feedback loops:</span>
                      <p className="text-gray-700 leading-relaxed italic">
                        "{candidate.matchReasoning || "Your profile is undergoing AI matching against our indexable requirements. Standby."}"
                      </p>
                    </div>

                    {/* Show scorecard metrics if evaluated */}
                    {activeInterview?.evaluation && (
                      <div className="border border-indigo-100 bg-indigo-50/15 rounded-xl p-4 text-xs space-y-3.5">
                        <span className="font-bold text-xs text-indigo-700 uppercase font-mono tracking-wider">Completed Interview Scorecard Evaluation</span>
                        
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
                          {[
                            { label: "Technical Rating", val: activeInterview.evaluation.scorecard.technicalAccuracy, color: 'text-emerald-600' },
                            { label: "Communication Style", val: activeInterview.evaluation.scorecard.communication, color: 'text-indigo-600' },
                            { label: "Confidence Index", val: activeInterview.evaluation.scorecard.confidence, color: 'text-teal-600' },
                            { label: "Overall Score Rate", val: activeInterview.evaluation.scorecard.overallScore, color: 'text-indigo-750 font-black' },
                          ].map((eData, idxKey) => (
                            <div key={idxKey} className="bg-white border border-gray-150 p-2.5 rounded-lg shadow-sm">
                              <span className="text-[9.5px] text-gray-400 block uppercase font-mono font-bold leading-none mb-1">{eData.label}</span>
                              <span className={`text-base font-extrabold ${eData.color}`}>{eData.val}/100</span>
                            </div>
                          ))}
                        </div>

                        <div className="bg-white p-3.5 border border-indigo-100/50 rounded-lg select-text feedback-quote shadow-sm">
                          <p className="text-[11px] italic text-gray-650 leading-relaxed">
                            "{activeInterview.evaluation.feedback}"
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}

            </div>
          )}

          {/* TAB 4: ATTEND MOCK ASSESSMENT */}
          {activeTab === 'assessment' && (
            <div className="space-y-6">
              
              <div className="space-y-1">
                <h3 className="font-bold text-gray-950 text-base leading-snug">Vetting Coding & Situational assessment</h3>
                <p className="text-xs text-gray-400">Complete challenges synthesized matching your resume gaps & specifications. Evaluated in seconds.</p>
              </div>

              {!activeInterview ? (
                <div className="border border-dashed border-gray-200 bg-white rounded-2xl p-10 text-center space-y-3">
                  <ShieldAlert className="h-8 w-8 text-amber-500 mx-auto" />
                  <span className="text-xs font-bold text-gray-800 uppercase font-mono block">No active assessment scheduled</span>
                  <p className="text-xs text-gray-405 max-w-sm mx-auto leading-normal">
                    Apply to open postings in 'Explore Jobs & Apply' tab to automatically qualify and generate custom assessments, or act as Bob Carter using the developer bar to load scheduled assessments.
                  </p>
                </div>
              ) : activeInterview.evaluation ? (
                <div className="bg-white border border-gray-150 rounded-2xl p-8 text-center space-y-4">
                  <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto animate-bounce" />
                  <span className="text-xs font-bold text-gray-800 uppercase font-mono block">Mock challenge solved</span>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-normal">
                    Your assessment scoring has compiled successfully! Review your credentials metrics inside 'My Pipeline Status' scorecard sheet panel.
                  </p>
                  <button
                    onClick={() => setActiveTab('pipeline')}
                    className="text-xs font-semibold text-indigo-650 underline hover:text-indigo-850 cursor-pointer"
                  >
                    View scored scorecard evaluation
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-sm space-y-5">
                  <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100 flex-wrap gap-2 text-xs font-mono font-semibold">
                    <span className="text-gray-900 uppercase">Interactive Vetting Board</span>
                    <span className="text-indigo-600 block">Question {activeQuestionIdx + 1} of {activeInterview.questions.length}</span>
                  </div>

                  {/* Questionnaire stepper */}
                  <div className="space-y-4 select-text">
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono leading-none text-slate-400 uppercase font-bold flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-indigo-500" />
                        Target: Vetting {activeInterview.questions[activeQuestionIdx].targetSkill}
                      </span>
                      <p className="font-extrabold text-sm text-gray-900 leading-snug">
                        {activeInterview.questions[activeQuestionIdx].text}
                      </p>
                    </div>

                    <div className="space-y-1 pt-1 select-text">
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono block">Type your response dossier explanation:</label>
                      <textarea
                        rows={6}
                        className="w-full text-xs border border-gray-250 outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50/20 p-3 rounded-xl resize-none font-sans leading-relaxed"
                        value={responses[activeQuestionIdx] || ''}
                        onChange={(e) => handleTextAnswerChange(activeQuestionIdx, e.target.value)}
                        placeholder="Write clean code, detail architectures pattern, or structure collaboration reasoning clearly..."
                        required
                      />
                    </div>

                    {/* Live response-checking evaluations one by one */}
                    <div className="flex gap-2 flex-wrap items-center">
                      <button
                        type="button"
                        onClick={() => evaluateAnswerOneByOne(activeQuestionIdx)}
                        disabled={evaluationsOneByOne[activeQuestionIdx]?.loading || !responses[activeQuestionIdx]?.trim()}
                        className="flex items-center gap-1 border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 hover:cursor-pointer disabled:opacity-50 text-indigo-750 font-bold py-1.5 px-3 rounded-lg text-[10.5px] transition-colors"
                      >
                        {evaluationsOneByOne[activeQuestionIdx]?.loading ? (
                          <RefreshCcw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <MessageSquareCode className="h-3.5 w-3.5" />
                        )}
                        <span>Interactive Feedbacks (Check Logic Status)</span>
                      </button>

                      {evaluationsOneByOne[activeQuestionIdx]?.score !== undefined && (
                        <span className="text-[10.5px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-100 leading-snug animate-pulse">
                          Accuracy rated: {evaluationsOneByOne[activeQuestionIdx].score}/100
                        </span>
                      )}
                    </div>

                    {evaluationsOneByOne[activeQuestionIdx]?.feedback && (
                      <div className="bg-slate-900 border border-slate-850 text-slate-300 p-3.5 rounded-xl text-[10.5px] font-mono leading-relaxed select-text mt-2 italic border-l-2 border-l-indigo-500 shadow-lg">
                        "{evaluationsOneByOne[activeQuestionIdx].feedback}"
                      </div>
                    )}
                  </div>

                  {/* Navigation step triggers */}
                  <div className="pt-4 border-t border-gray-150 flex justify-between items-center">
                    <button
                      type="button"
                      disabled={activeQuestionIdx === 0}
                      onClick={() => setActiveQuestionIdx(prev => prev - 1)}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-500 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 cursor-pointer"
                    >
                      Back
                    </button>

                    {activeQuestionIdx < activeInterview.questions.length - 1 ? (
                      <button
                        type="button"
                        disabled={!responses[activeQuestionIdx]?.trim()}
                        onClick={() => {
                          // Clear temporary local evaluations feedback on slide transition
                          setActiveQuestionIdx(prev => prev + 1);
                        }}
                        className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 hover:cursor-pointer disabled:opacity-45 text-white font-bold py-1.5 px-3.5 rounded-lg text-xs transition-colors"
                      >
                        <span>Next scenario</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isSubmittingAssessment || responses.some(r => !r?.trim())}
                        onClick={submitAssessment}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 hover:cursor-pointer disabled:opacity-50 text-white font-bold py-2 px-5 rounded-lg text-xs transition-all shadow-sm"
                      >
                        {isSubmittingAssessment ? (
                          <RefreshCcw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        <span>Submit Final Vetting Assessment</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
