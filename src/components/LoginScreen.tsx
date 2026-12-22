import React, { useState, useEffect } from 'react';
import { Teacher, Student, WebsiteConfig } from '../types';
import {
  Lock,
  User,
  AlertCircle,
  ShieldCheck,
  ArrowLeft,
  GraduationCap,
  Eye,
  EyeOff,
  ChevronRight,
  MapPin
} from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import { db, isConfigured, setPortalSessionToken } from '../services/supabaseFirestore';
import { getActiveSchoolConfig } from '../config/schoolConfig';
import { safeSessionStorage } from '../utils/safeStorage';

interface LoginScreenProps {
  teachers: Teacher[];
  students?: Student[];
  onLogin: (teacher: Teacher) => void;
  onStudentLogin?: (student: Student) => void;
  isLive: boolean;
  onOpenSetup: () => void;
  isLoading?: boolean;
  onBackToStudentPortal?: () => void;
  initialTab?: 'staff' | 'student';
  websiteConfig?: WebsiteConfig;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  teachers,
  students = [],
  onLogin,
  onStudentLogin,
  isLive,
  onOpenSetup,
  isLoading = false,
  onBackToStudentPortal,
  initialTab = 'student',
  websiteConfig
}) => {
  const [authRole, setAuthRole] = useState<'staff' | 'student'>(initialTab);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync tab with initialTab when it changes
  useEffect(() => {
    setAuthRole(initialTab);
    setError(null);
    setUsername('');
    setPassword('');
  }, [initialTab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const accountId = username.trim();
    const accountPassword = password;
    if (!accountId || !accountPassword) {
      setError('Please enter both your ID and password.');
      return;
    }
    if (!isConfigured) {
      setError('The school login service is not configured. Please contact the administrator.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error: rpcError } = await db.client.rpc('verify_portal_login', {
        p_role: authRole,
        p_identifier: accountId,
        p_password: accountPassword
      });

      if (rpcError) throw rpcError;
      const result = (data || {}) as Record<string, any>;

      if (!result.ok) {
        if (result.reason === 'not_found') {
          setError(authRole === 'student'
            ? 'Student ID not found. Please check your ID or contact the school.'
            : 'Staff/Admin ID not found. Please check your ID or contact the school.');
        } else if (result.reason === 'wrong_password') {
          setError('Incorrect password. Please try again.');
        } else {
          setError(result.message || 'Unable to verify your login. Please try again.');
        }
        return;
      }

      if (!result.token) throw new Error('The login service did not create a session.');
      safeSessionStorage.setItem('school_portal_session_token', String(result.token));\n      setPortalSessionToken(String(result.token));

      const account = { ...(result.account || {}) };
      delete account.Password;
      delete account.password;
      delete account.PortalCredential;

      if (authRole === 'staff') {
        const isAdmin = String(account.Role || '').toLowerCase() === 'admin' || String(account.Username || '').toLowerCase() === 'admin';
        const teacher = {
          ...account,
          Username: String(account.Username || result.doc_id || accountId),
          Password: '',
          Role: isAdmin ? 'admin' : 'teacher',
          ClassAssigned: isAdmin ? 'Admin' : String(account.ClassAssigned || '')
        } as Teacher;
        onLogin(teacher);
      } else {
        const student = {
          ...account,
          Password: '',
          StudentID: String(account.StudentID || accountId)
        } as Student;
        onStudentLogin?.(student);
      }
    } catch (err: any) {
      console.error('Custom portal login failed:', err);
      setError('The login service is temporarily unavailable. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-6 sm:py-8 sm:px-6 lg:px-8 select-none">
      {/* Return to Landing Page Button */}
      {onBackToStudentPortal && (
        <div className="sm:mx-auto sm:w-full sm:max-w-md mb-4 flex justify-start px-4 sm:px-0">
          <button
            id="back-to-landing-btn"
            onClick={onBackToStudentPortal}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-[#0a1e3f] bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl border border-slate-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-blue-700" />
            <span>Back to School Homepage</span>
          </button>
        </div>
      )}

      {/* Top School Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center px-4">
        {(() => {
          const activeSchool = websiteConfig
            ? getActiveSchoolConfig({
                schoolName: websiteConfig.schoolName,
                shortName: websiteConfig.shortName,
                motto: websiteConfig.motto,
                logoUrl: websiteConfig.logoUrl,
                campusAddress: websiteConfig.campusAddress,
                cityState: websiteConfig.cityState,
              })
            : getActiveSchoolConfig();

          return (
            <>
              <div className="flex justify-center mb-3.5">
                <div
                  className="select-none"
                  title={activeSchool.schoolName}
                >
                  <SchoolLogo
                    size="2xl"
                    src={activeSchool.logoUrl}
                    alt={activeSchool.schoolName}
                    className="w-36 h-36 sm:w-48 sm:h-48 md:w-52 md:h-52 object-contain filter drop-shadow-md"
                  />
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#0a1e3f] tracking-tight uppercase font-serif break-words leading-tight px-2">
                {activeSchool.schoolName}
              </h1>

              <p className="text-xs sm:text-sm font-black text-amber-600 uppercase tracking-widest font-mono mt-1.5 break-words">
                Motto: {activeSchool.motto}
              </p>

              <p className="text-xs sm:text-sm font-semibold text-slate-600 tracking-wide mt-1 flex items-center justify-center gap-1.5 break-words">
                <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{activeSchool.campusAddress}{activeSchool.cityState ? `, ${activeSchool.cityState}` : ''}</span>
              </p>
            </>
          );
        })()}
      </div>

      {/* Main Login Box */}
      <div className="mt-5 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-6 sm:py-7 px-5 sm:px-8 shadow-xl border-2 border-slate-200 rounded-3xl">
          {/* Portal Switcher Tabs: Student vs Staff */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-5 border border-slate-200">
            <button
              type="button"
              id="tab-student-login"
              onClick={() => {
                setAuthRole('student');
                setError(null);
                setUsername('');
                setPassword('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                authRole === 'student'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Student Login</span>
            </button>

            <button
              type="button"
              id="tab-staff-login"
              onClick={() => {
                setAuthRole('staff');
                setError(null);
                setUsername('');
                setPassword('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                authRole === 'staff'
                  ? 'bg-[#0a1e3f] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Staff Login</span>
            </button>
          </div>

          {/* Form Header Info */}
          <div className="mb-4">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
              {authRole === 'student' ? 'Student Portal Login' : 'Staff Portal Login'}
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {authRole === 'student'
                ? 'Enter your Student ID and password to access your result.'
                : 'Enter your Staff ID or Admin ID and password to proceed.'}
            </p>
          </div>

          <form className="space-y-3.5" onSubmit={handleSubmit}>
            {error && (
              <div
                id="login-error-alert"
                className="bg-rose-50 border border-rose-200 text-rose-800 px-3 py-2 rounded-xl text-xs flex items-start gap-2 animate-in fade-in"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            {/* Account ID Input */}
            <div>
              <label
                htmlFor="login-username"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1"
              >
                {authRole === 'student' ? 'Student ID / Admission Number' : 'Staff ID / Admin ID'}
              </label>
              <div className="relative rounded-lg shadow-2xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  {authRole === 'student' ? <GraduationCap className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>
                <input
                  id="login-username"
                  name="accountId"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={authRole === 'student' ? 'e.g. DNPS/0001' : 'Enter Staff ID or Admin ID'}
                  className={`block w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:border-amber-500 ${
                    authRole === 'student' ? 'font-mono uppercase font-bold text-amber-950' : 'font-mono text-slate-900'
                  }`}
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <label
                htmlFor="login-password"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1"
              >
                Password
              </label>
              <div className="relative rounded-lg shadow-2xs">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-9 pr-10 py-2 border border-slate-300 rounded-lg text-xs placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:border-amber-500 font-mono text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                id="login-submit-btn"
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-2.5 px-4 border border-transparent rounded-xl shadow-md text-xs font-bold uppercase tracking-wider focus:outline-hidden focus:ring-2 focus:ring-offset-2 transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  authRole === 'student'
                    ? 'text-slate-950 bg-amber-400 hover:bg-amber-300 focus:ring-amber-500'
                    : 'text-white bg-slate-900 hover:bg-slate-800 focus:ring-slate-900'
                }`}
              >
                {isSubmitting ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span>{authRole === 'student' ? 'Access Student Results' : 'Sign In'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
