import { X } from 'lucide-react';

interface LegalModalProps {
  type: 'privacy' | 'terms';
  onClose: () => void;
}

export function LegalModal({ type, onClose }: LegalModalProps) {
  const isPrivacy = type === 'privacy';
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-[#102B50]">
            {isPrivacy ? 'Privacy Policy · গোপনীয়তা নীতি' : 'Terms & Conditions · শর্তাবলি'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600">
          {isPrivacy ? (
            <>
              <p>
                Astha Credit আপনার ব্যক্তিগত তথ্যের গোপনীয়তা ও নিরাপত্তাকে সর্বোচ্চ অগ্রাধিকার দেয়।
              </p>
              <p>
                <strong>তথ্য সংগ্রহ:</strong> অ্যাকাউন্ট পরিচালনা, ঋণের আবেদন পর্যালোচনা এবং কিস্তির হিসাব সংরক্ষণের জন্য আপনার নাম, মোবাইল নম্বর, Gmail এবং ঠিকানা সংগ্রহ করা হয়।
              </p>
              <p>
                <strong>NID তথ্য নিরাপত্তা:</strong> বাস্তব NID তথ্য শুধুমাত্র আপনার স্পষ্ট সম্মতি নিয়ে অনুমোদিত যাচাইয়ের উদ্দেশ্যে নেওয়া হয় এবং সার্ভারে মাস্ক ও হ্যাশ অবস্থায় সুরক্ষিত থাকে।
              </p>
              <p>
                <strong>পাসওয়ার্ড সুরক্ষা:</strong> আপনার পাসওয়ার্ড এনক্রিপ্টেড হ্যাশ হিসেবে সংরক্ষিত হয়; কেউ তা দেখতে পারে না।
              </p>
            </>
          ) : (
            <>
              <p>
                Astha Credit পোর্টালে ঋণের আবেদন করার আগে নিচের শর্তাবলি মেনে চলা আবশ্যক:
              </p>
              <p>
                ১. আবেদনকারীকে সঠিক ও যাচাইযোগ্য ব্যক্তিগত এবং পরিচয়সংক্রান্ত তথ্য প্রদান করতে হবে।
              </p>
              <p>
                ২. প্রদর্শিত সার্ভিস চার্জ ও মোট পরিশোধযোগ্য অর্থ সার্ভার-সাইড হিসাব অনুযায়ী চূড়ান্ত হবে।
              </p>
              <p>
                ৩. প্রতিটি কিস্তি নির্ধারিত তারিখের মধ্যে পরিশোধ করতে হবে; বিলম্ব হলে কিস্তি Overdue হিসেবে চিহ্নিত হবে।
              </p>
              <p>
                ৪. পেমেন্ট যাচাই সম্পন্ন হওয়ার পরই সংশ্লিষ্ট কিস্তির স্ট্যাটাস Paid হিসেবে আপডেট হবে।
              </p>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 h-11 w-full rounded-xl bg-[#102B50] text-sm font-semibold text-white hover:bg-[#183D6F] cursor-pointer"
        >
          বন্ধ করুন
        </button>
      </div>
    </div>
  );
}
