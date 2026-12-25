import { ArrowRight, ChevronRight, FilePlus2, Wallet } from 'lucide-react';
import { formatBDT, formatDate } from '../lib/format';
import { LoanRecord, LoanStatus, PageRoute } from '../types';
import { StatusLabel } from './StatusLabel';

interface MyLoanPageProps {
  loans: LoanRecord[];
  onSelectLoan: (loanId: string) => void;
  onNavigate: (page: PageRoute) => void;
}

const SECTIONS: { status: LoanStatus; title: string; emptyText: string }[] = [
  { status: 'Active', title: 'Active Loan · চলমান ঋণ', emptyText: 'কোনো চলমান ঋণ নেই।' },
  { status: 'Pending', title: 'Pending Loan · অপেক্ষমাণ আবেদন', emptyText: 'কোনো অপেক্ষমাণ আবেদন নেই।' },
  { status: 'Completed', title: 'Completed Loan · পরিশোধিত ঋণ', emptyText: 'কোনো পরিশোধিত ঋণ নেই।' },
  { status: 'Rejected', title: 'Rejected Application · বাতিল আবেদন', emptyText: 'কোনো বাতিল আবেদন নেই।' },
];

export function MyLoanPage({ loans, onSelectLoan, onNavigate }: MyLoanPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#102B50]">My Loan · আমার ঋণসমূহ</h1>
          <p className="mt-1 text-sm text-slate-600">
            যেকোনো ঋণ কার্ডে ক্লিক করলে সম্পূর্ণ হিসাব, কিস্তি ও অগ্রগতি দেখতে পারবেন।
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('apply')}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16A36A] px-5 text-sm font-semibold text-white hover:bg-[#118455] cursor-pointer whitespace-nowrap"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>নতুন ঋণের আবেদন</span>
        </button>
      </div>

      {loans.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Wallet className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-[#102B50]">এখনো কোনো ঋণের আবেদন নেই</h2>
          <p className="mt-1 text-sm text-slate-500">
            সহজ শর্তে প্রথম ঋণের জন্য আবেদন করতে নিচের বাটনে ক্লিক করুন।
          </p>
          <button
            type="button"
            onClick={() => onNavigate('apply')}
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#16A36A] px-5 text-sm font-semibold text-white hover:bg-[#118455] cursor-pointer"
          >
            <span>Apply for Loan</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        SECTIONS.map((sec) => {
          const items = loans.filter((l) => l.status === sec.status);
          return (
            <section key={sec.status} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#102B50]">{sec.title}</h2>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {items.length} টি
                </span>
              </div>

              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-5 py-4 text-sm text-slate-500">
                  {sec.emptyText}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {items.map((loan) => (
                    <button
                      key={loan.id}
                      type="button"
                      onClick={() => onSelectLoan(loan.id)}
                      className="group flex w-full flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-[0_2px_10px_rgba(16,43,80,0.03)] transition-colors hover:border-[#102B50]/40 cursor-pointer"
                    >
                      <div className="flex w-full items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs text-slate-500">{loan.id}</p>
                          <p className="mt-1 text-xl font-bold text-[#102B50] tabular-nums">
                            {formatBDT(loan.approvedAmount ?? loan.principalAmount)}
                          </p>
                        </div>
                        <StatusLabel status={loan.status} />
                      </div>

                      <div className="mt-4 grid w-full grid-cols-2 gap-3 border-t border-slate-100 pt-3.5 text-xs">
                        <div>
                          <p className="text-slate-500">আবেদনের তারিখ</p>
                          <p className="mt-0.5 font-medium text-slate-800 tabular-nums">
                            {formatDate(loan.appliedAt)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">অনুমোদনের তারিখ</p>
                          <p className="mt-0.5 font-medium text-slate-800 tabular-nums">
                            {formatDate(loan.approvedAt)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">পরিশোধের সময়সীমা</p>
                          <p className="mt-0.5 font-medium text-slate-800 tabular-nums">
                            {loan.tenureDays} দিন · {loan.installmentCount} কিস্তি
                          </p>
                        </div>
                        <div className="flex items-end justify-end">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#16A36A] group-hover:translate-x-0.5 transition-transform">
                            <span>বিস্তারিত</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
