import { FormEvent, useState } from 'react';
import { ChevronDown, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { SupportTicket, SystemSettings, UserBootstrapData } from '../types';
import { StatusLabel } from './StatusLabel';

interface HelpSupportPageProps {
  settings: SystemSettings;
  tickets: SupportTicket[];
  onUpdated: (data: UserBootstrapData) => void;
}

const FAQS = [
  {
    q: 'ঋণের আবেদন অনুমোদন হতে কত সময় লাগে?',
    a: 'আপনার পরিচয় যাচাই (Verified) সম্পন্ন থাকলে সাধারণত ২৪ ঘণ্টার মধ্যে Admin যাচাই করে সিদ্ধান্ত জানিয়ে দেন।',
  },
  {
    q: 'কিস্তি পরিশোধ করলে স্ট্যাটাস কখন Paid হবে?',
    a: 'পেমেন্ট রেফারেন্স জমা দেওয়ার পর যাচাই সম্পন্ন হলে স্বয়ংক্রিয়ভাবে কিস্তির অবস্থা Paid হয়ে যায় এবং বাকি টাকার হিসাব আপডেট হয়।',
  },
  {
    q: 'আমার NID তথ্য কি নিরাপদ?',
    a: 'হ্যাঁ। আপনার NID নম্বর সম্পূর্ণভাবে মাস্ক ও হ্যাশ করে সংরক্ষিত হয় এবং শুধুমাত্র অনুমোদিত যাচাই প্রক্রিয়ায় ব্যবহৃত হয়।',
  },
  {
    q: 'পেমেন্ট রসিদ কোথায় পাব?',
    a: 'History (Payment History) পেজে প্রতিটি পেমেন্টের পাশে “রসিদ দেখুন” বাটন থেকে রসিদ দেখা ও ডাউনলোড করা যাবে।',
  },
];

export function HelpSupportPage({ settings, tickets, onUpdated }: HelpSupportPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [category, setCategory] = useState('Loan Application');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await apiRequest<{ ticket: SupportTicket; data: UserBootstrapData }>(
        '/api/tickets',
        {
          method: 'POST',
          body: JSON.stringify({ category, subject, message }),
        }
      );
      setSubject('');
      setMessage('');
      setSuccess(`আপনার অভিযোগটি (${res.ticket.id}) সফলভাবে Admin-এর কাছে পাঠানো হয়েছে।`);
      onUpdated(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অভিযোগ জমা দেওয়া যায়নি।');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102B50]">Help & Support · সহায়তা ও অভিযোগ</h1>
        <p className="mt-1 text-sm text-slate-600">
          যেকোনো সমস্যা বা প্রশ্নের জন্য সরাসরি আমাদের সহায়তা কেন্দ্রে যোগাযোগ করুন।
        </p>
      </div>

      {/* Contact Details */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Phone className="h-5 w-5 text-[#16A36A]" />
          <p className="mt-2 text-xs text-slate-500">হেল্পলাইন নম্বর</p>
          <p className="mt-0.5 text-sm font-semibold text-[#102B50] tabular-nums">
            {settings.supportPhone}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Mail className="h-5 w-5 text-[#16A36A]" />
          <p className="mt-2 text-xs text-slate-500">সাপোর্ট ইমেইল</p>
          <p className="mt-0.5 text-sm font-semibold text-[#102B50] break-all">
            {settings.supportEmail}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Clock className="h-5 w-5 text-[#16A36A]" />
          <p className="mt-2 text-xs text-slate-500">সেবার সময়</p>
          <p className="mt-0.5 text-sm font-semibold text-[#102B50]">{settings.supportHours}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <MapPin className="h-5 w-5 text-[#16A36A]" />
          <p className="mt-2 text-xs text-slate-500">অফিস ঠিকানা</p>
          <p className="mt-0.5 text-sm font-semibold text-[#102B50]">{settings.supportAddress}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Submit Complaint Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
          <h2 className="text-base font-bold text-[#102B50]">
            Submit Complaint · অভিযোগ বা বার্তা পাঠান
          </h2>
          {success && (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
              {success}
            </div>
          )}
          {error && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">ধরন (Category)</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
              >
                <option value="Loan Application">ঋণের আবেদন</option>
                <option value="Payment & Installment">পেমেন্ট ও কিস্তি</option>
                <option value="Identity Verification">পরিচয় যাচাই (NID)</option>
                <option value="Account Issue">অ্যাকাউন্ট সমস্যা</option>
                <option value="Other">অন্যান্য</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">বিষয় (Subject)</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="সংক্ষেপে সমস্যার বিষয় লিখুন"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">বিস্তারিত বার্তা</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="আপনার সমস্যা বা অভিযোগের বিস্তারিত লিখুন..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 focus:border-[#102B50] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#16A36A] px-5 text-sm font-semibold text-white hover:bg-[#118455] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{loading ? 'পাঠানো হচ্ছে...' : 'অভিযোগ জমা দিন'}</span>
            </button>
          </form>
        </section>

        {/* FAQ Accordion */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
          <h2 className="text-base font-bold text-[#102B50]">FAQ · সাধারণ জিজ্ঞাসা</h2>
          <div className="mt-4 divide-y divide-slate-100">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 py-1 text-left text-sm font-semibold text-[#102B50] cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* User's Submitted Complaints */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-bold text-[#102B50]">আমার অভিযোগের তালিকা ও অবস্থা</h2>
        {tickets.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">আপনি এখনো কোনো অভিযোগ জমা দেননি।</p>
        ) : (
          <div className="mt-4 space-y-3">
            {tickets.map((t) => (
              <article key={t.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500">
                    {t.id} · {t.category}
                  </span>
                  <StatusLabel status={t.status} />
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-[#102B50]">{t.subject}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.message}</p>
                <p className="mt-2 text-[11px] text-slate-400 tabular-nums">
                  জমা: {formatDateTime(t.createdAt)}
                </p>
                {t.adminReply && (
                  <div className="mt-3 rounded-lg bg-[#F4F7FB] p-3 text-xs text-slate-800">
                    <strong className="text-[#102B50]">Admin উত্তর:</strong> {t.adminReply}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
