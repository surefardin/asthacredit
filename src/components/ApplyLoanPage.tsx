import { FormEvent, useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Info } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { calculateLoanBreakdown, formatBDT } from '../lib/format';
import { PageRoute, UserBootstrapData } from '../types';
import { IdentityVerificationSection } from './IdentityVerificationSection';

interface ApplyLoanPageProps {
  data: UserBootstrapData;
  onUpdated: (data: UserBootstrapData) => void;
  onNavigate: (page: PageRoute) => void;
}

export function ApplyLoanPage({ data, onUpdated, onNavigate }: ApplyLoanPageProps) {
  const { settings, summary, user } = data;
  const maxAllowed = Math.max(
    0,
    Math.min(settings.maxLoanAmount, summary.availableLoanLimit)
  );
  const initialAmount = maxAllowed >= settings.minLoanAmount
    ? Math.min(20000, maxAllowed)
    : maxAllowed;

  const [amount, setAmount] = useState<number>(initialAmount || settings.minLoanAmount);
  const [tenureDays, setTenureDays] = useState<number>(
    settings.allowedTenures.includes(90) ? 90 : settings.allowedTenures[0] || 90
  );
  const [installmentCount, setInstallmentCount] = useState<number>(
    settings.allowedInstallments.includes(3) ? 3 : settings.allowedInstallments[0] || 3
  );
  const [purpose, setPurpose] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittedLoanId, setSubmittedLoanId] = useState<string | null>(null);

  const breakdown = useMemo(
    () =>
      calculateLoanBreakdown(
        amount,
        tenureDays,
        installmentCount,
        settings.serviceChargePercent
      ),
    [amount, tenureDays, installmentCount, settings.serviceChargePercent]
  );

  const canAffordLimit = maxAllowed >= settings.minLoanAmount;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ loan: { id: string }; data: UserBootstrapData }>(
        '/api/loans/apply',
        {
          method: 'POST',
          body: JSON.stringify({
            amount,
            tenureDays,
            installmentCount,
            purpose,
            consentAccepted,
          }),
        }
      );
      setSubmittedLoanId(res.loan.id);
      setConsentAccepted(false);
      setPurpose('');
      onUpdated(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'আবেদন জমা দেওয়া যায়নি।');
    } finally {
      setLoading(false);
    }
  }

  if (submittedLoanId) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-[0_6px_24px_rgba(16,43,80,0.06)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-[#16A36A]">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#102B50]">
          আবেদন সফলভাবে জমা হয়েছে!
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          আপনার ঋণের আবেদন আইডি{' '}
          <strong className="font-mono text-[#102B50]">{submittedLoanId}</strong> বর্তমানে{' '}
          <strong className="text-amber-700">Pending</strong> অবস্থায় রয়েছে। Admin যাচাই শেষে আপনাকে নোটিফিকেশনের মাধ্যমে জানানো হবে।
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('myloan')}
            className="h-11 rounded-xl bg-[#102B50] px-5 text-sm font-semibold text-white hover:bg-[#183D6F] cursor-pointer"
          >
            My Loan দেখুন
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="h-11 rounded-xl border border-slate-300 px-5 text-sm font-semibold text-[#102B50] hover:bg-slate-50 cursor-pointer"
          >
            ড্যাশবোর্ডে ফিরুন
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102B50]">
          Apply for Loan · ঋণের আবেদন
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          ঋণের পরিমাণ, পরিশোধের সময়সীমা ও কিস্তি নির্বাচন করলে নিচে স্বয়ংক্রিয়ভাবে সম্পূর্ণ হিসাব দেখতে পাবেন।
        </p>
      </div>

      {/* Identity Verification Section (explicitly integrated into application flow) */}
      <IdentityVerificationSection
        verification={user.identityVerification}
        defaultFullName={user.fullName}
        defaultAddress={user.address}
        onUpdated={onUpdated}
        compact
      />

      {!canAffordLimit && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Info className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            আপনার বর্তমান প্রাপ্য সীমা ({formatBDT(summary.availableLoanLimit)}) সর্বনিম্ন ঋণের পরিমাণ ({formatBDT(settings.minLoanAmount)}) এর চেয়ে কম। চলমান ঋণ পরিশোধ হলে সীমা পুনরায় বাড়বে।
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Inputs */}
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_12px_rgba(16,43,80,0.03)] sm:p-6 lg:col-span-7">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Loan Amount */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="loan-amount" className="text-sm font-semibold text-[#102B50]">
                ঋণের পরিমাণ (Loan Amount)
              </label>
              <span className="text-xl font-bold text-[#16A36A] tabular-nums">
                {formatBDT(amount)}
              </span>
            </div>
            <input
              id="loan-amount"
              type="range"
              min={settings.minLoanAmount}
              max={Math.max(settings.minLoanAmount, maxAllowed)}
              step={1000}
              disabled={!canAffordLimit}
              value={Math.min(Math.max(amount, settings.minLoanAmount), Math.max(settings.minLoanAmount, maxAllowed))}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="mt-3 w-full accent-[#16A36A]"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-500 tabular-nums">
              <span>সর্বনিম্ন: {formatBDT(settings.minLoanAmount)}</span>
              <span>সর্বোচ্চ প্রাপ্য: {formatBDT(maxAllowed)}</span>
            </div>
            <div className="mt-3">
              <input
                type="number"
                min={settings.minLoanAmount}
                max={Math.max(settings.minLoanAmount, maxAllowed)}
                step={500}
                disabled={!canAffordLimit}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 tabular-nums focus:border-[#102B50] focus:outline-none"
              />
            </div>
          </div>

          {/* Repayment Days */}
          <div>
            <p className="text-sm font-semibold text-[#102B50]">
              কত দিনের মধ্যে পরিশোধ করবেন (Repayment Period)
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {settings.allowedTenures.map((days) => {
                const active = tenureDays === days;
                return (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setTenureDays(days)}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                      active
                        ? 'border-[#102B50] bg-[#102B50] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {days} দিন
                  </button>
                );
              })}
            </div>
          </div>

          {/* Installment Count */}
          <div>
            <p className="text-sm font-semibold text-[#102B50]">
              কতটি কিস্তিতে পরিশোধ করবেন (Installments)
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {settings.allowedInstallments.map((cnt) => {
                const active = installmentCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setInstallmentCount(cnt)}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                      active
                        ? 'border-[#16A36A] bg-[#16A36A] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {cnt} কিস্তি
                  </button>
                );
              })}
            </div>
          </div>

          {/* Purpose */}
          <div>
            <label htmlFor="loan-purpose" className="text-sm font-semibold text-[#102B50]">
              ঋণের উদ্দেশ্য (ঐচ্ছিক)
            </label>
            <input
              id="loan-purpose"
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="উদাহরণ: ব্যবসা, চিকিৎসা, শিক্ষা বা ব্যক্তিগত প্রয়োজন"
              className="mt-2 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
            />
          </div>
        </div>

        {/* Live Automatic Calculation Summary */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_12px_rgba(16,43,80,0.03)] sm:p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-[#102B50]" />
              <h2 className="text-base font-bold text-[#102B50]">
                স্বয়ংক্রিয় হিসাব বিবরণী
              </h2>
            </div>

            <dl className="mt-5 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">ঋণের পরিমাণ (Principal)</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {formatBDT(breakdown.principalAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">
                  বৈধ সার্ভিস চার্জ ({breakdown.serviceChargePercent}%)
                </dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {formatBDT(breakdown.serviceChargeAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="font-semibold text-[#102B50]">মোট পরিশোধযোগ্য অর্থ</dt>
                <dd className="text-lg font-bold text-[#102B50] tabular-nums">
                  {formatBDT(breakdown.totalPayable)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">পরিশোধের সময়সীমা</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {breakdown.tenureDays} দিন
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">মোট কিস্তির সংখ্যা</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {breakdown.installmentCount} টি
                </dd>
              </div>
              <div className="flex items-center justify-between pt-3.5">
                <dt className="font-semibold text-[#16A36A]">প্রতি কিস্তিতে পরিশোধ</dt>
                <dd className="text-xl font-bold text-[#16A36A] tabular-nums">
                  {formatBDT(breakdown.installmentAmount)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-700">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#16A36A]"
              />
              <span>
                আমি উপরের সব হিসাব, সার্ভিস চার্জ এবং ঋণ পরিশোধের শর্তাবলি পড়ে সম্মত হয়েছি। চূড়ান্ত অনুমোদন ও হিসাব সার্ভার-সাইড যাচাইয়ের পর কার্যকর হবে।
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !consentAccepted || !canAffordLimit}
              className="h-12 w-full rounded-xl bg-[#16A36A] text-sm font-semibold text-white transition-colors hover:bg-[#118455] disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'জমা হচ্ছে...' : 'Confirm Application · আবেদন নিশ্চিত করুন'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
