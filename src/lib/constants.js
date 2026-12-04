
/**
 * SPL LEADX
 * Global application constants
 */

export const APP_CONFIG = {
  name: "SPL LEADX",
  fullName: "SPL LEADX - Earn More Opportunities",
  tagline: "Earn More. Grow Faster.",
  description:
    "Discover earning opportunities, manage leads and track your rewards.",
  currency: "INR",
  currencySymbol: "₹",
  country: "India",
  countryCode: "IN",
  defaultLanguage: "en-IN",
  supportEmail: "support@splleadx.com",
  defaultTheme: "dark",
};

export const APP_ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",

  dashboard: "/app",
  campaigns: "/app/campaigns",
  wallet: "/app/wallet",
  referrals: "/app/referrals",
  notifications: "/app/notifications",
  support: "/app/support",
  profile: "/app/profile",

  admin: "/admin",
  adminCampaigns: "/admin/campaigns",
  adminUsers: "/admin/users",
  adminLeads: "/admin/leads",
  adminWallet: "/admin/wallet",
  adminWithdrawals: "/admin/withdrawals",
  adminSupport: "/admin/support",
  adminNotifications: "/admin/notifications",
  adminAnalytics: "/admin/analytics",
  adminSettings: "/admin/settings",
  adminLogs: "/admin/logs",
};

export const USER_NAVIGATION = [
  {
    label: "Home",
    path: APP_ROUTES.dashboard,
    icon: "House",
  },
  {
    label: "Wallet",
    path: APP_ROUTES.wallet,
    icon: "Wallet",
  },
  {
    label: "Tasks",
    path: APP_ROUTES.campaigns,
    icon: "ClipboardList",
  },
  {
    label: "Profile",
    path: APP_ROUTES.profile,
    icon: "UserRound",
  },
];

export const ADMIN_NAVIGATION = [
  {
    label: "Dashboard",
    path: APP_ROUTES.admin,
    icon: "LayoutDashboard",
  },
  {
    label: "Campaigns",
    path: APP_ROUTES.adminCampaigns,
    icon: "Megaphone",
  },
  {
    label: "Users",
    path: APP_ROUTES.adminUsers,
    icon: "Users",
  },
  {
    label: "Leads",
    path: APP_ROUTES.adminLeads,
    icon: "ClipboardCheck",
  },
  {
    label: "Wallet",
    path: APP_ROUTES.adminWallet,
    icon: "Wallet",
  },
  {
    label: "Withdrawals",
    path: APP_ROUTES.adminWithdrawals,
    icon: "ArrowDownToLine",
  },
  {
    label: "Support",
    path: APP_ROUTES.adminSupport,
    icon: "MessageCircle",
  },
  {
    label: "Notifications",
    path: APP_ROUTES.adminNotifications,
    icon: "Bell",
  },
  {
    label: "Analytics",
    path: APP_ROUTES.adminAnalytics,
    icon: "ChartNoAxesCombined",
  },
  {
    label: "Settings",
    path: APP_ROUTES.adminSettings,
    icon: "Settings",
  },
  {
    label: "Activity Logs",
    path: APP_ROUTES.adminLogs,
    icon: "History",
  },
];

export const USER_ROLES = {
  USER: "user",
  ADMIN: "admin",
  SUPER_ADMIN: "super_admin",
};

export const CAMPAIGN_STATUS = {
  DRAFT: "draft",
  ACTIVE: "active",
  PAUSED: "paused",
  ENDED: "ended",
  ARCHIVED: "archived",
};

export const LEAD_STATUS = {
  PENDING: "pending",
  IN_PROGRESS: "in_progress",
  APPROVED: "approved",
  REJECTED: "rejected",
};

export const WITHDRAWAL_STATUS = {
  PENDING: "pending",
  UNDER_REVIEW: "under_review",
  APPROVED: "approved",
  PROCESSING: "processing",
  PAID: "paid",
  REJECTED: "rejected",
  FAILED: "failed",
};

export const WITHDRAWAL_METHODS = [
  {
    id: "upi",
    label: "UPI",
    description: "Withdraw to your UPI ID",
    icon: "Smartphone",
  },
  {
    id: "bank",
    label: "Bank Transfer",
    description: "Withdraw directly to your bank account",
    icon: "Landmark",
  },
  {
    id: "google_play",
    label: "Google Play Redeem Code",
    description: "Redeem through a Google Play code",
    icon: "Gift",
  },
];

export const CAMPAIGN_CATEGORIES = [
  "Bank Account",
  "Credit Card",
  "Demat Account",
  "Loan",
  "Insurance",
  "Shopping",
  "Mobile Apps",
  "Other",
];

export const REFERRAL_CONFIG = {
  rewardAmount: 50,
  currency: "INR",
  minimumCompletedTasks: 1,
  requiresAdminReview: true,
};

export const VALIDATION_LIMITS = {
  nameMinLength: 2,
  nameMaxLength: 60,
  passwordMinLength: 8,
  mobileLength: 10,
  maxBankAccounts: 2,
};

export const PAGINATION = {
  defaultPage: 1,
  defaultLimit: 10,
  maxLimit: 100,
};

export const STORAGE_KEYS = {
  theme: "spl_leadx_theme",
  onboardingCompleted: "spl_leadx_onboarding_completed",
};

export const NOTIFICATION_TYPES = {
  GENERAL: "general",
  LEAD_UPDATE: "lead_update",
  WALLET: "wallet",
  WITHDRAWAL: "withdrawal",
  REFERRAL: "referral",
  CAMPAIGN: "campaign",
  SUPPORT: "support",
};
