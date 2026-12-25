import {
  Activity,
  ArrowRight,
  Calendar,
  ChevronRight,
  FilePlus2,
  Megaphone,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { formatBDT, formatDate } from '../lib/format';
import { PageRoute, UserBootstrapData } from '../types';
import { StatusLabel } from './StatusLabel';

interface HomeDashboardProps {
  data: UserBootstrapData;
  onNavigate: (page: PageRoute, loanId?: string) => void;
}

export function HomeDashboard({ data, onNavigate }: HomeDashboardProps) {
  const { user, summary, announcements, activities } = data;
  const activeLoan = summary.activeLoan;
  const paidPercent =
    activeLoan && activeLoan.totalPayable > 0
      ? Math.min(100, Math.round((activeLoan.paidAmount / activeLoan.totalPayable) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Row */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-600">স্বাগতম · Welcome back</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#102B50] sm:text-3xl">
            {user.fullName}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Member ID: {user.memberId}</span>
          <span aria-hidden="true">·</span>
          <StatusLabel status={user.identityVerification.status} />
        </div>
      </div>

      {/* Signature Loan Summary Card */}
      <section className="rounded-2xl bg-[#102B50] p-6 text-white shadow-[0_14px_32px_rgba(16,43,80,0.16)] sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-300">
              Available Loan Limit · প্রাপ্য ঋণ সীমা
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
              {formatBDT(summary.availableLoanLimit)}
            </p>
            <p className="mt-1 text-xs text-slate-300 tabular-nums">
              মোট নির্ধারিত সীমা: {formatBDT(summary.totalLoanLimit)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('apply')}
            className="inline-flex h-12 min-w-[210px] items-center justify-center gap-2 rounded-xl bg-[#16A36A] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#118455] cursor-pointer whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Apply for Loan · আবেদন করুন</span>
          </button>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-300">Active Loan · চলমান ঋণ</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatBDT(summary.activeLoanAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Total Paid · মোট পরিশোধিত</p>
            <p className="mt-1 text-xl font-semibold text-[#5EEAD4] tabular-nums">
              {formatBDT(summary.totalPaidAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Remaining · বাকি টাকা</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatBDT(summary.remainingAmount)}
            </p>
          </div>
        </div>
      </section>

      {/* Verification Reminder (only if not yet Verified) */}
      {user.identityVerification.status !== 'Verified' && (
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#102B50]/5 text-[#102B50]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#102B50]">
                পরিচয় যাচাই (Identity Verification)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {user.identityVerification.status === 'Pending'
                  ? 'আপনার NID তথ্য যাচাইয়ের জন্য Pending অবস্থায় আছে। যাচাই সম্পন্ন হলে আপনাকে জানানো হবে।'
                  : user.identityVerification.status === 'Rejected'
                    ? `আপনার আগের যাচাই আবেদন বাতিল হয়েছে। কারণ: ${user.identityVerification.reviewNote || 'সঠিক তথ্য দিয়ে পুনরায় জমা দিন।'}`
                    : 'দ্রুত ঋণ অনুমোদনের জন্য আপনার সম্মতিসহ NID তথ্য যাচাই সম্পন্ন করুন।'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-[#102B50] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <span>
              {user.identityVerification.status === 'Pending' ? 'অবস্থা দেখুন' : 'যাচাই শুরু করুন'}
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* My Active Loan Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_12px_rgba(16,43,80,0.03)] sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-5 w-5 text-[#102B50]" />
            <h2 className="text-base font-bold text-[#102B50]">
              My Active Loan · আমার চলমান ঋণ
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('myloan')}
            className="text-xs font-semibold text-[#16A36A] hover:text-[#118455] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>সব ঋণ দেখুন</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {activeLoan ? (
          <div className="mt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-mono text-slate-500">{activeLoan.id}</p>
                <p className="mt-0.5 text-lg font-bold text-[#102B50] tabular-nums">
                  {formatBDT(activeLoan.approvedAmount ?? activeLoan.principalAmount)}
                </p>
              </div>
              <StatusLabel status={activeLoan.status} size="md" />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 border-y border-slate-100 py-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">বাকি টাকা (Remaining)</p>
                <p className="mt-1 text-base font-semibold text-[#102B50] tabular-nums">
                  {formatBDT(activeLoan.remainingAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">পরবর্তী কিস্তির তারিখ</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-base font-semibold text-[#102B50] tabular-nums">
                  <Calendar className="h-4 w-4 text-[#16A36A]" />
                  {formatDate(activeLoan.nextInstallmentDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">পরিশোধ অগ্রগতি ({paidPercent}%)</p>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#16A36A] transition-all duration-300"
                    style={{ width: `${paidPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('loan-details', activeLoan.id)}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#102B50] px-4 text-xs font-semibold text-white hover:bg-[#183D6F] cursor-pointer"
              >
                বিস্তারিত দেখুন (Loan Details)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('installments', activeLoan.id)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-300 px-4 text-xs font-semibold text-[#102B50] hover:bg-slate-50 cursor-pointer"
              >
                কিস্তির তালিকা (Installments)
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-slate-800">
                আপনার বর্তমানে কোনো চলমান (Active) ঋণ নেই।
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {summary.pendingLoanCount > 0
                  ? `আপনার ${summary.pendingLoanCount}টি আবেদন পর্যালোচনার অপেক্ষায় (Pending) রয়েছে।`
                  : 'আপনার প্রাপ্য সীমার মধ্যে এখনই সহজ শর্তে ঋণের আবেদন করতে পারেন।'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(summary.pendingLoanCount > 0 ? 'myloan' : 'apply')}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#16A36A] px-4 text-xs font-semibold text-white hover:bg-[#118455] cursor-pointer whitespace-nowrap"
            >
              <span>{summary.pendingLoanCount > 0 ? 'আবেদন দেখুন' : 'Apply Now'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Bottom Grid: Notices / Announcements & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Admin Notices & Announcements */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_12px_rgba(16,43,80,0.03)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#102B50]" />
              <h2 className="text-base font-bold text-[#102B50]">Notice & Announcements</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-semibold text-[#16A36A] hover:text-[#118455] cursor-pointer whitespace-nowrap"
            >
              সব নোটিশ
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {announcements.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">বর্তমানে কোনো ঘোষণা নেই।</p>
            ) : (
              announcements.map((item) => (
                <article key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.message}</p>
                </article>
              ))
            )}
          </div>
        </section>

        {/* Recent Activity */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_12px_rgba(16,43,80,0.03)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#102B50]" />
              <h2 className="text-base font-bold text-[#102B50]">Recent Activity · সাম্প্রতিক কার্যক্রম</h2>
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {activities.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">এখনো কোনো কার্যক্রম নথিভুক্ত হয়নি।</p>
            ) : (
              activities.slice(0, 5).map((act) => (
                <div key={act.id} className="py-3.5 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{act.title}</p>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                      {formatDate(act.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{act.description}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
