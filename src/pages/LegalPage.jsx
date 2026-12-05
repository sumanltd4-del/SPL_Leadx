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
} from "lucide-react";

const legalSections = [
  {
    id: "terms",
    title: "Terms & Conditions",
    icon: FileText,
    content: [
      {
        heading: "1. Account Registration",
        text: "Users must provide accurate and genuine information while creating an SPL LEADX account. Each user is responsible for keeping their login credentials secure.",
      },
      {
        heading: "2. Genuine Leads",
        text: "Only genuine, eligible and authorized leads should be submitted. Fake, duplicate, misleading or unauthorized submissions may be rejected.",
      },
      {
        heading: "3. Campaign Rules",
        text: "Every campaign has its own eligibility criteria, actions, verification requirements and reward conditions. Users should read the campaign details before participating.",
      },
      {
        heading: "4. Account Restrictions",
        text: "Accounts involved in fraudulent activity, misuse or policy violations may be restricted after appropriate review.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy Policy",
    icon: ShieldCheck,
    content: [
      {
        heading: "Information We Collect",
        text: "SPL LEADX may collect account details, contact information, submitted lead information and verification details needed to provide the platform services.",
      },
      {
        heading: "How Information Is Used",
        text: "Information may be used for account management, lead verification, reward processing, support and platform security.",
      },
      {
        heading: "Data Protection",
        text: "Access to personal information should be limited to authorized purposes. Sensitive documents must be handled through secure systems.",
      },
      {
        heading: "User Responsibility",
        text: "Users should provide only information they are authorized to share and must not submit another person's documents or details without permission.",
      },
    ],
  },
  {
    id: "withdrawal",
    title: "Withdrawal Policy",
    icon: Wallet,
    content: [
      {
        heading: "1. Eligible Earnings",
        text: "Only verified and approved rewards can become eligible for withdrawal. Pending or rejected leads do not count as approved earnings.",
      },
      {
        heading: "2. Verification",
        text: "Withdrawal requests may require account, KYC and bank or UPI verification.",
      },
      {
        heading: "3. Processing",
        text: "Withdrawal requests are subject to review and processing. Any applicable minimum amount, fees or processing timelines must be displayed clearly before a request is submitted.",
      },
      {
        heading: "4. Incorrect Details",
        text: "Users are responsible for providing correct payout details. Incorrect details may delay or prevent a successful payment.",
      },
    ],
  },
  {
    id: "referral",
    title: "Referral Policy",
    icon: Users,
    content: [
      {
        heading: "1. Referral Registration",
        text: "A new user must enter a valid referral code during registration for the referral to be tracked.",
      },
      {
        heading: "2. Eligible Activity",
        text: "Referral rewards may become eligible only after the referred user completes the required qualifying task.",
      },
      {
        heading: "3. Review and Approval",
        text: "Referral rewards are subject to verification and admin approval before being credited.",
      },
      {
        heading: "4. Misuse",
        text: "Self-referrals, fake accounts and other referral abuse are not permitted.",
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
          Important information about using the SPL LEADX platform.
        </p>
      </motion.div>

      {/* Info Banner */}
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
              Your Rights & Responsibilities
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-300/85">
              Please read the applicable policies before using platform services.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Accordion Sections */}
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
                className="flex w-full items-center gap-3 p-4 text-left sm:p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
                  <Icon size={19} />
                </div>

                <span className="flex-1 text-sm font-extrabold text-white sm:text-base">
                  {section.title}
                </span>

                <ChevronDown
                  size={19}
                  className={`shrink-0 text-slate-400 transition-transform duration-200 ${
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
                    <div className="space-y-4 border-t border-sky-300/15 bg-black/20 px-4 py-4 sm:px-5 sm:py-5">
                      {section.content.map((item) => (
                        <div key={item.heading}>
                          <h3 className="text-xs font-extrabold text-amber-300 sm:text-sm">
                            {item.heading}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-300/90 sm:text-sm">
                            {item.text}
                          </p>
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

      {/* Draft Notice */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-2xl p-4"
      >
        <p className="text-[11px] leading-5 text-slate-400 sm:text-xs">
          These are initial policy drafts for the SPL LEADX application, not
          final legal documents. Before public launch, replace them with
          complete, legally reviewed policies that accurately describe the
          actual business, data practices, fees, rewards and withdrawal rules.
        </p>
      </motion.div>
    </motion.div>
  );
}
