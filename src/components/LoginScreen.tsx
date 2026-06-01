import React, { useState } from 'react';
import { Mail, Lock, User, Briefcase, KeyRound, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: { email: string; role: 'recruiter' | 'candidate' | 'admin'; name: string }) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'recruiter' | 'candidate' | 'admin'>('recruiter');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const body = isLogin 
        ? { email, password }
        : { email, password, name, role };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-150 shadow-xl overflow-hidden">
        {/* Top Header Card Info Banner */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-750 p-6 text-center text-white relative">
          <div className="absolute right-4 top-4 hidden md:flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded text-[9px] font-mono tracking-widest font-bold">
            <Sparkles className="h-3 w-3 " />
            <span>SECURE JWT v2</span>
          </div>
          <div className="inline-flex items-center justify-center h-12 w-12 bg-white/10 rounded-xl mb-3">
            <KeyRound className="h-6 w-6 text-indigo-100" />
          </div>
          <h2 className="font-sans font-black text-2xl tracking-tight leading-none">InterviewOS</h2>
          <p className="text-xs text-indigo-150 mt-1.5 font-medium leading-relaxed">
            Real-time Agentic Recruitment Vetting Command System
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-gray-100 bg-gray-50/50">
          <button
            onClick={() => { setIsLogin(true); setError(null); }}
            className={`flex-1 py-3 text-center text-xs font-bold transition-all hover:cursor-pointer ${
              isLogin 
                ? 'bg-white text-indigo-650 border-b-2 border-indigo-600' 
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Sign In Account
          </button>
          <button
            onClick={() => { setIsLogin(false); setError(null); }}
            className={`flex-1 py-3 text-center text-xs font-bold transition-all hover:cursor-pointer ${
              !isLogin 
                ? 'bg-white text-indigo-650 border-b-2 border-indigo-600' 
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Register / Sign Up
          </button>
        </div>

        {/* Error notification banner */}
        {error && (
          <div className="m-5 mb-0 flex items-start gap-2 bg-rose-50 border border-rose-100 text-rose-800 text-[11px] p-3 rounded-xl font-bold leading-normal">
            <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Body block */}
        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-4">
          
          {/* Email input field */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-mono font-black text-gray-500 tracking-wider block">
              Work Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="email"
                required
                placeholder="you@platform.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-xl text-xs font-medium bg-gray-50/20 hover:bg-white focus:bg-white border-gray-250 focus:border-indigo-500 focus:outline-none transition-all placeholder:text-gray-300"
              />
            </div>
          </div>

          {/* Password Input field */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-mono font-black text-gray-500 tracking-wider block">
              Access Secret Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="password"
                required
                placeholder="●●●●●●●●"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-xl text-xs font-medium bg-gray-50/20 hover:bg-white focus:bg-white border-gray-250 focus:border-indigo-500 focus:outline-none transition-all placeholder:text-gray-300"
              />
            </div>
          </div>

          {/* Registration Extra Fields */}
          {!isLogin && (
            <>
              {/* Full Name input */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono font-black text-gray-500 tracking-wider block">
                  Full Account Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    required
                    placeholder="E.g. Sarah Jenkins"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border rounded-xl text-xs font-medium bg-gray-50/20 hover:bg-white focus:bg-white border-gray-250 focus:border-indigo-500 focus:outline-none transition-all placeholder:text-gray-300"
                  />
                </div>
              </div>

              {/* Workspace Role Option select */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono font-black text-gray-500 tracking-wider block">
                  Assign Workspace Role Privileges
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full pl-9 pr-4 py-2 border rounded-xl text-xs font-medium bg-gray-50/20 hover:bg-white focus:bg-white border-gray-250 focus:border-indigo-500 focus:outline-none transition-all hover:cursor-pointer"
                  >
                    <option value="recruiter">Technical Recruiter Executive (Sarah Jenkins Panel)</option>
                    <option value="candidate">Vetting Challenge Candidate (Profile Interactive)</option>
                    <option value="admin">System Administrator Executive (Root Administrator)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors font-sans hover:cursor-pointer disabled:bg-indigo-400"
          >
            {isLoading ? 'Verifying Credentials...' : (isLogin ? 'Log In Secure Session' : 'Create & Register Account')}
          </button>
          
          <div className="flex items-center justify-center gap-1.5 pt-2 text-[9px] text-gray-400 font-mono">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
            <span>Biometric End-to-End Encryption Protected Session.</span>
          </div>
        </form>
      </div>
    </div>
  );
}
