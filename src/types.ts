export type VerificationStatus = 'NotSubmitted' | 'Pending' | 'Verified' | 'Rejected';
export type LoanStatus = 'Pending' | 'Active' | 'Completed' | 'Rejected';
export type InstallmentStatus = 'Paid' | 'Upcoming' | 'Overdue';
export type PaymentMethod = 'bKash' | 'Nagad' | 'Rocket' | 'Bank Transfer';
export type PaymentStatus = 'Pending' | 'Confirmed' | 'Rejected';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved';

export type NotificationType =
  | 'Loan Application Received'
  | 'Application Approved'
  | 'Application Rejected'
  | 'Payment Confirmed'
  | 'Payment Rejected'
  | 'Installment Reminder'
  | 'Identity Verification'
  | 'Important Announcement';

export interface SystemSettings {
  brandName: string;
  brandNameBn: string;
  defaultLoanLimit: number;
  minLoanAmount: number;
  maxLoanAmount: number;
  serviceChargePercent: number;
  requireIdentityVerification: boolean;
  allowedTenures: number[];
  allowedInstallments: number[];
  supportPhone: string;
  supportEmail: string;
  supportHours: string;
  supportAddress: string;
  paymentAccounts: {
    bKash: string;
    Nagad: string;
    Rocket: string;
    bankName: string;
    bankAccount: string;
    bankBranch: string;
  };
  updatedAt: string;
}

export interface IdentityVerification {
  status: VerificationStatus;
  fullName: string;
  nidMasked: string;
  dateOfBirth: string;
  presentAddress: string;
  consentAccepted: boolean;
  consentAt: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewNote: string;
}

export interface UserProfile {
  id: string;
  memberId: string;
  fullName: string;
  mobile: string;
  email: string;
  address: string;
  avatarUrl: string | null;
  loanLimit: number;
  joinedAt: string;
  identityVerification: IdentityVerification;
}

export interface Installment {
  id: string;
  loanId: string;
  userId: string;
  installmentNumber: number;
  amount: number;
  dueDate: string;
  status: InstallmentStatus;
  paidAt: string | null;
  paymentId: string | null;
}

export interface LoanRecord {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  principalAmount: number;
  approvedAmount: number | null;
  serviceChargePercent: number;
  serviceChargeAmount: number;
  totalPayable: number;
  paidAmount: number;
  remainingAmount: number;
  tenureDays: number;
  installmentCount: number;
  installmentAmount: number;
  status: LoanStatus;
  purpose: string;
  appliedAt: string;
  approvedAt: string | null;
  rejectedAt: string | null;
  completedAt: string | null;
  rejectionReason: string;
  dueDate: string | null;
  nextInstallmentDate: string | null;
  consentAccepted: boolean;
}

export interface PaymentRecord {
  id: string;
  transactionRef: string;
  loanId: string;
  installmentId: string | null;
  installmentNumber: number | null;
  userId: string;
  userName?: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  note: string;
  adminNote: string;
  createdAt: string;
  verifiedAt: string | null;
}

export interface NotificationItem {
  id: string;
  userId: string | null; // null = global announcement
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  linkPage?: PageRoute;
  relatedId?: string;
}

export interface ActivityItem {
  id: string;
  userId: string;
  title: string;
  description: string;
  createdAt: string;
  category: 'loan' | 'payment' | 'verification' | 'support' | 'account';
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  category: string;
  subject: string;
  message: string;
  status: TicketStatus;
  adminReply: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSummary {
  availableLoanLimit: number;
  totalLoanLimit: number;
  activeLoanAmount: number;
  totalPaidAmount: number;
  remainingAmount: number;
  activeLoan: LoanRecord | null;
  pendingLoanCount: number;
  unreadNotifications: number;
}

export interface UserBootstrapData {
  user: UserProfile;
  settings: SystemSettings;
  summary: DashboardSummary;
  loans: LoanRecord[];
  installments: Installment[];
  payments: PaymentRecord[];
  notifications: NotificationItem[];
  announcements: NotificationItem[];
  activities: ActivityItem[];
  tickets: SupportTicket[];
}

export interface AdminBootstrapData {
  settings: SystemSettings;
  users: UserProfile[];
  loans: LoanRecord[];
  installments: Installment[];
  payments: PaymentRecord[];
  announcements: NotificationItem[];
  tickets: SupportTicket[];
  stats: {
    totalUsers: number;
    pendingLoans: number;
    activeLoans: number;
    completedLoans: number;
    pendingVerifications: number;
    pendingPayments: number;
    openTickets: number;
    totalDisbursed: number;
    totalCollected: number;
  };
}

export type PageRoute =
  | 'home'
  | 'apply'
  | 'myloan'
  | 'loan-details'
  | 'installments'
  | 'history'
  | 'notifications'
  | 'profile'
  | 'support'
  | 'admin';

export interface LoanCalculation {
  principalAmount: number;
  serviceChargePercent: number;
  serviceChargeAmount: number;
  totalPayable: number;
  installmentCount: number;
  installmentAmount: number;
  tenureDays: number;
}
