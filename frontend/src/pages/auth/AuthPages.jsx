import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Mail, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { SplashLoader } from '../../components/common/SplashLoader';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { roleDashboardPath } from '../../utils/formatters';

const loginSchema = z.object({ email: z.string().email('Enter a valid email address'), password: z.string().min(1, 'Password is required') });

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    try {
      const user = await login(values.email, values.password);
      setShowSplash(true);
      setTimeout(() => {
        toast.success(`Welcome back, ${user.name}!`);
        navigate(roleDashboardPath(user.role), { replace: true });
      }, 1500);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid email or password.'));
    }
  };

  if (showSplash) return <SplashLoader message="Signing you into your portal..." />;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#12161D] px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-white shadow-elevated">
        <div className="flex flex-col items-center justify-center bg-[#12161D] px-6 py-7">
          <img
            src="/seung-club-logo.png"
            alt="SEUNG Taekwondo Club"
            className="w-56 max-w-full select-none object-contain"
          />
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
            Member Portal Sign In
          </p>
        </div>
        <div className="p-8 pt-6">
          <p className="text-center text-xs text-neutral-500">For authorized Admin, Coach/Instructor, Student, and Parent accounts.</p>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-neutral-400" />
                <input {...register('email')} type="email" placeholder="you@example.com" className="input pl-9" />
              </div>
              {errors.email && <p className="mt-1 text-xs text-brand-red">{errors.email.message}</p>}
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="label mb-0">Password</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-brand-red hover:underline">Forgot password?</Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-neutral-400" />
                <input {...register('password')} type={showPwd ? 'text' : 'password'} placeholder="Enter password" className="input pl-9 pr-10" />
                <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3 top-2.5 text-neutral-400 hover:text-brand-black">
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-brand-red">{errors.password.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3">{isSubmitting ? 'Signing in...' : 'Sign In'}</button>
          </form>
          <div className="mt-6 border-t border-neutral-100 pt-4 text-center">
            <Link to="/" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-black hover:text-brand-red"><ArrowLeft className="h-3.5 w-3.5" /> Back to Academy Website</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const toast = useToast();
  const onSubmit = async (e) => {
    e.preventDefault();
    try { const res = await api.post('/auth/forgot-password', { email }); setResult(res.data); toast.success(res.data.message); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#12161D] px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-elevated">
        <div className="flex justify-center bg-[#12161D] px-6 py-6">
          <img src="/seung-club-logo.png" alt="SEUNG Taekwondo Club" className="w-48 object-contain" />
        </div>
        <div className="p-8">
          <h1 className="font-display text-2xl font-bold uppercase">Forgot Password</h1>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Registered email" className="input" />
            <button type="submit" className="btn-primary w-full">Send Reset Instructions</button>
          </form>
          {result && <p className="mt-4 text-xs text-neutral-600">{result.message}</p>}
          <Link to="/login" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-brand-black hover:text-brand-red"><ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In</Link>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const onSubmit = async (e) => {
    e.preventDefault();
    try { await api.post('/auth/reset-password', { token, newPassword }); toast.success('Password updated!'); navigate('/login'); }
    catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#12161D] px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-elevated">
        <div className="flex justify-center bg-[#12161D] px-6 py-6">
          <img src="/seung-club-logo.png" alt="SEUNG Taekwondo Club" className="w-48 object-contain" />
        </div>
        <div className="p-8">
          <h1 className="font-display text-2xl font-bold uppercase">Reset Password</h1>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <input required value={token} onChange={(e) => setToken(e.target.value)} placeholder="Reset token" className="input" />
            <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 8 chars)" className="input" />
            <button type="submit" className="btn-primary w-full">Update Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
