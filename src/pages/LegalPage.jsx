
import React from "react";
import {
  FileText,
  ShieldCheck,
  Wallet,
  Users,
  ChevronDown,
  Scale,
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

export default function LegalPage() {
  const [expanded, setExpanded] = React.useState("terms");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm font-semibold tracking-wider text-amber-400">
          TRANSPARENCY & TRUST
        </p>
        <h1 className="mt-2 text-3xl font-black text-white">
          Legal & Policies
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Important information about using the SPL LEADX platform.
        </p>
      </div>

      <div className="flex items-center gap-4 rounded-3xl border border-amber-400/20 bg-amber-400/[0.06] p-5">
        <div className="rounded-2xl bg-amber-400/10 p-3 text-amber-300">
          <Scale size={27} />
        </div>
        <div>
          <h2 className="font-bold text-white">Your Rights & Responsibilities</h2>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Please read the applicable policies before using platform services.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {legalSections.map((section) => {
          const Icon = section.icon;
          const isOpen = expanded === section.id;

          return (
            <section
              key={section.id}
              className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]"
            >
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? "" : section.id)}
                className="flex w-full items-center gap-3 p-5 text-left"
              >
                <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
                  <Icon size={21} />
                </div>

                <span className="flex-1 font-bold text-white">
                  {section.title}
                </span>

                <ChevronDown
                  size={20}
                  className={`text-slate-400 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className="space-y-5 border-t border-white/10 px-5 py-5">
                  {section.content.map((item) => (
                    <div key={item.heading}>
                      <h3 className="text-sm font-semibold text-amber-300">
                        {item.heading}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-xs leading-6 text-slate-400">
          These are initial policy drafts for the SPL LEADX application, not
          final legal documents. Before public launch, replace them with
          complete, legally reviewed policies that accurately describe the
          actual business, data practices, fees, rewards and withdrawal rules.
        </p>
      </div>
    </div>
  );
}
