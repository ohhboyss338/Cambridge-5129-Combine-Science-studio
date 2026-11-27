import React, { useState } from 'react';
import { ArrowRight, Atom, BookOpen, Dna, Trophy, Zap } from 'lucide-react';
import type { StudentProfile } from '../types.ts';

interface AuthGateProps {
  onAuthenticated: (token: string, student: StudentProfile) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, className, passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed. Please check your details.');
        setLoading(false);
        return;
      }
      onAuthenticated(data.token, data.student);
    } catch {
      setError('Unable to reach the server. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Cambridge 5129 Studio
          </span>
          <div className="hidden md:flex items-center gap-3 text-xs text-slate-500">
            <span>Cambridge O Level Combined Science 5129</span>
            <span aria-hidden="true">·</span>
            <span>2029 Syllabus</span>
            <span aria-hidden="true">·</span>
            <span>Biology, Chemistry & Physics</span>
          </div>
          <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
            Student Portal
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-10 items-stretch">
        {/* Left column: Syllabus Overview & Scientific Preview */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="text-xs font-medium text-emerald-700">
              Cambridge O Level Combined Science · Syllabus 5129 (2029)
            </p>
            <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 text-balance leading-[1.1]">
              Master Biology, Chemistry, and Physics in one structured studio.
            </h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
              Study concise syllabus bullet notes and interactive mind maps, rotate real 3D biological structures 360°, and compete in randomized 15-question timed quizzes ranked by your name and class.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Dna className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-slate-900">Biology</h2>
                <p className="text-xs text-slate-500 mt-1">Topics 1–12 · Includes 7 interactive 3D models & diagrams</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                <Atom className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-slate-900">Chemistry</h2>
                <p className="text-xs text-slate-500 mt-1">Topics 13–22 · Qualitative tests, bonding & organic</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-slate-900">Physics</h2>
                <p className="text-xs text-slate-500 mt-1">Topics 23–27 · Motion, thermal, waves, circuits & nuclear</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 grid sm:grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900">27 Syllabus Topics</p>
                <p className="text-xs text-slate-500 mt-0.5">Short notes + interactive mind maps per topic</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Dna className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900">7 Real 3D Models</p>
                <p className="text-xs text-slate-500 mt-0.5">360° spin, zoom, labels & definitions</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Trophy className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900">5-Min Timed Quizzes</p>
                <p className="text-xs text-slate-500 mt-0.5">15 random questions, no repeats, class rankings</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Sign Up / Log In Form */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Sign Up
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Log In
              </button>
            </div>

            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {mode === 'signup' ? 'Create Your Student Profile' : 'Welcome Back'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {mode === 'signup'
                  ? 'Register with your name and class to track quiz history and appear on class rankings.'
                  : 'Enter your registered student name and class to continue.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="student-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Student Name
                </label>
                <input
                  id="student-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Amina Rahman"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="student-class" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Class
                </label>
                <input
                  id="student-class"
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. 4 Science A"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="student-passcode" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Passcode <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  id="student-passcode"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={mode === 'signup' ? 'Optional 4+ character PIN' : 'Enter PIN if you set one'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{loading ? 'Please wait...' : mode === 'signup' ? 'Sign Up & Enter Studio' : 'Log In to Studio'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="text-xs text-slate-500 mt-5 text-center">
              Your scores are ranked per topic and overall using your Student Name and Class.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
