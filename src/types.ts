/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id?: string;
  clerkId: string;
  email: string;
  role: 'recruiter' | 'candidate' | 'admin';
  name: string;
  password?: string;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  requirements: string;
  skills: string[];
  experience: string;
  responsibilities: string[];
  criteria: string[];
  status: 'open' | 'closed';
  createdAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  resumeText: string;
  skills: string[];
  experienceYears: number;
  matchScore: number;
  missingSkills: string[];
  ranking: number;
  education: string;
  status: 'pending' | 'matched' | 'interviewing' | 'evaluated' | 'rejected' | 'offered';
  matchReasoning?: string;
  jobId?: string;
  jobTitle?: string;
  createdAt: string;
}

export interface Question {
  id: string;
  text: string;
  category: 'technical' | 'hr' | 'project' | 'missing_skill';
  difficulty: 'easy' | 'medium' | 'hard';
  targetSkill: string;
}

export interface Interview {
  id: string;
  candidateId: string;
  candidateName: string;
  jobId: string;
  jobTitle: string;
  status: 'scheduled' | 'inprogress' | 'completed';
  questions: Question[];
  responses: string[];
  evaluation?: {
    scorecard: {
      technicalAccuracy: number;
      communication: number;
      confidence: number;
      overallScore: number;
    };
    feedback: string;
    biasCheck?: string;
    recommendation: 'strong_hire' | 'hire' | 'no_hire' | 'strong_no_hire';
    questionEvaluations?: Array<{
      questionId: string;
      score: number;
      feedback: string;
    }>;
  };
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  message: string;
  timestamp: string;
  read: boolean;
}

export interface DashboardStats {
  totalJobs: number;
  totalCandidates: number;
  totalInterviews: number;
  averageMatchScore: number;
}
