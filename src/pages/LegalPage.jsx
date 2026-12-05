import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  ShieldCheck,
  Wallet,
  Users,
  ChevronDown,
  Scale,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

const legalSections = [
  {
    id: "terms",
    title: "Terms & Conditions",
    icon: FileText,
    summary: "Account rules, genuine lead standards, campaign eligibility, and fair use.",
    content: [
      {
        heading: "1. Account Registration & Accuracy",
        text: "To use SPL LEADX, you must register with accurate, up-to-date personal information and maintain a single authentic account. You are solely responsible for keeping your login credentials safe and for all actions taken under your account.",
      },
      {
        heading: "2. Genuine & Authorized Leads",
        text: "Every lead or task submitted on the platform must be genuine, voluntary, and lawful. Fake entries, bot activity, duplicate submissions, misleading claims, or unauthorized data entry will result in rejection and possible account suspension.",
      },
      {
        heading: "3. Campaign Rules & Verification",
        text: "Each task or campaign carries its own terms—such as target audience, completion steps, tracking rules, and verification windows. Rewards only apply when all stated campaign requirements are genuinely fulfilled and verified.",
      },
      {
        heading: "4. Fair Use & Account Restrictions",
        text: "Attempting to manipulate tracking, bypass verification checks, create multiple accounts to farm rewards, or abuse platform features violates our terms and may lead to temporary hold or permanent account termination after review.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy Policy",
    icon: ShieldCheck,
    summary: "What data we collect, how it is used, security practices, and user consent.",
    content: [
      {
        heading: "1. Information We Collect",
        text: "We collect basic account details (such as name, email address, and mobile number), task/lead records you submit, and verification or payout details when you use those features.",
      },
      {
        heading: "2. How Your Information Is Used",
        text: "Your information is used to authenticate your account, track and verify campaign/task progress, process approved rewards and withdrawals, provide customer support, and prevent fraud or misuse.",
      },
      {
        heading: "3. Data Protection & Access",
        text: "We apply technical and procedural safeguards to protect account records and restrict access to authorized workflows. Never share sensitive personal documents or credentials on unverified channels.",
      },
      {
        heading: "4. Consent & Third-Party Data",
        text: "By using SPL LEADX, you confirm that any details you submit are accurate and properly authorized. You must not upload or submit another person's private information or documents without valid permission.",
      },
    ],
  },
  {
    id: "withdrawal",
    title: "Withdrawal Policy",
    icon: Wallet,
    summary: "Eligible balance rules, verification checks, payout processing, and accuracy.",
    content: [
      {
        heading: "1. Eligible vs. Pending Balance",
        text: "Only verified and approved rewards count toward withdrawable balance. Pending items, under-review submissions, or rejected entries are not eligible for withdrawal unless approved.",
      },
      {
        heading: "2. Identity, Profile & Bank Verification",
        text: "Before or during withdrawal, your account may require profile completion, KYC verification, and valid bank/payout details. Bank account holder details must match your registered profile name to prevent payout issues.",
      },
      {
        heading: "3. Processing Timelines & Limits",
        text: "Withdrawal requests undergo security and compliance checks before disbursement. Any minimum withdrawal limit, applicable deduction/fee, or expected processing window will be shown clearly before submission.",
      },
      {
        heading: "4. Incorrect Payout Details",
        text: "Please double-check account numbers, IFSC codes, and payout details before submitting a request. Incorrect or mismatched details may cause delays, reversals, or failed transfers.",
      },
    ],
  },
  {
    id: "referral",
    title: "Referral Policy",
    icon: Users,
    summary: "Referral code linking, qualifying activity, approval rules, and anti-abuse terms.",
    content: [
      {
        heading: "1. Referral Code During Sign-Up",
        text: "A referred user must apply a valid referral code during registration so the referral relationship is properly recorded in the system.",
      },
      {
        heading: "2. Qualifying Completion",
        text: "Simply signing up may not automatically unlock referral bonuses. A referral reward generally becomes eligible only after the invited user completes the required qualifying task or milestone.",
      },
      {
        heading: "3. Verification & Admin Approval",
        text: "Referral rewards are subject to authenticity checks and approval before being credited to your wallet. Reversed or invalid activity on a referred account can void the associated referral reward.",
      },
      {
        heading: "4. Prohibited Referral Practices",
        text: "Self-referrals, fake/dummy accounts, incentivized spam sign-ups, or misleading promises about earnings are strictly prohibited and may forfeit referral rewards.",
      },
    ],
  },
];

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function LegalPage() {
  const [expanded, setExpanded] = React.useState("terms");

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-3xl space-y-5 pb-20 text-white"
    >
      {/* Header */}
      <motion.div variants={itemFadeUp}>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5">
          <Sparkles size={11} className="text-amber-300" />
          <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-amber-200">
            TRANSPARENCY & TRUST
          </span>
        </div>

        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
          Legal & <span className="text-green-400">Policies</span>
        </h1>
        <p className="mt-1 text-xs text-slate-400 sm:text-sm">
          Detailed rules covering your account, privacy, payouts, and referrals on SPL LEADX.
        </p>
      </motion.div>

      {/* Overview Banner */}
      <motion.div
        variants={itemFadeUp}
        className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-5"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl" />
        <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
            <Scale size={24} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-white sm:text-base">
              Clear Platform Guidelines
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-300/85">
              Tap any policy below to read every rule clearly before submitting leads, referrals, or withdrawal requests.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Detailed Accordion Sections */}
      <motion.div variants={itemFadeUp} className="space-y-3">
        {legalSections.map((section) => {
          const Icon = section.icon;
          const isOpen = expanded === section.id;

          return (
            <section
              key={section.id}
              className="spl-panel overflow-hidden rounded-2xl transition"
            >
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? "" : section.id)}
                className="flex w-full items-start gap-3 p-4 text-left sm:items-center sm:p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
                  <Icon size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold text-white sm:text-base">
                    {section.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    {section.summary}
                  </span>
                </div>

                <ChevronDown
                  size={19}
                  className={`mt-1 shrink-0 text-slate-400 transition-transform duration-200 sm:mt-0 ${
                    isOpen ? "rotate-180 text-emerald-300" : ""
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-4 border-t border-sky-300/15 bg-black/25 px-4 py-4 sm:px-5 sm:py-5">
                      {section.content.map((item) => (
                        <div
                          key={item.heading}
                          className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5"
                        >
                          <div className="flex items-start gap-2">
                            <CheckCircle2
                              size={15}
                              className="mt-0.5 shrink-0 text-emerald-400"
                            />
                            <div>
                              <h3 className="text-xs font-extrabold text-amber-300 sm:text-sm">
                                {item.heading}
                              </h3>
                              <p className="mt-1.5 text-xs leading-relaxed text-slate-300/90 sm:text-sm">
                                {item.text}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </motion.div>

      {/* Policy Notice */}
      <motion.div variants={itemFadeUp} className="spl-panel rounded-2xl p-4">
        <p className="text-[11px] leading-5 text-slate-400 sm:text-xs">
          Policies may be updated periodically as SPL LEADX features and compliance requirements evolve. Continued use of the app after updates means you accept the revised terms.
        </p>
      </motion.div>
    </motion.div>
  );
}
