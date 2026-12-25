import { FormEvent, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { apiRequest, setAuthToken } from '../lib/api';
import { UserBootstrapData } from '../types';
import { Logo } from './Logo';

interface AuthScreenProps {
  onAuthenticated: (data: UserBootstrapData) => void;
  onOpenAdmin: () => void;
  serviceChargePercent: number;
  defaultLoanLimit: number;
}

export function AuthScreen({
  onAuthenticated,
  onOpenAdmin,
  serviceChargePercent,
  defaultLoanLimit,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; data: UserBootstrapData }>(
          '/api/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          },
          'public'
        );
        setAuthToken(res.token);
        onAuthenticated(res.data);
      } else {
        const res = await apiRequest<{ token: string; data: UserBootstrapData }>(
          '/api/auth/register',
          {
            method: 'POST',
            body: JSON.stringify({ fullName, mobile, email, address, password }),
          },
          'public'
        );
        setAuthToken(res.token);
        onAuthenticated(res.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-white shadow-[0_12px_40px_rgba(16,43,80,0.08)] border border-slate-200/80">
          {/* Left Banking Overview Panel */}
          <div className="lg:col-span-5 bg-[#102B50] text-white p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <Logo size={38} light />
                <span className="text-xl font-bold tracking-tight">Astha Credit</span>
              </div>
              <h1 className="mt-8 text-2xl sm:text-3xl font-bold leading-snug text-balance">
                নিরাপদ ও স্বচ্ছ ডিজিটাল ঋণ ব্যবস্থাপনা
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                সহজ আবেদন, স্বয়ংক্রিয় কিস্তির হিসাব, যাচাইকৃত পরিচয় নিরাপত্তা এবং প্রতিটি পেমেন্টের তাৎক্ষণিক রসিদ এক জায়গায়।
              </p>

              <ul className="mt-8 space-y-3.5 text-sm text-slate-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16A36A] mt-0.5 shrink-0" />
                  <span>
                    প্রাথমিক ঋণ সীমা{' '}
                    <strong className="text-white tabular-nums">
                      ৳{defaultLoanLimit.toLocaleString('en-US')}
                    </strong>{' '}
                    পর্যন্ত
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16A36A] mt-0.5 shrink-0" />
                  <span>
                    স্বচ্ছ সার্ভিস চার্জ{' '}
                    <strong className="text-white tabular-nums">{serviceChargePercent}%</strong> (৯০ দিনের ভিত্তি হার)
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16A36A] mt-0.5 shrink-0" />
                  <span>সার্ভার-সাইড নিরাপদ হিসাব ও NID তথ্য সুরক্ষা</span>
                </li>
              </ul>
            </div>

            <div className="mt-10 pt-6 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#16A36A]" />
                Encrypted Account Protection
              </span>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-slate-200 hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Admin Panel
              </button>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-[#102B50]">
                  {mode === 'login' ? 'অ্যাকাউন্টে লগইন করুন' : 'নতুন অ্যাকাউন্ট খুলুন'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {mode === 'login'
                    ? 'আপনার নিবন্ধিত Gmail এবং পাসওয়ার্ড ব্যবহার করুন'
                    : 'কয়েক সেকেন্ডেই আপনার ডিজিটাল ঋণ অ্যাকাউন্ট তৈরি করুন'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#102B50] shadow-xs'
                    : 'text-slate-600 hover:text-[#102B50]'
                }`}
              >
                লগইন (Login)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#102B50] shadow-xs'
                    : 'text-slate-600 hover:text-[#102B50]'
                }`}
              >
                নিবন্ধন (Register)
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      পুরো নাম (Full Name)
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="আপনার পূর্ণ নাম লিখুন"
                      className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none focus:ring-2 focus:ring-[#102B50]/10"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        মোবাইল নম্বর (Mobile)
                      </label>
                      <input
                        type="tel"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none focus:ring-2 focus:ring-[#102B50]/10"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        ঠিকানা (Address)
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="শহর ও এলাকা"
                        className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none focus:ring-2 focus:ring-[#102B50]/10"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Gmail / ইমেইল ঠিকানা
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none focus:ring-2 focus:ring-[#102B50]/10"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  পাসওয়ার্ড (Password)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'register' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'কমপক্ষে ৬ অক্ষর' : 'আপনার পাসওয়ার্ড লিখুন'}
                    className="w-full h-11 rounded-xl border border-slate-300 bg-white pl-3.5 pr-11 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none focus:ring-2 focus:ring-[#102B50]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-slate-500 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full h-12 rounded-xl bg-[#16A36A] hover:bg-[#118455] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {loading
                    ? 'অপেক্ষা করুন...'
                    : mode === 'login'
                      ? 'লগইন করুন'
                      : 'অ্যাকাউন্ট তৈরি করুন'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-[#16A36A] shrink-0" />
              <span>আপনার পাসওয়ার্ড নিরাপদ এনক্রিপ্টেড হ্যাশ হিসেবে সার্ভারে সংরক্ষিত থাকে।</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
