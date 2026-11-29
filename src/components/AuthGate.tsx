import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  CheckCircle2,
  Dna,
  GraduationCap,
  Mail,
  ShieldCheck,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  loginStudent,
  loginTeacher,
  mapFirebaseAuthError,
  sendPasswordReset,
  signUpStudent,
  signUpTeacher,
} from '../services/authService.ts';
import type { StudentProfile, UserRole } from '../types.ts';

interface AuthGateProps {
  onAuthenticated: (profile: StudentProfile) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [role, setRole] = useState<UserRole>('student');
  const [mode, setMode] = useState<'signup' | 'login' | 'reset'>('signup');
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [teacherCode, setTeacherCode] = useState('');
  const [error, setError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSuccess('');
    setLoading(true);
    try {
      if (mode === 'reset') {
        const targetEmail = email.trim();
        await sendPasswordReset(targetEmail);
        setResetSuccess(
          `Password reset email sent to ${targetEmail}. Please check your inbox and spam folder, follow the link to set a new password, then return here to log in.`
        );
        return;
      }

      let profile: StudentProfile;
      if (role === 'teacher') {
        profile =
          mode === 'signup'
            ? await signUpTeacher({ name, email, password, teacherCode })
            : await loginTeacher({ email, password, teacherCode });
      } else {
        profile =
          mode === 'signup'
            ? await signUpStudent({ name, className, email, password })
            : await loginStudent({ email, password });
      }
      onAuthenticated(profile);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    setResetSuccess('');
    setTeacherCode('');
  };

  return (
    <div className="min-h-screen text-slate-900 flex flex-col">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-sky-500 to-indigo-500" />
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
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
          <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
            {role === 'teacher' ? 'Teacher Admin Portal' : 'Student Portal'}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 lg:py-14 grid lg:grid-cols-12 gap-10 items-stretch">
        {/* Left column: Syllabus Overview & Scientific Preview */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="text-xs font-semibold text-emerald-700">
              Cambridge O Level Combined Science · Syllabus 5129 (2029)
            </p>
            <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 text-balance leading-[1.1]">
              Master Biology, Chemistry, and Physics in one structured studio.
            </h1>
            <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
              Study concise syllabus bullet notes and interactive mind maps, rotate real 3D biological structures 360°, play 4 syllabus science games, and compete in randomized 15-question timed quizzes ranked by your name and class.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-emerald-50/90 to-white border border-emerald-200/80 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                <Dna className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900">Biology</h2>
                <p className="text-xs text-slate-600 mt-1">Topics 1–12 · Includes 7 interactive 3D models & diagrams</p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-sky-50/90 to-white border border-sky-200/80 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
                <Atom className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900">Chemistry</h2>
                <p className="text-xs text-slate-600 mt-1">Topics 13–22 · Qualitative tests, bonding & organic</p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-50/90 to-white border border-indigo-200/80 rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900">Physics</h2>
                <p className="text-xs text-slate-600 mt-1">Topics 23–27 · Motion, thermal, waves, circuits & nuclear</p>
              </div>
            </div>
          </div>

          <div className="bg-white/95 border border-slate-200 rounded-2xl p-5 grid sm:grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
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
                <p className="text-sm font-semibold text-slate-900">Quizzes & 4 Games</p>
                <p className="text-xs text-slate-500 mt-0.5">5-min quizzes, 4 science games & class rankings</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Role Switcher + Sign Up / Log In Form */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            {/* Role Toggle: Student (No Code) vs Teacher (Admin Code Required) */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                type="button"
                onClick={() => handleRoleChange('student')}
                className={`py-2.5 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  role === 'student'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => handleRoleChange('teacher')}
                className={`py-2.5 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  role === 'teacher'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Teacher (Admin)</span>
              </button>
            </div>

            {/* Auth Mode Toggle: Sign Up vs Log In */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setResetSuccess('');
                }}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {role === 'teacher' ? 'Teacher Sign Up' : 'Student Sign Up'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setResetSuccess('');
                }}
                className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'login' || mode === 'reset'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {role === 'teacher' ? 'Teacher Log In' : 'Log In'}
              </button>
            </div>

            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {mode === 'reset'
                  ? 'Reset Your Password'
                  : role === 'teacher'
                    ? mode === 'signup'
                      ? 'Register Teacher Admin'
                      : 'Teacher Admin Sign In'
                    : mode === 'signup'
                      ? 'Create Your Student Profile'
                      : 'Welcome Back'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {mode === 'reset'
                  ? 'Enter your registered email address to receive a password reset link.'
                  : role === 'teacher'
                    ? 'Enter your teacher credentials and admin access code to manage students, quizzes, and app controls.'
                    : mode === 'signup'
                      ? 'Register with your name, class, email, and password to track quiz history and class rankings.'
                      : 'Sign in with your registered student email and password to continue.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="account-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    {role === 'teacher' ? 'Teacher Name' : 'Student Name'}
                  </label>
                  <input
                    id="account-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={role === 'teacher' ? 'Enter teacher name' : 'Enter student name'}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
              )}

              {role === 'student' && mode === 'signup' && (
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
                    placeholder="Enter your class"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
              )}

              <div>
                <label htmlFor="account-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="account-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>

              {mode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="account-password" className="block text-sm font-medium text-slate-700">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset');
                          setError('');
                          setResetSuccess('');
                        }}
                        className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="account-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
              )}

              {role === 'teacher' && mode !== 'reset' && (
                <div>
                  <label htmlFor="teacher-code" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Teacher Access Code
                  </label>
                  <input
                    id="teacher-code"
                    type="password"
                    required
                    value={teacherCode}
                    onChange={(e) => setTeacherCode(e.target.value)}
                    placeholder="Enter teacher admin code"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                  />
                </div>
              )}

              {resetSuccess && (
                <div
                  role="status"
                  className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                  <span>{resetSuccess}</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 px-4 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  role === 'teacher'
                    ? 'bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-800 hover:to-indigo-900'
                    : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700'
                }`}
              >
                {mode === 'reset' ? (
                  <>
                    <Mail className="w-4 h-4" />
                    <span>{loading ? 'Sending reset link...' : 'Send Password Reset Email'}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {loading
                        ? 'Please wait...'
                        : role === 'teacher'
                          ? mode === 'signup'
                            ? 'Create Teacher Admin Account'
                            : 'Log In as Teacher Admin'
                          : mode === 'signup'
                            ? 'Sign Up & Enter Studio'
                            : 'Log In to Studio'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setResetSuccess('');
                  }}
                  className="w-full py-2 px-4 text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to {role === 'teacher' ? 'Teacher Log In' : 'Log In'}</span>
                </button>
              )}
            </form>

            <p className="text-xs text-slate-500 mt-5 text-center">
              {mode === 'reset'
                ? 'You will receive a secure Firebase password reset link by email.'
                : role === 'teacher'
                  ? 'Teacher Admin accounts require the verified teacher code and unlock app controls.'
                  : 'Students sign up and log in with email and password — no access code needed.'}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
