/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { Terminal, ShieldCheck, Activity } from 'lucide-react';

export interface AgentLog {
  agent: string;
  message: string;
  timestamp: string;
}

interface TerminalProps {
  logs: AgentLog[];
}

export default function AgentLogsTerminal({ logs }: TerminalProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="rounded-xl border border-gray-100 bg-gray-900 shadow-xl overflow-hidden flex flex-col h-[320px]">
      <div className="bg-gray-950 px-4 py-2 border-b border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-emerald-400 animate-pulse" />
          <span className="font-mono text-xs font-semibold text-emerald-400 tracking-wide">
            AI Agentic Workstream Console
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
          <span className="font-mono text-[10px] text-gray-400 uppercase">Coordinator Online</span>
        </div>
      </div>
      <div className="p-4 flex-1 overflow-y-auto font-mono text-xs text-gray-300 space-y-2 select-all">
        {logs.length === 0 ? (
          <div className="text-gray-500 italic flex flex-col items-center justify-center h-full gap-2">
            <Activity className="h-8 w-8 text-gray-700 animate-spin" />
            <span>Standing by. Waiting for workflow goals from recruiter or candidate acts...</span>
          </div>
        ) : (
          logs.map((log, idx) => {
            let badgeBg = 'bg-indigo-950/50 text-indigo-400 border-indigo-900';
            if (log.agent.includes('JD')) {
              badgeBg = 'bg-sky-950/50 text-sky-400 border-sky-900';
            } else if (log.agent.includes('Resume')) {
              badgeBg = 'bg-teal-950/50 text-teal-400 border-teal-900';
            } else if (log.agent.includes('Matching')) {
              badgeBg = 'bg-amber-950/50 text-amber-400 border-amber-900';
            } else if (log.agent.includes('Interview')) {
              badgeBg = 'bg-purple-950/50 text-purple-400 border-purple-900';
            } else if (log.agent.includes('Evaluation')) {
              badgeBg = 'bg-emerald-950/50 text-emerald-400 border-emerald-900';
            }

            return (
              <div key={idx} className="flex flex-col md:flex-row md:items-start gap-1 py-1 border-b border-gray-800/20 last:border-0 hover:bg-gray-800/10">
                <span className="text-gray-500 text-[10px] shrink-0 pt-0.5">
                  [{new Date(log.timestamp).toLocaleTimeString()}]
                </span>
                <span className={`inline-block px-1.5 py-0.5 text-[9px] font-bold rounded-md border uppercase shrink-0 ${badgeBg}`}>
                  {log.agent}
                </span>
                <span className="text-gray-200 ml-1 leading-relaxed">
                  {log.message}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
      <div className="bg-gray-950 px-4 py-1.5 border-t border-gray-850 flex items-center justify-between text-[10px] text-gray-500 font-mono">
        <div className="flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>Active Bias-Detection Filters applied</span>
        </div>
        <span>Actions: {logs.length} logged</span>
      </div>
    </div>
  );
}
