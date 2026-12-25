import { ArrowLeft, Calendar, ListChecks } from 'lucide-react';
import { formatBDT, formatDate } from '../lib/format';
import { Installment, LoanRecord } from '../types';
import { StatusLabel } from './StatusLabel';

interface LoanDetailsPageProps {
  loan: LoanRecord;
  installments: Installment[];
  onBack: () => void;
  onViewInstallments: (loanId: string) => void;
}

export function LoanDetailsPage({
  loan,
  installments,
  onBack,
  onViewInstallments,
}: LoanDetailsPageProps) {
  const loanInsts = installments.filter((i) => i.loanId === loan.id);
  const paidCount = loanInsts.filter((i) => i.status === 'Paid').length;
  const remainingCount = Math.max(0, loan.installmentCount - paidCount);
  const progressPercent =
    loan.totalPayable > 0
      ? Math.min(100, Math.round((loan.paidAmount / loan.totalPayable) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#102B50] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>My Loan-এ ফিরে যান</span>
      </button>

      {/* Main Summary Header */}
      <section className="rounded-2xl bg-[#102B50] p-6 text-white shadow-[0_12px_28px_rgba(16,43,80,0.14)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-slate-300">{loan.id}</p>
            <h1 className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">
              {formatBDT(loan.approvedAmount ?? loan.principalAmount)}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {loan.purpose || 'Personal Requirement'} · আবেদনের তারিখ {formatDate(loan.appliedAt)}
            </p>
          </div>
          <span className="rounded-lg bg-white px-3 py-1.5">
            <StatusLabel status={loan.status} size="md" />
          </span>
        </div>

        {/* Progress Bar */}
        <div className="mt-7">
          <div className="flex items-center justify-between text-xs text-slate-200">
            <span>পরিশোধের অগ্রগতি (Repayment Progress)</span>
            <span className="font-semibold tabular-nums">{progressPercent}% সম্পন্ন</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#16A36A] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-300 tabular-nums">
            <span>পরিশোধিত: {formatBDT(loan.paidAmount)}</span>
            <span>বাকি: {formatBDT(loan.remainingAmount)}</span>
          </div>
        </div>
      </section>

      {loan.status === 'Rejected' && loan.rejectionReason && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <strong>বাতিলের কারণ:</strong> {loan.rejectionReason}
        </div>
      )}

      {/* Detailed Breakdown Grid */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,43,80,0.03)]">
        <h2 className="text-base font-bold text-[#102B50]">আর্থিক বিস্তারিত বিবরণ</h2>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="border-b border-slate-100 pb-3 sm:border-b-0 sm:pb-0">
            <p className="text-xs text-slate-500">মোট ঋণের পরিমাণ (Requested)</p>
            <p className="mt-1 text-lg font-bold text-[#102B50] tabular-nums">
              {formatBDT(loan.principalAmount)}
            </p>
          </div>
          <div className="border-b border-slate-100 pb-3 sm:border-b-0 sm:pb-0">
            <p className="text-xs text-slate-500">অনুমোদিত অর্থ (Approved Amount)</p>
            <p className="mt-1 text-lg font-bold text-[#102B50] tabular-nums">
              {loan.approvedAmount !== null ? formatBDT(loan.approvedAmount) : 'অপেক্ষমাণ'}
            </p>
          </div>
          <div className="border-b border-slate-100 pb-3 sm:border-b-0 sm:pb-0">
            <p className="text-xs text-slate-500">সার্ভিস চার্জ ({loan.serviceChargePercent}%)</p>
            <p className="mt-1 text-lg font-bold text-[#102B50] tabular-nums">
              {formatBDT(loan.serviceChargeAmount)}
            </p>
          </div>
          <div className="border-b border-slate-100 pb-3 sm:border-b-0 sm:pb-0">
            <p className="text-xs text-slate-500">মোট পরিশোধযোগ্য অর্থ (Total Payable)</p>
            <p className="mt-1 text-lg font-bold text-[#102B50] tabular-nums">
              {formatBDT(loan.totalPayable)}
            </p>
          </div>
          <div className="border-b border-slate-100 pb-3 sm:border-b-0 sm:pb-0">
            <p className="text-xs text-slate-500">ইতোমধ্যে পরিশোধিত (Paid Amount)</p>
            <p className="mt-1 text-lg font-bold text-[#16A36A] tabular-nums">
              {formatBDT(loan.paidAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">বাকি অর্থ (Remaining Amount)</p>
            <p className="mt-1 text-lg font-bold text-[#102B50] tabular-nums">
              {formatBDT(loan.remainingAmount)}
            </p>
          </div>
        </div>
      </section>

      {/* Installment Stats */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,43,80,0.03)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#102B50]">কিস্তির তথ্য (Installment Summary)</h2>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-[#16A36A]" />
              <span>পরিশোধের সময়সীমা: {loan.tenureDays} দিন</span>
              <span aria-hidden="true">·</span>
              <span>অনুমোদনের তারিখ: {formatDate(loan.approvedAt)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onViewInstallments(loan.id)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16A36A] px-5 text-sm font-semibold text-white hover:bg-[#118455] cursor-pointer whitespace-nowrap"
          >
            <ListChecks className="h-4 w-4" />
            <span>সব কিস্তি দেখুন ও পরিশোধ করুন</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-4 border-t border-slate-100 pt-4 text-center sm:text-left">
          <div>
            <p className="text-xs text-slate-500">মোট কিস্তি</p>
            <p className="mt-1 text-xl font-bold text-[#102B50] tabular-nums">
              {loan.installmentCount} টি
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">পরিশোধিত কিস্তি</p>
            <p className="mt-1 text-xl font-bold text-[#16A36A] tabular-nums">{paidCount} টি</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">বাকি কিস্তি</p>
            <p className="mt-1 text-xl font-bold text-[#102B50] tabular-nums">
              {remainingCount} টি
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
