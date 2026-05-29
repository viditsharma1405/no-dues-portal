import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath, ROLES } from '../utils/helpers';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import toast from 'react-hot-toast';

// Demo credentials hint shown below the form
const DEMO_CREDS = {
  student:           { id: '21CS001', hint: 'Enrollment ID' },
  admin:             { id: 'EMP001',  hint: 'Employee ID' },
  medical:           { id: 'EMP002',  hint: 'Employee ID' },
  sports_officer:    { id: 'EMP003',  hint: 'Employee ID' },
  administration:    { id: 'EMP004',  hint: 'Employee ID' },
  placement:         { id: 'EMP005',  hint: 'Employee ID' },
  lucs:              { id: 'EMP007',  hint: 'Employee ID' },
  library_staff:     { id: 'EMP008',  hint: 'Employee ID' },
  hostel:            { id: 'EMP009',  hint: 'Employee ID' },
  library_librarian: { id: 'EMP010',  hint: 'Employee ID' },
  hod:               { id: 'EMP011',  hint: 'Employee ID' },
  nad_cell:          { id: 'EMP012',  hint: 'Employee ID' },
  store:             { id: 'EMP013',  hint: 'Employee ID' },
  accounts:          { id: 'EMP014',  hint: 'Employee ID' },
};

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [role, setRole]         = useState('student');
  const [userId, setUserId]     = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);

  if (user) {
    navigate(getDashboardPath(user.role), { replace: true });
    return null;
  }

  const demo = DEMO_CREDS[role] || { id: '', hint: 'Employee ID' };

  const handleRoleChange = (e) => {
    setRole(e.target.value);
    setUserId('');
    setPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId.trim()) return toast.error('Please enter your ID');
    if (!password.trim()) return toast.error('Please enter your password');
    setLoading(true);
    try {
      const loggedInUser = await login(role, userId.trim(), password.trim());
      toast.success(`Welcome, ${loggedInUser.name}`);
      navigate(getDashboardPath(loggedInUser.role), { replace: true });
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setUserId(demo.id);
    setPassword(demo.id);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative"
      style={{
        backgroundImage: 'url(/LNMIIT-VIEW.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/40" />

      {/* Card — glassmorphism */}
      <div className="relative z-10 w-full max-w-md rounded-2xl shadow-2xl p-8"
        style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.3)' }}
      >

        {/* Header — LNMIIT logo + title */}
        <div className="text-center mb-8">
          <img
            src="/lnmiit-logo.png"
            alt="LNMIIT Logo"
            className="h-16 mx-auto mb-4 object-contain brightness-0 invert"
          />
          <h1 className="text-2xl font-bold text-white">No Dues Portal</h1>
          <p className="text-white/80 mt-1 text-sm">
            The LNM Institute of Information Technology
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Role dropdown */}
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-white mb-1.5">
              Login as
            </label>
            <select
              id="role"
              value={role}
              onChange={handleRoleChange}
              className="w-full border border-white/40 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/60 bg-white/20 text-white backdrop-blur-sm"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value} className="text-gray-900 bg-white">{r.label}</option>
              ))}
            </select>
          </div>

          {/* User ID */}
          <div>
            <label htmlFor="userId" className="block text-sm font-medium text-white mb-1.5">
              {role === 'student' ? 'Enrollment ID' : 'Employee ID'}
            </label>
            <input
              id="userId"
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder={role === 'student' ? 'e.g. 21CS001' : 'e.g. EMP042'}
              autoComplete="username"
              className="w-full border border-white/40 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/60 bg-white/20 text-white placeholder-white/50 backdrop-blur-sm"
            />
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-white mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full border border-white/40 rounded-lg px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-white/60 bg-white/20 text-white placeholder-white/50 backdrop-blur-sm"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium text-sm transition-colors bg-white text-gray-900 hover:bg-white/90 disabled:opacity-50"
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-gray-900" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Demo credentials hint */}
        <div className="mt-6 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)' }}>
          <p className="text-xs font-medium text-white mb-1">Dev mode — demo credentials</p>
          <p className="text-xs text-white/80">
            {demo.hint}: <span className="font-mono font-semibold">{demo.id}</span>
            &nbsp;·&nbsp;Password: <span className="font-mono font-semibold">{demo.id}</span>
            &nbsp;
            <button
              type="button"
              onClick={fillDemo}
              className="underline text-white hover:text-white/80"
            >
              (autofill)
            </button>
          </p>
        </div>

      </div>
    </div>
  );
}
