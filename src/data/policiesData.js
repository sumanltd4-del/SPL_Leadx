import { LEGAL_CONFIG } from "../config/legalConfig";

const {
  platformName,
  websiteUrl,
  effectiveDate,
  lastUpdated,
  version,
  legalEntityName,
  supportEmail,
  privacyEmail,
  registeredOfficeAddress,
  grievanceOfficerName,
  grievanceOfficerDesignation,
  grievanceOfficerContact,
} = LEGAL_CONFIG;

export const POLICIES_DATA = [
  {
    slug: "terms",
    cardNumber: "01",
    iconName: "FileText",
    title: "Terms & Conditions",
    cardDescription: "User agreement, platform rules and conditions.",
    route: "/app/legal/terms",
    accent: "emerald",
    version,
    effectiveDate,
    lastUpdated,
    intro: `These Terms & Conditions govern access to and use of ${platformName} (${websiteUrl}), including campaign discovery, lead submission, wallet tracking, referrals, and account services.`,
    importantNotice: `${platformName} is a digital campaign discovery, lead submission, task management, and reward tracking platform. It does not guarantee fixed or minimum income.`,
    relatedSlugs: ["privacy", "rewards", "campaigns"],
    sections: [
      {
        heading: "1. Introduction & Acceptance",
        paragraphs: [
          `Welcome to ${platformName}. By creating an account, logging in, or using the platform, you agree to comply with these Terms & Conditions and applicable Indian laws.`,
          `If you do not agree with these Terms, please discontinue using ${platformName}.`,
        ],
      },
      {
        heading: "2. Eligibility & Account Registration",
        paragraphs: [
          "You must be at least 18 years old and legally competent to contract under applicable Indian law to register and participate in campaigns.",
          "You agree to submit accurate registration details (such as full legal name, valid email address, and active mobile number) and maintain only one personal account unless expressly authorized.",
          "You are responsible for keeping your password, 6-digit PIN, and session credentials confidential and for reporting suspected unauthorized access promptly.",
        ],
      },
      {
        heading: "3. Campaign Participation & Lead Submissions",
        paragraphs: [
          "Each campaign has its own eligibility criteria, instructions, timelines, verification process, and rejection conditions displayed on the platform.",
          "Users must submit genuine, accurate leads with proper customer authorization/consent and must never use fake identities, bots, duplicate leads, or unauthorized personal data.",
        ],
      },
      {
        heading: "4. Rewards, Wallet, Withdrawals & Referrals",
        paragraphs: [
          "Rewards apply only to eligible activities that pass verification and provider rules. Pending rewards are not confirmed or withdrawable earnings.",
          "Withdrawals are subject to eligibility checks, KYC/bank ownership rules where applicable, and disclosed terms. Reversals or adjustments may occur where fraud, duplicate activity, provider reversal, or verification errors are identified, with notice and a dispute opportunity.",
          "Where the ₹50 referral campaign is active, eligibility requires valid referral registration, completion of at least one qualifying task by the referred user, verification, and administrative review.",
        ],
      },
      {
        heading: "5. Prohibited Conduct, Suspension & Third-Party Campaigns",
        paragraphs: [
          "Fraud, impersonation, referral manipulation, scraping, vulnerability exploitation, or misleading financial promises are strictly prohibited and may lead to suspension or termination.",
          "Third-party campaigns are governed by their respective providers' terms and approval decisions. Subject to non-excludable statutory rights under Indian law, liability is limited to the extent permitted.",
        ],
      },
      {
        heading: "6. Governing Law & Dispute Resolution",
        paragraphs: [
          `Operated by ${legalEntityName}. Governed by the laws of India, subject to competent courts having jurisdiction over the properly identified registered office of the operator.`,
          `Support & Grievance Contact: ${supportEmail} | ${grievanceOfficerName} (${grievanceOfficerDesignation}) — ${grievanceOfficerContact}.`,
        ],
      },
    ],
  },
  {
    slug: "privacy",
    cardNumber: "02",
    iconName: "ShieldCheck",
    title: "Privacy Policy",
    cardDescription: "How we collect, use and protect personal information.",
    route: "/app/legal/privacy",
    accent: "turquoise",
    version,
    effectiveDate,
    lastUpdated,
    intro: `This Privacy Policy explains how ${platformName} collects, uses, stores, shares, and protects personal data in alignment with the Information Technology Act, 2000, the Digital Personal Data Protection Act, 2023, and applicable DPDP rules.`,
    importantNotice: `${platformName} never asks for your ATM PIN, UPI PIN, net-banking password, or banking OTP.`,
    relatedSlugs: ["terms", "security", "grievance"],
    sections: [
      {
        heading: "1. Categories of Information Collected",
        paragraphs: [
          "Registration & Profile Data: Full name, email address, mobile number, user ID, referral code, and account timestamps.",
          "KYC & Payment Data (when applicable): Identity/address details submitted for verification, and bank account holder name, account number, IFSC, or UPI ID for eligible withdrawals.",
          "Campaign, Lead & Technical Data: Campaign IDs, lead details submitted by users, verification statuses, IP address, device/browser/OS metadata, session records, and error logs.",
        ],
      },
      {
        heading: "2. Purpose of Processing & Customer Consent",
        paragraphs: [
          "We process personal information for account creation, authentication, verification emails, campaign tracking, reward calculation, wallet/withdrawal processing, fraud prevention, support, and legal compliance.",
          "Where users submit customer lead details, users must obtain prior authorization/consent from the individual and explain the campaign purpose.",
        ],
      },
      {
        heading: "3. Information Sharing & Database Infrastructure",
        paragraphs: [
          "We do not sell personal data as a general business practice. Information may be shared with relevant campaign providers, payment/verification partners, technical/hosting providers (including Supabase for authentication and database services), or authorities when required by law.",
          "Some infrastructure providers may process data outside India in accordance with applicable Indian legal requirements.",
        ],
      },
      {
        heading: "4. Retention, Security & Breach Response",
        paragraphs: [
          "Data is retained only as long as reasonably necessary for operational, verification, security, dispute, or legal/financial recordkeeping obligations. Account closure does not automatically erase records required by law.",
          "We apply reasonable technical and organizational safeguards and investigate/respond to security incidents or breaches as required by law.",
        ],
      },
      {
        heading: "5. User Rights, Cookies & Grievance Contact",
        paragraphs: [
          "Subject to applicable law and verification, users may request access, correction/update, erasure, consent withdrawal, nomination (where applicable), and grievance redressal.",
          `Privacy & Grievance Contact: ${privacyEmail} | ${supportEmail} | ${grievanceOfficerName} (${grievanceOfficerDesignation}) — ${registeredOfficeAddress}.`,
        ],
      },
    ],
  },
  {
    slug: "rewards",
    cardNumber: "03",
    iconName: "Wallet",
    title: "Reward & Withdrawal Policy",
    cardDescription: "Wallet balances, approved rewards, payout requirements and withdrawal rules.",
    route: "/app/legal/rewards",
    accent: "emerald",
    version,
    effectiveDate,
    lastUpdated,
    intro: `This policy governs how rewards are tracked in the ${platformName} Wallet and how eligible balances may be requested for withdrawal.`,
    importantNotice: "Pending rewards are not confirmed or withdrawable earnings. Rewards are not guaranteed income.",
    relatedSlugs: ["terms", "campaigns", "referrals"],
    sections: [
      {
        heading: "1. Reward Lifecycle & Lead Outcomes",
        paragraphs: [
          "Each campaign defines its own reward structure and qualifying actions. Leads or tasks may move through Pending, In Progress, Approved, Rejected, or Cancelled states.",
          "Rejected leads and unverified activities do not generate withdrawable rewards unless expressly stated in campaign terms.",
        ],
      },
      {
        heading: "2. Wallet Ledger & Reversals",
        paragraphs: [
          "The wallet displays available balance, pending rewards, approved earnings, withdrawal history, and status updates.",
          "If a reward was approved due to fraud, duplicate submissions, provider reversal, or a genuine verification error, it may be reversed or adjusted with documented reason and a dispute opportunity.",
        ],
      },
      {
        heading: "3. Withdrawal Eligibility, Methods & Failures",
        paragraphs: [
          "Withdrawals of eligible available balance may require meeting minimum limits (if configured), completing KYC, and using payment details (such as UPI, bank transfer, or supported redemption options where enabled) matching the verified user.",
          "Any disclosed fee is shown before confirmation. Failed, returned, or disputed payouts can be raised via Support with transaction references.",
        ],
      },
    ],
  },
  {
    slug: "campaigns",
    cardNumber: "04",
    iconName: "ClipboardList",
    title: "Campaign & Lead Policy",
    cardDescription: "Campaign eligibility, lead submission, verification and rejection rules.",
    route: "/app/legal/campaigns",
    accent: "turquoise",
    version,
    effectiveDate,
    lastUpdated,
    intro: `This policy explains rules for exploring campaigns, submitting customer leads, verification workflows, and handling rejections on ${platformName}.`,
    importantNotice: "Submitting a lead does not guarantee approval or reward payout.",
    relatedSlugs: ["terms", "rewards", "privacy"],
    sections: [
      {
        heading: "1. Campaign Eligibility & Instructions",
        paragraphs: [
          "Users must review campaign rules, eligibility criteria, caps, and timelines before participating, and follow required steps accurately without misrepresenting offers.",
          "Campaigns may be paused, modified, or closed based on partner limits or operational requirements.",
        ],
      },
      {
        heading: "2. Genuine Leads, Consent & Invalid/Duplicate Rules",
        paragraphs: [
          "Customer contact and application details must be accurate, genuine, and submitted only after obtaining proper consent/authorization from the customer.",
          "Duplicate submissions, fabricated/random contact details, unauthorized data, or verification manipulation result in rejection and potential account action.",
        ],
      },
      {
        heading: "3. Statuses, Verification, Appeals & Third-Party Providers",
        paragraphs: [
          "Leads may show Pending, In Progress, Approved, Rejected, or Cancelled based on checks by platform reviewers, verification partners, or third-party campaign providers.",
          "Final underwriting or product approval decisions rest with third-party providers. Users may contact Support with lead/transaction details to seek clarification.",
        ],
      },
    ],
  },
  {
    slug: "referrals",
    cardNumber: "05",
    iconName: "Users",
    title: "Referral Policy",
    cardDescription: "Referral eligibility, qualifying tasks, reward conditions and referral abuse prevention.",
    route: "/app/legal/referrals",
    accent: "emerald",
    version,
    effectiveDate,
    lastUpdated,
    intro: `This policy defines how referral invitations, qualifying conditions, and anti-abuse controls work under the ${platformName} referral structure.`,
    importantNotice: "A referral sign-up alone does not guarantee a reward. Self-referrals and fake accounts are prohibited.",
    relatedSlugs: ["terms", "rewards", "security"],
    sections: [
      {
        heading: "1. How Referral Qualification Works (₹50 Referral Model)",
        paragraphs: [
          "An eligible registered user shares their referral code, and a new user registers using that referral code.",
          "Where the ₹50 referral campaign is active, the referred user must complete at least one qualifying task, pass applicable verification, and undergo administrative review before the ₹50 reward is credited to the referrer's wallet.",
        ],
      },
      {
        heading: "2. Anti-Abuse Rules & Status Tracking",
        paragraphs: [
          "Self-referrals, duplicate accounts, bot or synthetic sign-ups, and coordinated referral abuse are prohibited and may lead to reward cancellation or account restrictions after review.",
          "Users can track referral progress in-app; campaign amounts or rules for future promotions may be updated with prior notice.",
        ],
      },
    ],
  },
  {
    slug: "refunds",
    cardNumber: "06",
    iconName: "RefreshCw",
    title: "Refund & Cancellation Policy",
    cardDescription: "Applicable payment errors, cancellations, disputes and refunds.",
    route: "/app/legal/refunds",
    accent: "turquoise",
    version,
    effectiveDate,
    lastUpdated,
    intro: `This policy covers accidental/duplicate payments, failed transactions, cancellations, and disputes where applicable.`,
    importantNotice: `Where users do not pay ${platformName} for services, user-paid refunds are not applicable to ordinary reward tracking or reward withdrawals.`,
    relatedSlugs: ["rewards", "terms", "grievance"],
    sections: [
      {
        heading: "1. Non-Paid Usage & Reward Withdrawals",
        paragraphs: [
          `Ordinary participation and reward withdrawals on ${platformName} do not involve users paying service fees to the platform; therefore, user-paid refund rules do not apply to standard reward flows.`,
        ],
      },
      {
        heading: "2. Payment Errors, Cancellations & Disputes",
        paragraphs: [
          "If an applicable payment transaction faces an accidental/duplicate charge, failed status, or cancellation request, report it via Support with reference IDs and supporting evidence for review.",
        ],
      },
    ],
  },
  {
    slug: "security",
    cardNumber: "07",
    iconName: "Lock",
    title: "Security & Account Policy",
    cardDescription: "Password security, account protection, suspension and account deletion.",
    route: "/app/legal/security",
    accent: "emerald",
    version,
    effectiveDate,
    lastUpdated,
    intro: `This policy covers authentication safeguards, email verification, password/6-digit PIN protection, bank/KYC change controls, suspension/termination, and account deletion.`,
    importantNotice: "Never share your OTP, password, or 6-digit PIN with anyone.",
    relatedSlugs: ["privacy", "terms", "grievance"],
    sections: [
      {
        heading: "1. Email Verification, Passwords, 6-Digit PIN & Recovery",
        paragraphs: [
          "Accounts rely on email verification, strong passwords, and security controls such as a 6-digit PIN where enabled, along with account recovery options.",
        ],
      },
      {
        heading: "2. Profile, KYC & Bank Change Controls",
        paragraphs: [
          "Changes to profile, KYC, or bank/payout details may require verification or review to protect account integrity.",
        ],
      },
      {
        heading: "3. Suspension, Termination & Account Deletion",
        paragraphs: [
          "Accounts violating rules or posing security/fraud risks may be suspended or terminated. Users may request account deletion, subject to pending review/dispute checks and legal retention rules.",
        ],
      },
    ],
  },
  {
    slug: "grievance",
    cardNumber: "08",
    iconName: "Headset",
    title: "Grievance & Contact Policy",
    cardDescription: "Complaints, privacy requests, support contacts and escalation.",
    route: "/app/legal/grievance",
    accent: "turquoise",
    version,
    effectiveDate,
    lastUpdated,
    intro: `Contact channels for support, complaints, privacy requests, and grievance escalation on ${platformName}.`,
    importantNotice: "Include your registered email, relevant IDs, and clear details when submitting a request.",
    relatedSlugs: ["privacy", "terms", "refunds"],
    sections: [
      {
        heading: "1. Support & Grievance Categories",
        paragraphs: [
          "Reach out for account/login issues, campaign or lead disputes, wallet/withdrawal queries, referral reviews, security alerts, privacy requests, or account/data deletion requests.",
        ],
      },
      {
        heading: "2. Official Contact & Grievance Officer Details",
        paragraphs: [
          `Operator: ${legalEntityName} · Support: ${supportEmail} · Privacy: ${privacyEmail}`,
          `Grievance Officer: ${grievanceOfficerName} (${grievanceOfficerDesignation}) — ${grievanceOfficerContact} · Office: ${registeredOfficeAddress}`,
        ],
      },
    ],
  },
];

export function getPolicyBySlug(slug) {
  return POLICIES_DATA.find((item) => item.slug === slug) || null;
}
