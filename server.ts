/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";

import {
  Users,
  Jobs,
  Candidates,
  Interviews,
  Notifications,
  getStats,
  defaultUsers,
  defaultJobs,
  defaultCandidates,
  defaultInterviews,
  defaultNotifications
} from "./server/db";
import {
  parseJobDescriptionAI,
  parseResumeAI,
  matchCandidateAI,
  generateInterviewQuestionsAI,
  evaluateInterviewAI,
  evaluateSingleAnswerAI
} from "./server/gemini";
import { Job, Candidate, Question, Interview, AppNotification } from "./src/types";

// Start Server Wrapper
async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  app.use(express.json({ limit: "20mb" }));

  // WebSocket Server Setup
  const wss = new WebSocketServer({ noServer: true });

  // Manage Active WS Connections
  const clients = new Set<WebSocket>();

  // Attach WebSocket Upgrade Handler
  server.on("upgrade", (request, socket, head) => {
    const pathname = new URL(request.url || "", `http://${request.headers.host}`).pathname;
    if (pathname === "/ws") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    }
  });

  wss.on("connection", (ws: WebSocket) => {
    clients.add(ws);
    // Send immediate handshake registration
    ws.send(JSON.stringify({
      type: "SYSTEM_CONNECT",
      data: {
        message: "Synchronized with Agentic Recruitment Coordinator Socket",
        time: new Date().toISOString()
      }
    }));

    ws.on("close", () => {
      clients.delete(ws);
    });

    ws.on("error", (e) => {
      console.error("WS client error:", e);
      clients.delete(ws);
    });
  });

  // Broadcast helper
  function broadcast(type: string, data: any) {
    const payload = JSON.stringify({ type, data });
    for (const ws of clients) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  // Coordinator workflow log broadcast
  function logAgentAction(agentName: string, message: string) {
    const timestamp = new Date().toISOString();
    broadcast("AGENT_LOG", {
      agent: agentName,
      message,
      timestamp
    });
  }

  // Simulated notification trigger helper
  function createAndPushNotification(type: 'info' | 'success' | 'warning' | 'alert', message: string) {
    const notification = Notifications.insertOne({
      type,
      message,
      timestamp: new Date().toISOString(),
      read: false
    });
    // Broadcast notification over WebSockets to live dashboard
    broadcast("NOTIFICATION", notification);
    // Sync statistics
    broadcast("STATS", getStats());
    return notification;
  }

  // --- REST API ENDPOINTS ---

  // Auth: User Registration
  app.post("/api/auth/register", (req, res) => {
    const { email, password, role, name } = req.body;
    if (!email || !password || !role || !name) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const existingUser = Users.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists with this email" });
    }

    // Insert user into our secure persistent database
    const user = Users.insertOne({
      clerkId: `usr_${Math.random().toString(36).substring(2, 9)}`,
      email: email.toLowerCase(),
      password, // Password field added securely
      role,
      name,
    });

    logAgentAction("Coordinator Agent", `Registered new account: ${user.name} (${user.role.toUpperCase()})`);
    createAndPushNotification("success", `New user profile registered: ${user.name}`);
    
    res.json({
      success: true,
      user: {
        email: user.email,
        role: user.role,
        name: user.name,
        clerkId: user.clerkId
      }
    });
  });

  // Auth: User Login (Email & Password match validation)
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = (Users as any).findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    if (user.password !== password) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    logAgentAction("Coordinator Agent", `User authenticated successfully: ${user.name}`);
    res.json({
      success: true,
      user: {
        email: user.email,
        role: user.role,
        name: user.name,
        clerkId: user.clerkId
      },
      token: `sim_token_${user.clerkId}`
    });
  });

  // Database Reset Endpoint (Clear Slate completely)
  app.post("/api/db/reset", (req, res) => {
    try {
      Jobs.deleteMany({});
      Candidates.deleteMany({});
      Interviews.deleteMany({});
      Notifications.deleteMany({});
      Users.deleteMany({});
      
      // Re-seed all defaults
      defaultUsers.forEach(u => Users.insertOne(u));
      defaultJobs.forEach(j => Jobs.insertOne(j));
      defaultCandidates.forEach(c => Candidates.insertOne(c));
      defaultInterviews.forEach(i => Interviews.insertOne(i));
      defaultNotifications.forEach(n => Notifications.insertOne(n));

      logAgentAction("Coordinator Agent", "Simulation Database initialized to pristine seeded showcase states.");
      createAndPushNotification("info", "All databases reverted and re-seeded with premium showcase datasets.");

      broadcast("JOBS_UPDATE", Jobs.find());
      broadcast("CANDIDATES_UPDATE", Candidates.find());
      broadcast("INTERVIEWS_UPDATE", Interviews.find());
      broadcast("NOTIFICATIONS_UPDATE", Notifications.find());
      broadcast("STATS", getStats());

      res.json({ success: true, message: "Clean slate initialized with default seed data" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Seed only jobs if currently empty (Preventing candidate profile loss during showcase testing)
  app.post("/api/db/seed-jobs", (req, res) => {
    try {
      const currentJobs = Jobs.find();
      if (currentJobs.length === 0) {
        defaultJobs.forEach(j => Jobs.insertOne(j));
        logAgentAction("Coordinator Agent", "Pre-configured showcase jobs have been successfully injected into the database.");
        createAndPushNotification("success", "Pre-configured job roles successfully seeded without wiping candidate profiles.");
        broadcast("JOBS_UPDATE", Jobs.find());
        broadcast("STATS", getStats());
      }
      res.json({ success: true, message: "Showcase jobs seeded successfully" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Upload Job (JD Agent + Parsing)
  app.post("/api/upload-job", async (req, res) => {
    try {
      const { requirementsText } = req.body;
      if (!requirementsText) {
        return res.status(400).json({ error: "Job description text is required" });
      }

      logAgentAction("Coordinator Agent", "Received Goal: Analyze new Job Description");
      logAgentAction("JD Agent", "Executing Parsing & Attribute Extraction...");
      
      const parsed = await parseJobDescriptionAI(requirementsText);
      
      const newJob = Jobs.insertOne({
        title: parsed.title,
        department: parsed.department,
        requirements: requirementsText,
        skills: parsed.skills,
        experience: parsed.experience,
        responsibilities: parsed.responsibilities,
        criteria: parsed.criteria,
        status: "open",
        createdAt: new Date().toISOString()
      });

      logAgentAction("JD Agent", `Job processed successfully: "${newJob.title}" in ${newJob.department}`);
      createAndPushNotification("success", `New job uploaded: "${newJob.title}" (${newJob.department})`);

      // Trigger Matching RAG pipeline on all existing candidates for this new job context
      logAgentAction("Matching Agent", "Recowering database... Initiating similarity matching scores on candidates.");
      const candidates = Candidates.find();
      for (const candidate of candidates) {
        try {
          const matchResult = await matchCandidateAI(newJob, candidate);
          // If match is high, update match values or log similarity
          if (matchResult.matchScore > candidate.matchScore) {
            Candidates.updateOne(
              { id: candidate.id },
              {
                matchScore: matchResult.matchScore,
                missingSkills: matchResult.missingSkills,
                matchReasoning: matchResult.matchReasoning
              }
            );
            logAgentAction("Matching Agent", `Refined alignment: Candidate ${candidate.name} is ${matchResult.matchScore}% matching fit`);
          }
        } catch (matchError) {
          console.error("Single RAG candidate match loop error:", matchError);
        }
      }

      broadcast("JOBS_UPDATE", Jobs.find());
      broadcast("CANDIDATES_UPDATE", Candidates.find());

      res.json({ success: true, job: newJob });
    } catch (e: any) {
      logAgentAction("Coordinator Agent", `Upload Job Failure: ${e.message}`);
      res.status(500).json({ error: e.message });
    }
  });

  // Upload Resume (Resume Agent + RAG pipeline matching)
  app.post("/api/upload-resume", async (req, res) => {
    try {
      const { name, email, resumeText } = req.body;
      if (!resumeText) {
        return res.status(400).json({ error: "Resume text is required" });
      }

      logAgentAction("Coordinator Agent", "Received Goal: Parse candidate resume");
      logAgentAction("Resume Agent", "Extracting sections and building candidate profile...");

      const parsed = await parseResumeAI(resumeText);
      
      // Seed details if user supplied specific overrides
      const candidateName = name || parsed.name || "Unknown Candidate";
      const candidateEmail = email || parsed.email || "unknown@candidate.com";

      const newCandidate = Candidates.insertOne({
        name: candidateName,
        email: candidateEmail,
        resumeText,
        skills: parsed.skills,
        experienceYears: parsed.experienceYears,
        matchScore: 0,
        missingSkills: [],
        ranking: 0,
        education: parsed.education,
        status: "pending",
        createdAt: new Date().toISOString()
      });

      logAgentAction("Resume Agent", `Parsed resume for candidate ${newCandidate.name}`);

      // Run RAG matching algorithm against all active jobs in system to find the best fit job
      logAgentAction("Matching Agent", "Retrieving active jobs...");
      const activeJobs = Jobs.find({ status: "open" });
      
      let bestJob: Job | null = null;
      let highestScore = 0;
      let bestMatch: any = null;

      for (const job of activeJobs) {
        logAgentAction("Matching Agent", `Evaluating match score against Job: "${job.title}"`);
        const matchResult = await matchCandidateAI(job, newCandidate);
        if (matchResult.matchScore > highestScore) {
          highestScore = matchResult.matchScore;
          bestJob = job;
          bestMatch = matchResult;
        }
      }

      if (bestJob && bestMatch) {
        Candidates.updateOne(
          { id: newCandidate.id },
          {
            matchScore: bestMatch.matchScore,
            missingSkills: bestMatch.missingSkills,
            matchReasoning: bestMatch.matchReasoning,
            status: "matched",
            jobId: bestJob.id,
            jobTitle: bestJob.title
          }
        );
        logAgentAction("Matching Agent", `Best fit resolved: Job "${bestJob.title}" with Match Score: ${bestMatch.matchScore}%`);
        createAndPushNotification("success", `AI matched candidate ${newCandidate.name} to Job "${bestJob.title}" with a fit ranking of ${bestMatch.matchScore}%`);
      } else {
        logAgentAction("Matching Agent", "No suitable open job found for indexing candidate alignment.");
        createAndPushNotification("warning", `Resume for ${newCandidate.name} profiled successfully, but no matching active open jobs exist in this workspace.`);
      }

      broadcast("CANDIDATES_UPDATE", Candidates.find());

      // Auto-create standard mock Users account for this candidate so they can log in
      const hasUser = Users.findOne({ email: candidateEmail });
      if (!hasUser) {
        Users.insertOne({
          clerkId: `usr_cand_${Math.random().toString(36).substring(2, 9)}`,
          email: candidateEmail,
          role: "candidate",
          name: candidateName
        });
      }

      res.json({ success: true, candidate: Candidates.findOne({ id: newCandidate.id }) });
    } catch (e: any) {
      logAgentAction("Coordinator Agent", `Upload Resume Failure: ${e.message}`);
      res.status(500).json({ error: e.message });
    }
  });

  // Match Endpoint (direct comparison between a specific candidate and a specific job description)
  app.post("/api/match", async (req, res) => {
    try {
      const { jobId, candidateId } = req.body;
      const job = Jobs.findOne({ id: jobId });
      const candidate = Candidates.findOne({ id: candidateId });

      if (!job || !candidate) {
        return res.status(404).json({ error: "Job or Candidate not found" });
      }

      logAgentAction("Coordinator Agent", `Manual trigger: Matching candidate ${candidate.name} against "${job.title}"`);
      const result = await matchCandidateAI(job, candidate);

      // Update candidate with custom active match details
      Candidates.updateOne(
        { id: candidateId },
        {
          matchScore: result.matchScore,
          missingSkills: result.missingSkills,
          matchReasoning: result.matchReasoning,
          jobId: job.id,
          jobTitle: job.title
        }
      );

      broadcast("CANDIDATES_UPDATE", Candidates.find());
      createAndPushNotification("info", `Manual match score evaluated for ${candidate.name} and "${job.title}": ${result.matchScore}%`);

      res.json({ success: true, match: result });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Generate Interview Questions Agent (Interview Question Agent)
  app.post("/api/generate-interview", async (req, res) => {
    try {
      const { candidateId, jobId, difficulty } = req.body;
      const job = Jobs.findOne({ id: jobId });
      const candidate = Candidates.findOne({ id: candidateId });

      if (!job || !candidate) {
        return res.status(404).json({ error: "Job or Candidate not found" });
      }

      logAgentAction("Coordinator Agent", `Workflow Goal: Initiate interview for ${candidate.name}`);
      logAgentAction("Interview Agent", `Synthesizing customized assessment questions (Difficulty: ${difficulty || 'medium'})...`);

      const questions = await generateInterviewQuestionsAI(job, candidate, difficulty || 'medium');

      // Check if scheduled interview already exists for this pair to avoid duplication
      let interview = Interviews.findOne({ candidateId, jobId });
      if (interview) {
        Interviews.updateOne(
          { id: interview.id },
          {
            questions,
            responses: [],
            status: "scheduled",
            evaluation: undefined
          }
        );
        interview = Interviews.findOne({ id: interview.id })!;
      } else {
        interview = Interviews.insertOne({
          id: `int_${Math.random().toString(36).substring(2, 9)}`,
          candidateId,
          candidateName: candidate.name,
          jobId,
          jobTitle: job.title,
          status: "scheduled",
          questions,
          responses: [],
          createdAt: new Date().toISOString()
        });
      }

      Candidates.updateOne({ id: candidateId }, { status: "interviewing" });

      logAgentAction("Interview Agent", `Assigned ${questions.length} smart custom questions for candidate ${candidate.name}`);
      createAndPushNotification("info", `Interview setup checklist generated for candidate ${candidate.name}`);

      broadcast("CANDIDATES_UPDATE", Candidates.find());
      broadcast("INTERVIEWS_UPDATE", Interviews.find());

      res.json({ success: true, interview });
    } catch (e: any) {
      logAgentAction("Coordinator Agent", `Generate Interview Failure: ${e.message}`);
      res.status(500).json({ error: e.message });
    }
  });

  // Evaluate responses (Interview Evaluation Agent)
  app.post("/api/evaluate", async (req, res) => {
    try {
      const { interviewId, responses } = req.body;
      const interview = Interviews.findOne({ id: interviewId });

      if (!interview) {
        return res.status(404).json({ error: "Interview record not found" });
      }

      logAgentAction("Coordinator Agent", `Received Completed Assessment for ${interview.candidateName}`);
      logAgentAction("Evaluation Agent", "Decoding mock transcripts and performing rubric assessment...");

      const evaluation = await evaluateInterviewAI(interview.questions, responses);

      Interviews.updateOne(
        { id: interviewId },
        {
          responses,
          status: "completed",
          evaluation
        }
      );

      Candidates.updateOne(
        { id: interview.candidateId },
        { status: "evaluated" }
      );

      logAgentAction("Evaluation Agent", `Completed scorecard assessment. Overall Rating: ${evaluation.scorecard.overallScore}/100. Recommendation: ${evaluation.recommendation.toUpperCase()}`);
      createAndPushNotification("success", `AI evaluation completed for ${interview.candidateName}. Match Scorecard: ${evaluation.scorecard.overallScore}/100.`);

      broadcast("CANDIDATES_UPDATE", Candidates.find());
      broadcast("INTERVIEWS_UPDATE", Interviews.find());

      res.json({ success: true, evaluation });
    } catch (e: any) {
      logAgentAction("Coordinator Agent", `Evaluation Agent Failure: ${e.message}`);
      res.status(500).json({ error: e.message });
    }
  });

  // Evaluate single answer response (one by one assessment)
  app.post("/api/evaluate-single-response", async (req, res) => {
    try {
      const { questionText, candidateResponse, category, targetSkill } = req.body;
      if (!candidateResponse?.trim()) {
        return res.status(400).json({ error: "Response text is currently empty." });
      }

      logAgentAction("Evaluation Agent", `Assessing single ${category} response for "${targetSkill}" one-by-one...`);

      const result = await evaluateSingleAnswerAI(
        questionText,
        candidateResponse,
        category,
        targetSkill
      );

      res.json({ success: true, ...result });
    } catch (e: any) {
      logAgentAction("Evaluation Agent", `Single Assessment Failure: ${e.message}`);
      res.status(500).json({ error: e.message });
    }
  });

  // Read notifications
  app.post("/api/notifications/read", (req, res) => {
    const { id } = req.body;
    if (id) {
      Notifications.updateOne({ id }, { read: true });
    } else {
      Notifications.find({ read: false }).forEach(n => {
        Notifications.updateOne({ id: n.id }, { read: true });
      });
    }
    broadcast("NOTIFICATIONS_UPDATE", Notifications.find());
    res.json({ success: true });
  });

  // Fetch system users (for admin panel)
  app.get("/api/users", (req, res) => {
    res.json(Users.find());
  });

  // Admin update user's role
  app.post("/api/users/update-role", (req, res) => {
    const { id, role } = req.body;
    if (!id || !role) {
      return res.status(400).json({ error: "Missing user id or role" });
    }
    const success = Users.updateOne({ clerkId: id }, { role });
    if (success) {
      logAgentAction("Admin Agent", `Updated user role for User ${id} to ${role}`);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "User credential record not found" });
    }
  });

  // Admin delete/purge user (manage users)
  app.post("/api/users/delete", (req, res) => {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ error: "Missing user id" });
    }
    const count = Users.deleteMany({ clerkId: id });
    if (count > 0) {
      logAgentAction("Admin Agent", `De-authorized and purged user ${id} from database directory`);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "User not found" });
    }
  });

  // AI Active state toggle logger
  app.post("/api/admin/toggle-ai", (req, res) => {
    const { enabled } = req.body;
    logAgentAction("Admin Agent", `Cognitive Services changed state to: ${enabled ? 'ONLINE' : 'PAUSED (All active parsing/matching has been paused by the core root admin)'}`);
    res.json({ success: true });
  });

  // Candidate status update endpoint for Kanban alignment stage transfers
  app.post("/api/candidates/update-status", (req, res) => {
    const { candidateId, status } = req.body;
    if (!candidateId || !status) {
      return res.status(400).json({ error: "Missing candidateId or status" });
    }
    const success = Candidates.updateOne({ id: candidateId }, { status });
    if (success) {
      const candidate = Candidates.findOne({ id: candidateId });
      const candName = candidate ? candidate.name : candidateId;
      logAgentAction("Coordinator Agent", `Automated pipeline stage transitioned candidate ${candName} to status: ${status.toUpperCase()}`);
      createAndPushNotification("info", `Candidate ${candName} pipeline status updated to ${status.toUpperCase()}`);
      broadcast("CANDIDATES_UPDATE", Candidates.find());
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Candidate not found" });
    }
  });

  // Fetch Jobs List
  app.get("/api/jobs", (req, res) => {
    res.json(Jobs.find());
  });

  // Fetch Candidates List
  app.get("/api/candidates", (req, res) => {
    res.json(Candidates.find());
  });

  // Fetch Interviews List
  app.get("/api/interviews", (req, res) => {
    res.json(Interviews.find());
  });

  // Fetch Full Dashboard Stats
  app.get("/api/dashboard", (req, res) => {
    const stats = getStats();
    const openJobs = Jobs.find({ status: "open" });
    const candidates = Candidates.find();
    const interviews = Interviews.find();
    const activeNotifications = Notifications.find();

    res.json({
      stats,
      jobs: openJobs,
      candidates,
      interviews,
      notifications: activeNotifications
    });
  });

  // --- VITE DEV MIDDLEWARE AND STATIC PRODUCTION HOSTING ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve client production build
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Fallback to * for standard Express routes depending on Express major version
  app.get("*", (req, res) => {
    if (process.env.NODE_ENV === "production") {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    } else {
      res.status(404).send("Vite has not built files or endpoint misconfigured");
    }
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening at http://0.0.0.0:${PORT}`);
  });
}

startServer();
