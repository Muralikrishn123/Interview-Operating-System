/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import { User, Job, Candidate, Interview, AppNotification, DashboardStats } from '../src/types';

const DATA_DIR = path.join(process.cwd(), 'data');

// Core Collection Helper to simulate MONGODB
export class MockCollection<T extends { id?: string; _id?: string }> {
  private filePath: string;
  private memoryCache: T[] = [];

  constructor(collectionName: string, private defaultSeed: T[] = []) {
    this.filePath = path.join(DATA_DIR, `${collectionName}.json`);
    this.load();
  }

  private load() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(this.filePath)) {
        const data = fs.readFileSync(this.filePath, 'utf-8');
        this.memoryCache = JSON.parse(data);
        // Automatically populate with default seeds if loaded list is empty and seeds exist
        if (this.memoryCache.length === 0 && this.defaultSeed.length > 0) {
          this.memoryCache = [...this.defaultSeed];
          this.save();
        }
      } else {
        this.memoryCache = [...this.defaultSeed];
        this.save();
      }
    } catch (e) {
      console.error(`Error loading collection ${this.filePath}:`, e);
      this.memoryCache = [...this.defaultSeed];
    }
  }

  private save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(this.filePath, JSON.stringify(this.memoryCache, null, 2), 'utf-8');
    } catch (e) {
      console.error(`Error saving collection ${this.filePath}:`, e);
    }
  }

  find(filter: Partial<T> = {}): T[] {
    this.load();
    return this.memoryCache.filter((item: any) => {
      for (const key in filter) {
        if (item[key] !== filter[key]) return false;
      }
      return true;
    });
  }

  findOne(filter: Partial<T>): T | null {
    const items = this.find(filter);
    return items.length > 0 ? items[0] : null;
  }

  insertOne(item: Omit<T, 'id'> & { id?: string }): T {
    this.load();
    const newItem = {
      ...item,
      id: item.id || Math.random().toString(36).substring(2, 11),
    } as unknown as T;
    this.memoryCache.push(newItem);
    this.save();
    return newItem;
  }

  updateOne(filter: Partial<T>, updates: Partial<T>): boolean {
    this.load();
    const item = this.findOne(filter);
    if (!item) return false;

    const idx = this.memoryCache.findIndex((i: any) => i.id === (item as any).id);
    if (idx === -1) return false;

    this.memoryCache[idx] = {
      ...this.memoryCache[idx],
      ...updates,
    };
    this.save();
    return true;
  }

  deleteMany(filter: Partial<T> = {}): number {
    this.load();
    const originalLength = this.memoryCache.length;
    if (Object.keys(filter).length === 0) {
      this.memoryCache = [];
    } else {
      this.memoryCache = this.memoryCache.filter((item: any) => {
        for (const key in filter) {
          if (item[key] === filter[key]) return false;
        }
        return true;
      });
    }
    this.save();
    return originalLength - this.memoryCache.length;
  }

  count(): number {
    this.load();
    return this.memoryCache.length;
  }
}

// Seed Data for Collections
export const defaultUsers: User[] = [
  {
    clerkId: 'usr_recruiter1',
    email: 'recruiter@platform.com',
    role: 'recruiter',
    name: 'Sarah Jenkins (Recruiter)'
  },
  {
    clerkId: 'usr_cand_alice',
    email: 'alice@candidate.com',
    role: 'candidate',
    name: 'Alice Vance'
  },
  {
    clerkId: 'usr_cand_bob',
    email: 'bob@candidate.com',
    role: 'candidate',
    name: 'Bob Carter'
  }
];

export const defaultJobs: Job[] = [
  {
    id: 'job_1',
    title: 'Senior React Developer',
    department: 'Engineering',
    requirements: 'We are looking for a Senior React Developer to join our core product team. You will build highly responsive, performant client-side dashboards using React 18, TypeScript, and Tailwind CSS. Experience with state management (Zustand) and Vite is highly desired.',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Zustand', 'Vite'],
    experience: '5+ years',
    responsibilities: [
      'Design elegant, fluid frontend components',
      'Optimize client performance and bundle size',
      'Collaborate on REST API contracts and WebSocket integrations'
    ],
    criteria: [
      'Proficient in React 18 and state hooks',
      'Expert understanding of TypeScript typed contracts',
      'Experience with fast bundlers like Vite'
    ],
    status: 'open',
    createdAt: new Date().toISOString()
  },
  {
    id: 'job_2',
    title: 'Backend Node.js Architect',
    department: 'Platform Engineering',
    requirements: 'Seeking a Backend Architect to design scalable Node.js microservices. Deep experience with Express.js, MongoDB or Firestore, WebSockets, and secure API gateways is required. Must be passionate about type safety and zero-latency pipelines.',
    skills: ['Node.js', 'Express', 'MongoDB', 'WebSockets', 'TypeScript'],
    experience: '7+ years',
    responsibilities: [
      'Design modular, performant Express routers and controllers',
      'Engineer real-time WebSocket communication modules',
      'Secure REST APIs with standard authorization filters'
    ],
    criteria: [
      'Expert in TypeScript backend models',
      'Deep knowledge of asynchronous event streams',
      'Familiar with document database indexing'
    ],
    status: 'open',
    createdAt: new Date().toISOString()
  }
];

export const defaultCandidates: Candidate[] = [
  {
    id: 'cand_alice',
    name: 'Alice Vance',
    email: 'alice@candidate.com',
    resumeText: 'ALICE VANCE\nEmail: alice@candidate.com\nPhone: (555) 019-2834\nEducation: B.S. Computer Science, Stanford University\n\nPROFESSIONAL SUMMARY:\nEnergetic Senior Front-End Developer with 6+ years of expertise designing and building fluid React applications. Proficient in TypeScript, Tailwind CSS, State Management (Zustand, Redux), and REST APIs.\n\nCOMPETENCIES:\n- React & modern hooks\n- TypeScript typed contracts\n- Tailwind UI spacing & layout design\n- State stores (Zustand, Redux)\n\nWORK HISTORY:\n- Senior Front-End Dev at CloudScale Inc (2023 - Present):\n  * Rewrote core analytics dashboard in React 18, reducing bundle size by 35%.\n  * Configured Tailwind layout grids and micro-animations.\n- UI Architect at WebCraft Studio (2020 - 2023):\n  * Built fluid web applications with seamless client state managers.',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Zustand'],
    experienceYears: 6,
    matchScore: 92,
    missingSkills: ['Vite'],
    ranking: 1,
    education: 'B.S. Computer Science, Stanford University',
    status: 'matched',
    matchReasoning: 'Alice possesses exceptional frontend credentials including direct expertise in React 18, TypeScript, and state management via Zustand. She lacks explicit Vite mention on her resume, which is a minor gap easily resolved with her active build tools aptitude.',
    jobId: 'job_1',
    jobTitle: 'Senior React Developer',
    createdAt: new Date().toISOString()
  },
  {
    id: 'cand_bob',
    name: 'Bob Carter',
    email: 'bob@candidate.com',
    resumeText: 'BOB CARTER\nEmail: bob@candidate.com\nPhone: (555) 045-8821\nEducation: M.S. Software Engineering, MIT\n\nPROFESSIONAL SUMMARY:\nBackend engineer specializing in highly robust Express servers, MongoDB clusters, and asynchronous API architectures. Proficient in TypeScript, system security protocols, and event-based architectures.\n\nCOMPETENCIES:\n- Node.js & modular Express schemas\n- MongoDB clustering & indexes\n- TypeScript types safety\n- Secure API middleware pipelines\n\nWORK HISTORY:\n- Staff Systems Architect at CoreAPI Corp (2021 - Present):\n  * Architected transactional Node services processing 10k RPS.\n  * Scaled cluster configurations for document query caches.',
    skills: ['Node.js', 'Express', 'MongoDB', 'TypeScript'],
    experienceYears: 8,
    matchScore: 88,
    missingSkills: ['WebSockets'],
    ranking: 2,
    education: 'M.S. Software Engineering, MIT',
    status: 'interviewing',
    matchReasoning: 'Bob is an outstanding backend developer with expert credentials in Node.js, Express, and database indexing. Although he does not explicitly outline real-time WebSockets libraries, his strong foundational background will make adaptation seamless.',
    jobId: 'job_2',
    jobTitle: 'Backend Node.js Architect',
    createdAt: new Date().toISOString()
  },
  {
    id: 'cand_charlie',
    name: 'Charlie Dixon',
    email: 'charlie@candidate.com',
    resumeText: 'CHARLIE DIXON\nEmail: charlie@candidate.com\nPhone: (555) 091-7733\nEducation: self-taught bootcamp\n\nPROFESSIONAL SUMMARY:\nGeneralist developer focused on Python, django servers, and simple relational schemas. Enthusiastic to transition into React or Node.js platform teams.',
    skills: ['Python', 'Django', 'SQL'],
    experienceYears: 2,
    matchScore: 40,
    missingSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js'],
    ranking: 3,
    education: 'Full-Stack Bootcamp Certificate',
    status: 'pending',
    matchReasoning: 'Charlie has Python and database fundamentals but lacks the core frontend (React, TypeScript, Tailwind) or architect Node platforms required for the listed roles. Highly recommended for a junior generalist track or internal onboarding academy.',
    createdAt: new Date().toISOString()
  }
];

export const defaultInterviews: Interview[] = [
  {
    id: 'int_bob',
    candidateId: 'cand_bob',
    candidateName: 'Bob Carter',
    jobId: 'job_2',
    jobTitle: 'Backend Node.js Architect',
    status: 'scheduled',
    questions: [
      {
        id: 'q_b1',
        text: 'Based on your experience with Node.js and Express, how do you schedule asynchronous tasks while preventing memory leaks or blocking the event loop?',
        category: 'technical',
        difficulty: 'medium',
        targetSkill: 'Node.js'
      },
      {
        id: 'q_b2',
        text: 'The Backend Architect role lists WebSockets as a key responsibility. How would you design a heartbeat/reconnection strategy for a secure production WebSocket server?',
        category: 'missing_skill',
        difficulty: 'medium',
        targetSkill: 'WebSockets'
      },
      {
        id: 'q_b3',
        text: 'Tell us about a time you had a significant architectural disagreement with a product leader. How did you resolve the deadlock objectively?',
        category: 'hr',
        difficulty: 'medium',
        targetSkill: 'Collaboration'
      },
      {
        id: 'q_b4',
        text: 'Walk us through the schema configuration and read/write scaling strategy of a MongoDB database you managed at scale.',
        category: 'project',
        difficulty: 'medium',
        targetSkill: 'MongoDB'
      }
    ],
    responses: [],
    createdAt: new Date().toISOString()
  }
];

export const defaultNotifications: AppNotification[] = [
  {
    id: 'not_1',
    type: 'success',
    message: 'Landed alignment evaluation: Alice Vance is 92% fit for Senior React Developer.',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    read: false
  },
  {
    id: 'not_2',
    type: 'info',
    message: 'Technical interview scheduler compiled questions for Bob Carter.',
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    read: false
  }
];

// DB Instances
export const Users = new MockCollection<User>('users', defaultUsers);
export const Jobs = new MockCollection<Job>('jobs', defaultJobs);
export const Candidates = new MockCollection<Candidate>('candidates', defaultCandidates);
export const Interviews = new MockCollection<Interview>('interviews', defaultInterviews);
export const Notifications = new MockCollection<AppNotification>('notifications', defaultNotifications);

export function getStats(): DashboardStats {
  const allJobs = Jobs.find();
  const allCandidates = Candidates.find();
  const allInterviews = Interviews.find();

  const openJobs = allJobs.filter(j => j.status === 'open').length;
  const matchScores = allCandidates.filter(c => c.matchScore > 0).map(c => c.matchScore);
  const averageMatchScore = matchScores.length > 0 
    ? Math.round(matchScores.reduce((a, b) => a + b, 0) / matchScores.length)
    : 0;

  return {
    totalJobs: openJobs,
    totalCandidates: allCandidates.length,
    totalInterviews: allInterviews.length,
    averageMatchScore
  };
}
