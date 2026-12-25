import { Bell, CheckCheck, Megaphone } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { NotificationItem, PageRoute, UserBootstrapData } from '../types';

interface NotificationsPageProps {
  notifications: NotificationItem[];
  onUpdated: (data: UserBootstrapData) => void;
  onNavigate: (page: PageRoute) => void;
}

export function NotificationsPage({
  notifications,
  onUpdated,
  onNavigate,
}: NotificationsPageProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markRead(id: string) {
    try {
      const res = await apiRequest<{ data: UserBootstrapData }>('/api/notifications/read', {
        method: 'POST',
        body: JSON.stringify({ id }),
      });
      onUpdated(res.data);
    } catch {
      // Ignore quietly
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#102B50]">
            Notifications · নোটিফিকেশন
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Admin নোটিশ, আবেদন আপডেট, পেমেন্ট নিশ্চিতকরণ এবং কিস্তির রিমাইন্ডার।
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markRead('all')}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-[#102B50] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <CheckCheck className="h-4 w-4 text-[#16A36A]" />
            <span>সব পঠিত হিসেবে চিহ্নিত করুন</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Bell className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-[#102B50]">কোনো নোটিফিকেশন নেই</h2>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => {
            const isAnnouncement = item.type === 'Important Announcement' || item.userId === null;
            return (
              <article
                key={item.id}
                onClick={() => {
                  if (!item.read) markRead(item.id);
                  if (item.linkPage) onNavigate(item.linkPage);
                }}
                className={`rounded-2xl border p-5 transition-colors cursor-pointer ${
                  item.read
                    ? 'border-slate-200 bg-white'
                    : 'border-[#16A36A]/40 bg-emerald-50/40'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isAnnouncement
                        ? 'bg-[#102B50]/10 text-[#102B50]'
                        : 'bg-[#16A36A]/10 text-[#16A36A]'
                    }`}
                  >
                    {isAnnouncement ? (
                      <Megaphone className="h-5 w-5" />
                    ) : (
                      <Bell className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {item.type}
                        {!item.read && ' · নতুন (Unread)'}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                    <h2 className="mt-1 text-sm font-bold text-[#102B50]">{item.title}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.message}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
