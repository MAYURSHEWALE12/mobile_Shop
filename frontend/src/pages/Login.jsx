import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, Mail } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
    } catch {
      setError('Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{
        background: 'linear-gradient(135deg, var(--color-brand-primary-light) 0%, #F4F3FF 40%, #FDF2F8 100%)',
      }}
    >
      <div className="w-full max-w-sm">
        <div
          className="bg-white rounded-2xl p-8 shadow-sm"
          style={{ border: '1px solid var(--color-brand-border)' }}
        >
          {/* Lock Icon */}
          <div className="flex flex-col items-center text-center mb-7">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center mb-5"
              style={{ background: 'var(--color-brand-primary)' }}
            >
              <Lock size={22} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Welcome back</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--color-brand-muted)' }}>Access store manager</p>
          </div>

          {error && (
            <div
              className="text-sm p-3 rounded-xl mb-5 font-medium text-center"
              style={{ background: '#FEF2F2', color: 'var(--color-brand-danger)', border: '1px solid #FEE2E2' }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-brand-muted)' }}>
                Email Address
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
                <input
                  type="email"
                  placeholder="manager@glassstore.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl focus:outline-none transition-all"
                  style={{ border: '1px solid #E2E8F0', background: '#FAFAFA', color: 'var(--color-brand-dark)' }}
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>
                  Password
                </label>
                <a href="#forgot" className="text-xs font-semibold" style={{ color: 'var(--color-brand-primary)' }}>Forgot?</a>
              </div>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 text-sm rounded-xl focus:outline-none transition-all"
                  style={{ border: '1px solid #E2E8F0', background: '#FAFAFA', color: 'var(--color-brand-dark)' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: '#94A3B8' }}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="remember"
                type="checkbox"
                className="w-4 h-4 rounded cursor-pointer"
                style={{ accentColor: 'var(--color-brand-primary)' }}
              />
              <label htmlFor="remember" className="text-sm cursor-pointer select-none" style={{ color: 'var(--color-brand-muted)' }}>
                Remember me
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-60 mt-2"
              style={{ background: 'var(--color-brand-primary)' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-xs mt-5" style={{ color: '#94A3B8' }}>
            Secure terminal session for <strong style={{ color: 'var(--color-brand-dark)' }}>GlassStore</strong>
          </p>

          {/* Dots */}
          <div className="flex justify-center gap-1.5 mt-4">
            {[0,1,2].map(i => (
              <span key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: i === 1 ? 'var(--color-brand-primary)' : '#E2E8F0' }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
