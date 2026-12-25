import { FormEvent, useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, CreditCard, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatBDT, formatDate } from '../lib/format';
import { Installment, LoanRecord, PaymentMethod, SystemSettings, UserBootstrapData } from '../types';
import { StatusLabel } from './StatusLabel';

interface InstallmentsPageProps {
  loan: LoanRecord;
  installments: Installment[];
  settings: SystemSettings;
  onBack: () => void;
  onUpdated: (data: UserBootstrapData) => void;
}

const METHODS: PaymentMethod[] = ['bKash', 'Nagad', 'Rocket', 'Bank Transfer'];

export function InstallmentsPage({
  loan,
  installments,
  settings,
  onBack,
  onUpdated,
}: InstallmentsPageProps) {
  const list = installments
    .filter((i) => i.loanId === loan.id)
    .sort((a, b) => a.installmentNumber - b.installmentNumber);

  const [payingInst, setPayingInst] = useState<Installment | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [transactionRef, setTransactionRef] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function openPayModal(inst: Installment) {
    setPayingInst(inst);
    setAmount(Math.min(inst.amount, loan.remainingAmount));
    setTransactionRef('');
    setNote('');
    setError('');
  }

  async function handlePaymentSubmit(e: FormEvent) {
    e.preventDefault();
    if (!payingInst) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ data: UserBootstrapData }>('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          loanId: loan.id,
          installmentId: payingInst.id,
          method,
          transactionRef,
          amount,
          note,
        }),
      });
      setPayingInst(null);
      setSuccess(
        `কিস্তি #${payingInst.installmentNumber} এর পেমেন্ট তথ্য জমা হয়েছে। যাচাই সম্পন্ন হলে স্ট্যাটাস স্বয়ংক্রিয়ভাবে Paid হবে।`
      );
      onUpdated(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'পেমেন্ট জমা দেওয়া যায়নি।');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#102B50] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Loan Details-এ ফিরে যান</span>
      </button>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-slate-500">{loan.id}</p>
          <h1 className="text-2xl font-bold text-[#102B50]">
            Installments · কিস্তির তালিকা
          </h1>
        </div>
        <p className="text-sm font-semibold text-[#102B50] tabular-nums">
          বাকি অর্থ: {formatBDT(loan.remainingAmount)}
        </p>
      </div>

      {success && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A36A]" />
          <span>{success}</span>
        </div>
      )}

      {list.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          এই ঋণটি অনুমোদিত (Approved) হওয়ার পর স্বয়ংক্রিয়ভাবে কিস্তির সময়সূচি তৈরি হবে।
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {list.map((inst) => (
            <article
              key={inst.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(16,43,80,0.03)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Installment #{inst.installmentNumber} · কিস্তি {inst.installmentNumber}
                  </p>
                  <p className="mt-1 text-xl font-bold text-[#102B50] tabular-nums">
                    {formatBDT(inst.amount)}
                  </p>
                </div>
                <StatusLabel status={inst.status} />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  নির্ধারিত তারিখ: {formatDate(inst.dueDate)}
                </span>

                {inst.status === 'Paid' ? (
                  <span className="text-[#16A36A] font-medium tabular-nums">
                    পরিশোধ: {formatDate(inst.paidAt)}
                  </span>
                ) : (
                  loan.status === 'Active' && (
                    <button
                      type="button"
                      onClick={() => openPayModal(inst)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16A36A] px-3.5 text-xs font-semibold text-white hover:bg-[#118455] cursor-pointer"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>Pay Now</span>
                    </button>
                  )
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Submit Payment Modal */}
      {payingInst && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#102B50]">
                কিস্তি #{payingInst.installmentNumber} পরিশোধ
              </h2>
              <button
                type="button"
                onClick={() => setPayingInst(null)}
                aria-label="Close payment modal"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-[#F4F7FB] p-3.5 text-xs text-slate-700 space-y-1">
              <p className="font-semibold text-[#102B50]">পেমেন্ট অ্যাকাউন্ট তথ্য:</p>
              <p>bKash: {settings.paymentAccounts.bKash}</p>
              <p>Nagad: {settings.paymentAccounts.Nagad}</p>
              <p>Rocket: {settings.paymentAccounts.Rocket}</p>
              <p>
                Bank: {settings.paymentAccounts.bankName} ({settings.paymentAccounts.bankAccount})
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handlePaymentSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  পেমেন্ট মেথড
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
                >
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  পরিমাণ (৳)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={loan.remainingAmount}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value) || 0)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold tabular-nums text-slate-900 focus:border-[#102B50] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Transaction ID / Reference নম্বর
                </label>
                <input
                  type="text"
                  required
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="উদাহরণ: 9AB4K2X7PQ"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm uppercase text-slate-900 focus:border-[#102B50] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  নোট (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="প্রেরকের নম্বর বা মন্তব্য"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-12 w-full rounded-xl bg-[#16A36A] text-sm font-semibold text-white hover:bg-[#118455] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'জমা হচ্ছে...' : 'পেমেন্ট যাচাইয়ের জন্য জমা দিন'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
