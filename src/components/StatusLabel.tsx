import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

interface StatusLabelProps {
  status: string;
  size?: 'sm' | 'md';
}

const STATUS_MAP: Record<string, { label: string; colorClass: string; Icon: typeof CheckCircle2 }> = {
  Active: { label: 'Active · চলমান', colorClass: 'text-[#16A36A]', Icon: CheckCircle2 },
  Completed: { label: 'Completed · সম্পন্ন', colorClass: 'text-[#102B50]', Icon: CheckCircle2 },
  Verified: { label: 'Verified · যাচাইকৃত', colorClass: 'text-[#16A36A]', Icon: CheckCircle2 },
  Paid: { label: 'Paid · পরিশোধিত', colorClass: 'text-[#16A36A]', Icon: CheckCircle2 },
  Confirmed: { label: 'Confirmed · নিশ্চিত', colorClass: 'text-[#16A36A]', Icon: CheckCircle2 },
  Resolved: { label: 'Resolved · সমাধানকৃত', colorClass: 'text-[#16A36A]', Icon: CheckCircle2 },
  Pending: { label: 'Pending · অপেক্ষমাণ', colorClass: 'text-amber-700', Icon: Clock },
  Upcoming: { label: 'Upcoming · আসন্ন', colorClass: 'text-[#102B50]', Icon: Clock },
  Open: { label: 'Open · খোলা', colorClass: 'text-amber-700', Icon: Clock },
  'In Progress': { label: 'In Progress · প্রক্রিয়াধীন', colorClass: 'text-blue-700', Icon: Clock },
  Rejected: { label: 'Rejected · বাতিল', colorClass: 'text-red-700', Icon: XCircle },
  Overdue: { label: 'Overdue · মেয়াদোত্তীর্ণ', colorClass: 'text-red-700', Icon: AlertCircle },
  NotSubmitted: { label: 'Not Verified · জমা হয়নি', colorClass: 'text-slate-600', Icon: AlertCircle },
};

export function StatusLabel({ status, size = 'sm' }: StatusLabelProps) {
  const cfg = STATUS_MAP[status] || {
    label: status,
    colorClass: 'text-slate-600',
    Icon: AlertCircle,
  };
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
        size === 'sm' ? 'text-xs' : 'text-sm'
      } ${cfg.colorClass}`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} />
      <span>{cfg.label}</span>
    </span>
  );
}
