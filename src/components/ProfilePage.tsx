import { ChangeEvent, FormEvent, useState } from 'react';
import {
  Camera,
  ChevronRight,
  FileText,
  HelpCircle,
  Lock,
  LogOut,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate, getInitials } from '../lib/format';
import { PageRoute, UserBootstrapData, UserProfile } from '../types';
import { IdentityVerificationSection } from './IdentityVerificationSection';
import { LegalModal } from './LegalModal';
import { StatusLabel } from './StatusLabel';

interface ProfilePageProps {
  user: UserProfile;
  onUpdated: (data: UserBootstrapData) => void;
  onUserPatched: (user: UserProfile) => void;
  onLogout: () => void;
  onNavigate: (page: PageRoute) => void;
}

export function ProfilePage({
  user,
  onUpdated,
  onUserPatched,
  onLogout,
  onNavigate,
}: ProfilePageProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [mobile, setMobile] = useState(user.mobile);
  const [address, setAddress] = useState(user.address);
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSaving(true);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, mobile, address }),
      });
      onUserPatched(res.user);
      setProfileMsg('প্রোফাইল তথ্য সফলভাবে আপডেট হয়েছে।');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'আপডেট করা যায়নি।');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setProfileErr('শুধুমাত্র PNG, JPG বা WEBP ছবি নির্বাচন করুন।');
      return;
    }
    if (file.size > 240 * 1024) {
      setProfileErr('ছবির আকার সর্বোচ্চ 240KB হতে হবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest<{ user: UserProfile }>('/api/profile', {
          method: 'PUT',
          body: JSON.stringify({
            fullName: user.fullName,
            mobile: user.mobile,
            address: user.address,
            avatarUrl: typeof reader.result === 'string' ? reader.result : null,
          }),
        });
        onUserPatched(res.user);
        setProfileMsg('প্রোফাইল ছবি আপডেট হয়েছে।');
      } catch (err) {
        setProfileErr(err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    setPwSaving(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'পাসওয়ার্ড পরিবর্তন করা যায়নি।');
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102B50]">Profile · আমার প্রোফাইল</h1>
        <p className="mt-1 text-sm text-slate-600">
          ব্যক্তিগত তথ্য, অ্যাকাউন্ট নিরাপত্তা এবং সহায়তা অপশনসমূহ।
        </p>
      </div>

      {/* Account Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_2px_10px_rgba(16,43,80,0.03)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="h-20 w-20 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#102B50] text-2xl font-bold text-white">
                {getInitials(user.fullName) || <UserIcon className="h-8 w-8" />}
              </div>
            )}
            <label
              title="Change profile photo"
              className="absolute right-0 bottom-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#16A36A] text-white hover:bg-[#118455]"
            >
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={handleAvatarChange}
              />
            </label>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#102B50]">{user.fullName}</h2>
            <p className="text-sm text-slate-600">{user.email}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono">ID: {user.memberId}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">সদস্য: {formatDate(user.joinedAt)}</span>
              <span aria-hidden="true">·</span>
              <StatusLabel status={user.identityVerification.status} />
            </div>
          </div>
        </div>
      </section>

      {/* Edit Profile Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,43,80,0.03)]">
        <h2 className="text-base font-bold text-[#102B50]">ব্যক্তিগত তথ্য পরিবর্তন</h2>
        {profileMsg && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
            {profileMsg}
          </div>
        )}
        {profileErr && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {profileErr}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Full Name · পুরো নাম
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Mobile Number · মোবাইল নম্বর
              </label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Gmail / Email (অপরিবর্তনযোগ্য)
              </label>
              <input
                type="email"
                readOnly
                value={user.email}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-600"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Address · ঠিকানা
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-11 rounded-xl bg-[#102B50] px-5 text-sm font-semibold text-white hover:bg-[#183D6F] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'তথ্য সংরক্ষণ করুন'}
          </button>
        </form>
      </section>

      {/* Identity Verification */}
      <IdentityVerificationSection
        verification={user.identityVerification}
        defaultFullName={user.fullName}
        defaultAddress={user.address}
        onUpdated={onUpdated}
      />

      {/* Account Actions Menu */}
      <section className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden shadow-[0_2px_10px_rgba(16,43,80,0.03)]">
        <button
          type="button"
          onClick={() => setShowPasswordForm((v) => !v)}
          className="flex w-full min-h-[56px] items-center justify-between px-5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <Lock className="h-4 w-4 text-[#102B50]" />
            <span>Change Password · পাসওয়ার্ড পরিবর্তন</span>
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>

        {showPasswordForm && (
          <form onSubmit={handleChangePassword} className="space-y-3 bg-slate-50/70 p-5">
            {pwMsg && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {pwMsg}
              </p>
            )}
            {pwErr && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {pwErr}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="বর্তমান পাসওয়ার্ড"
                className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#102B50] focus:outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
                className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-[#102B50] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={pwSaving}
              className="h-10 rounded-xl bg-[#16A36A] px-4 text-xs font-semibold text-white hover:bg-[#118455] disabled:opacity-50 cursor-pointer"
            >
              {pwSaving ? 'পরিবর্তন হচ্ছে...' : 'পাসওয়ার্ড আপডেট করুন'}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={() => onNavigate('support')}
          className="flex w-full min-h-[56px] items-center justify-between px-5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <HelpCircle className="h-4 w-4 text-[#102B50]" />
            <span>Help & Support · সহায়তা ও অভিযোগ</span>
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => setLegalDoc('privacy')}
          className="flex w-full min-h-[56px] items-center justify-between px-5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <FileText className="h-4 w-4 text-[#102B50]" />
            <span>Privacy Policy · গোপনীয়তা নীতি</span>
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => setLegalDoc('terms')}
          className="flex w-full min-h-[56px] items-center justify-between px-5 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <FileText className="h-4 w-4 text-[#102B50]" />
            <span>Terms & Conditions · শর্তাবলি</span>
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('admin')}
          className="flex w-full min-h-[56px] items-center justify-between px-5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <Shield className="h-4 w-4 text-[#102B50]" />
            <span>Admin Panel · ব্যবস্থাপনা প্যানেল</span>
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full min-h-[56px] items-center justify-between px-5 text-left text-sm font-semibold text-red-700 hover:bg-red-50/70 cursor-pointer"
        >
          <span className="inline-flex items-center gap-3">
            <LogOut className="h-4 w-4" />
            <span>Logout · লগআউট</span>
          </span>
        </button>
      </section>

      {legalDoc && <LegalModal type={legalDoc} onClose={() => setLegalDoc(null)} />}
    </div>
  );
}
