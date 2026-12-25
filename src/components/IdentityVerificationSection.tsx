import { FormEvent, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/format';
import { IdentityVerification, UserBootstrapData } from '../types';
import { StatusLabel } from './StatusLabel';

interface IdentityVerificationSectionProps {
  verification: IdentityVerification;
  defaultFullName?: string;
  defaultAddress?: string;
  onUpdated: (data: UserBootstrapData) => void;
  compact?: boolean;
}

export function IdentityVerificationSection({
  verification,
  defaultFullName = '',
  defaultAddress = '',
  onUpdated,
  compact = false,
}: IdentityVerificationSectionProps) {
  const [editing, setEditing] = useState(
    verification.status === 'NotSubmitted' || verification.status === 'Rejected'
  );
  const [fullName, setFullName] = useState(verification.fullName || defaultFullName);
  const [nidNumber, setNidNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState(verification.dateOfBirth || '');
  const [presentAddress, setPresentAddress] = useState(
    verification.presentAddress || defaultAddress
  );
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await apiRequest<{ data: UserBootstrapData }>('/api/identity-verification', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          nidNumber,
          dateOfBirth,
          presentAddress,
          consentAccepted,
        }),
      });
      setNidNumber('');
      setEditing(false);
      setSuccess('পরিচয় যাচাইয়ের তথ্য নিরাপদভাবে জমা হয়েছে।');
      onUpdated(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'জমা দেওয়া যায়নি।');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white ${
        compact ? 'p-5' : 'p-5 sm:p-6'
      } shadow-[0_2px_12px_rgba(16,43,80,0.03)]`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#102B50]" />
          <h2 className="text-base font-bold text-[#102B50]">
            Identity Verification · পরিচয় যাচাই
          </h2>
        </div>
        <StatusLabel status={verification.status} size="md" />
      </div>

      {success && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {success}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {!editing && verification.status !== 'NotSubmitted' ? (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">NID অনুযায়ী নাম</p>
              <p className="font-medium text-slate-900">{verification.fullName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">সুরক্ষিত NID নম্বর</p>
              <p className="font-mono font-medium text-slate-900">{verification.nidMasked}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">জন্ম তারিখ</p>
              <p className="font-medium text-slate-900 tabular-nums">{verification.dateOfBirth}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">জমা দেওয়ার তারিখ</p>
              <p className="font-medium text-slate-900 tabular-nums">
                {formatDate(verification.submittedAt)}
              </p>
            </div>
          </div>

          {verification.reviewNote && (
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 border border-slate-200/80">
              <strong className="text-[#102B50]">পর্যালোচনা মন্তব্য:</strong> {verification.reviewNote}
            </div>
          )}

          {verification.status === 'Rejected' && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[#102B50] px-4 text-xs font-semibold text-white hover:bg-[#183D6F] cursor-pointer"
            >
              পুনরায় তথ্য জমা দিন
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4 border-t border-slate-100 pt-4">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A36A]" />
            <span>
              আপনার NID নম্বর সম্পূর্ণভাবে মাস্ক ও হ্যাশ করে সংরক্ষণ করা হয় এবং শুধুমাত্র অনুমোদিত যাচাই প্রক্রিয়ায় ব্যবহৃত হয়।
            </span>
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                NID অনুযায়ী পুরো নাম
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
                placeholder="Full Name as on NID"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                NID নম্বর (১০ / ১৩ / ১৭ সংখ্যা)
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={nidNumber}
                onChange={(e) => setNidNumber(e.target.value.replace(/\D/g, '').slice(0, 17))}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
                placeholder="উদাহরণ: 1234567890"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                জন্ম তারিখ (Date of Birth)
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                বর্তমান ঠিকানা (Present Address)
              </label>
              <input
                type="text"
                required
                value={presentAddress}
                onChange={(e) => setPresentAddress(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
                placeholder="বাসা, রাস্তা, থানা, জেলা"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#16A36A]"
            />
            <span>
              আমি আমার NID ও ব্যক্তিগত তথ্য অনুমোদিত ও নিরাপদ পরিচয় যাচাই প্রক্রিয়ায় ব্যবহারের জন্য স্বেচ্ছায় সম্মতি প্রদান করছি।
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading || !consentAccepted}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#102B50] px-5 text-sm font-semibold text-white hover:bg-[#183D6F] disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'জমা হচ্ছে...' : 'যাচাইয়ের জন্য জমা দিন'}
            </button>
            {verification.status === 'Rejected' && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                বাতিল
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
