import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ShieldCheck, CheckCircle2, FileText } from "lucide-react";

const PRIVACY_SECTIONS = [
  {
    number: "1",
    title: "INTRODUCTION",
    paragraphs: [
      "Welcome to SPL LEADX.",
      "At SPL LEADX, we respect your privacy and understand the importance of protecting your personal information.",
      "This Privacy Policy explains how SPL LEADX collects, uses, processes, stores, protects and shares personal information when you access or use our website, application, campaigns, lead submission services, wallet, referral system and other platform features.",
      "Our objective is to provide a transparent and secure platform experience while handling personal information responsibly.",
      "By using SPL LEADX, you acknowledge that you have read this Privacy Policy.",
      "Where consent is required by applicable law, we will obtain appropriate consent before processing your personal information.",
    ],
  },
  {
    number: "2",
    title: "INFORMATION WE COLLECT",
    intro:
      "We may collect the following categories of information depending on the services and features you use.",
    subsections: [
      {
        label: "2.1 Personal Information",
        intro: "During registration and account usage, we may collect:",
        items: [
          "Full name.",
          "Email address.",
          "Mobile number.",
          "User account ID.",
          "Referral code.",
          "Profile information.",
          "Account registration date.",
        ],
      },
      {
        label: "2.2 KYC Information",
        intro: "If identity verification is required, we may collect:",
        items: [
          "Government-approved identity documents.",
          "KYC verification information.",
          "Name and identity matching details.",
          "Verification status.",
          "Relevant supporting documents.",
          "For the optional manual PAN workflow: a PAN card image and camera selfie, user-confirmed name and masked PAN. OCR runs on your device; extracted full PAN and date of birth are not separately stored.",
        ],
        footer:
          "We collect KYC information only where necessary for an identified and lawful purpose.",
      },
      {
        label: "2.3 Banking and Payment Information",
        intro: "For eligible reward withdrawals, we may collect:",
        items: [
          "Bank account holder name.",
          "Bank account number.",
          "IFSC code.",
          "Bank name and branch details.",
          "UPI ID.",
          "Withdrawal transaction references.",
          "Payment status and related records.",
        ],
        footer:
          "SPL LEADX does not require your ATM PIN, UPI PIN, internet banking password or banking OTP. Never share these confidential credentials with anyone.",
      },
      {
        label: "2.4 Campaign and Lead Information",
        intro: "When participating in campaigns, we may process:",
        items: [
          "Campaign ID.",
          "Campaign participation records.",
          "Customer name.",
          "Customer mobile number.",
          "Customer email address.",
          "Lead submission details.",
          "Lead verification status.",
          "Campaign activity history.",
          "Rejection or approval reasons.",
        ],
        footer:
          "Users must obtain appropriate authorization from individuals before submitting their personal information.",
      },
      {
        label: "2.5 Technical Information",
        intro: "For platform operation, security and troubleshooting, we may collect:",
        items: [
          "IP address.",
          "Device type.",
          "Browser information.",
          "Operating system.",
          "Login activity.",
          "Session information.",
          "Technical error logs.",
          "Application usage information.",
          "Security-related records.",
        ],
        footer:
          "We collect only information reasonably required for the relevant purposes.",
      },
    ],
  },
  {
    number: "3",
    title: "HOW WE USE YOUR INFORMATION",
    intro:
      "We use personal information for specific and legitimate platform purposes, including:",
    items: [
      "Creating and managing user accounts.",
      "Providing registration and login services.",
      "Sending account verification emails.",
      "Managing user profiles.",
      "Displaying available campaigns.",
      "Processing campaign participation.",
      "Receiving and managing lead submissions.",
      "Verifying submitted leads.",
      "Calculating eligible rewards.",
      "Maintaining wallet and transaction records.",
      "Processing eligible withdrawal requests.",
      "Completing identity and bank account verification.",
      "Managing referral rewards.",
      "Providing customer support.",
      "Sending important account notifications.",
      "Preventing fraud and unauthorized activities.",
      "Maintaining platform security.",
      "Resolving disputes and complaints.",
      "Meeting applicable legal and regulatory obligations.",
      "Improving platform performance and user experience.",
    ],
    footer:
      "We will not use personal information for unrelated purposes without an appropriate lawful basis.",
  },
  {
    number: "4",
    title: "HOW WE HANDLE CUSTOMER LEAD INFORMATION",
    paragraphs: [
      "SPL LEADX may allow users to submit information about potential customers for specific campaigns.",
      "This information may include customer names, mobile numbers and email addresses.",
    ],
    intro: "To protect customer privacy:",
    items: [
      "Users must obtain appropriate permission before submitting customer details.",
      "Users must explain the relevant campaign and intended purpose.",
      "Customer information must be accurate and genuine.",
      "Users must not submit stolen, fabricated or unauthorized personal information.",
      "Lead information may be shared with the relevant campaign provider for verification and campaign fulfilment.",
      "Lead information must not be used for unrelated activities without an appropriate lawful basis.",
      "SPL LEADX may reject submissions that violate campaign rules or privacy requirements.",
    ],
  },
  {
    number: "5",
    title: "INFORMATION SHARING",
    paragraphs: [
      "We do not sell personal information as a general business practice.",
      "However, we may share relevant information with the following categories of recipients where necessary and lawful.",
    ],
    subsections: [
      {
        label: "5.1 Campaign Providers",
        intro: "Relevant customer lead details may be shared with the campaign provider for:",
        items: [
          "Lead verification.",
          "Customer application processing.",
          "Campaign fulfilment.",
          "Service-related communication.",
          "Reward verification.",
        ],
      },
      {
        label: "5.2 Payment Service Providers",
        intro:
          "Relevant payment details may be shared with authorized payment partners to process eligible withdrawals.",
      },
      {
        label: "5.3 KYC and Verification Partners",
        intro:
          "Required information may be shared with authorized verification service providers for identity and account verification.",
      },
      {
        label: "5.4 Technology and Hosting Providers",
        intro: "SPL LEADX may use third-party technical services for:",
        items: [
          "Database hosting.",
          "Authentication.",
          "Application hosting.",
          "Email delivery.",
          "Security monitoring.",
          "Platform maintenance.",
        ],
        footer:
          "These services may process information on behalf of SPL LEADX according to applicable agreements and privacy requirements.",
      },
      {
        label: "5.5 Legal and Government Authorities",
        intro:
          "We may disclose information where required by applicable law, valid legal process or a competent government authority.",
        footer:
          "We do not authorize third parties to use personal information for purposes unrelated to the disclosed service or their lawful responsibilities.",
      },
    ],
  },
  {
    number: "6",
    title: "SUPABASE AND DATABASE SECURITY",
    paragraphs: [
      "SPL LEADX may use Supabase infrastructure for authentication, database management and related application services.",
      "Depending on the implementation, information may be stored in secured database tables and authentication systems.",
    ],
    intro: "We aim to implement:",
    items: [
      "Secure authentication.",
      "Appropriate database access controls.",
      "Row Level Security (RLS).",
      "Restricted administrative permissions.",
      "Secure API access.",
      "Protection of sensitive credentials.",
      "Appropriate backup and recovery procedures.",
      "Security monitoring.",
    ],
    outroParagraphs: [
      "Access to personal information should be restricted to authorized individuals and systems that require it for legitimate operational purposes.",
      "We do not expose private database credentials or secret API keys in public application code.",
      "Actual security depends on correct configuration and ongoing maintenance of the application and its service providers.",
    ],
  },
  {
    number: "7",
    title: "DATA STORAGE AND RETENTION",
    paragraphs: [
      "We retain personal information only for as long as reasonably necessary for the purposes for which it was collected, or as required by applicable law.",
      "Different information may have different retention periods.",
    ],
    intro: "For example:",
    items: [
      "Account information may be retained while the account remains active.",
      "Transaction records may be retained for applicable financial and legal recordkeeping requirements.",
      "KYC information may be retained according to verification and legal requirements.",
      "Manual PAN document and selfie images are encrypted and available only to the authorized Super Admin with MFA during pending review. Pending requests expire after 7 days; images are scheduled for deletion after 30 days following a decision. You can withdraw a pending request or erase retained reviewed images. The approved name, masked PAN and review/audit record remain; backup retention may differ.",
      "Lead information may be retained for campaign verification and dispute resolution.",
      "Security logs may be retained for security and compliance purposes.",
    ],
    outroParagraphs: [
      "When information is no longer required, we will take appropriate steps to delete or securely dispose of it, subject to applicable legal retention requirements.",
      "Closing an account does not necessarily result in the immediate deletion of every record.",
    ],
  },
  {
    number: "8",
    title: "DATA SECURITY",
    intro:
      "We take reasonable technical and organizational measures to protect personal information against:",
    items: [
      "Unauthorized access.",
      "Data theft.",
      "Accidental disclosure.",
      "Unauthorized modification.",
      "Loss or destruction.",
      "Misuse of information.",
      "Security vulnerabilities.",
    ],
    outroParagraphs: [
      "Our security measures may include encryption where appropriate, authentication controls, access restrictions, monitoring and regular security reviews.",
      "However, no internet-based system can guarantee absolute security.",
      "Users should also protect their login credentials and avoid accessing their accounts through untrusted devices or networks.",
    ],
  },
  {
    number: "9",
    title: "DATA BREACH AND SECURITY INCIDENTS",
    paragraphs: [
      "If a personal data breach occurs, SPL LEADX will investigate and take appropriate steps to contain and address the incident.",
      "Where required by applicable law, we will notify affected individuals and relevant authorities through the prescribed process.",
    ],
    intro: "Notifications may explain:",
    items: [
      "The nature of the incident.",
      "The categories of information affected.",
      "Potential consequences.",
      "Steps taken to address the incident.",
      "Recommended protective actions.",
      "Contact information for assistance.",
    ],
    footer:
      "We will take reasonable measures to prevent similar incidents in the future.",
  },
  {
    number: "10",
    title: "COOKIES AND SIMILAR TECHNOLOGIES",
    intro: "SPL LEADX may use cookies or similar technologies to support:",
    items: [
      "Login sessions.",
      "Authentication.",
      "Website functionality.",
      "Security.",
      "User preferences.",
      "Performance monitoring.",
    ],
    outroParagraphs: [
      "Essential cookies may be required for the platform to function properly.",
      "Non-essential analytics or advertising technologies, if introduced, will be handled according to applicable consent and legal requirements.",
      "Users may manage cookie settings through their browser where supported.",
    ],
  },
  {
    number: "11",
    title: "USER RIGHTS AND PRIVACY CHOICES",
    intro:
      "Subject to applicable law, users may have the following rights regarding their personal information:",
    subsections: [
      {
        label: "11.1 Right to Access",
        intro:
          "You may request information about personal data processed by SPL LEADX.",
      },
      {
        label: "11.2 Right to Correction",
        intro:
          "You may request correction of inaccurate or incomplete personal information.",
      },
      {
        label: "11.3 Right to Update",
        intro:
          "You may request updates to eligible account and profile information.",
      },
      {
        label: "11.4 Right to Erasure",
        intro:
          "You may request deletion of personal information where legally permissible and no applicable retention requirement prevents deletion.",
      },
      {
        label: "11.5 Right to Withdraw Consent",
        intro:
          "Where processing is based on consent, you may withdraw your consent.",
        footer:
          "Withdrawal of consent will not affect the lawfulness of processing performed before withdrawal. Certain platform features may no longer be available if the information required to provide them cannot lawfully be processed.",
      },
      {
        label: "11.6 Right to Grievance Redressal",
        intro:
          "You may contact SPL LEADX regarding privacy concerns, misuse of personal information or requests related to your data.",
      },
      {
        label: "11.7 Nomination",
        intro:
          "Where provided under applicable law, you may nominate another individual to exercise your rights in the event of your death or incapacity.",
        footer:
          "Requests may require reasonable account verification to prevent unauthorized access.",
      },
    ],
  },
  {
    number: "12",
    title: "HOW TO EXERCISE YOUR PRIVACY RIGHTS",
    intro: "To make a privacy-related request:",
    items: [
      "Open SPL LEADX Help & Support.",
      "Select Privacy & Data Protection.",
      "Describe your request.",
      "Provide your registered email or user ID for verification.",
      "Submit the request.",
    ],
    outroParagraphs: [
      "Alternatively, contact:",
      "Privacy Support Email: [Insert Official Privacy Email]",
      "We will review and respond to requests within the time limits required by applicable law.",
      "Consent withdrawal should be made through an accessible process that is not unnecessarily more difficult than the process used to provide consent.",
    ],
  },
  {
    number: "13",
    title: "ACCOUNT DELETION",
    paragraphs: [
      "Users may request closure and deletion of their SPL LEADX accounts.",
    ],
    intro: "The account deletion process may include:",
    items: [
      "Verification of account ownership.",
      "Review of pending withdrawals.",
      "Review of unresolved disputes.",
      "Account closure.",
      "Deletion or anonymization of eligible personal information.",
    ],
    outroParagraphs: [
      "Some information may be retained where legally required or necessary for legitimate recordkeeping, security, fraud prevention or dispute resolution.",
      "Where information must be retained, it will not be used for unrelated purposes.",
    ],
  },
  {
    number: "14",
    title: "CHILDREN'S PRIVACY",
    paragraphs: [
      "SPL LEADX is intended for individuals aged 18 years or older.",
      "We do not knowingly permit individuals below 18 years of age to register as independent users or participate in campaigns.",
      "If we become aware that personal information belonging to a person below the permitted age has been collected contrary to applicable requirements, we will take appropriate action.",
    ],
  },
  {
    number: "15",
    title: "THIRD-PARTY WEBSITES AND SERVICES",
    paragraphs: [
      "SPL LEADX may contain links to external websites, campaign provider pages and third-party services.",
    ],
    intro: "When you visit an external website:",
    items: [
      "Its own privacy policy may apply.",
      "Its data collection practices may differ from ours.",
      "SPL LEADX does not control every external website.",
      "You should review the external provider's privacy terms before submitting information.",
      "SPL LEADX is not responsible for independent privacy practices of third parties beyond its legal responsibilities.",
    ],
  },
  {
    number: "16",
    title: "INTERNATIONAL DATA PROCESSING",
    paragraphs: [
      "Some technology or hosting providers may process information in locations outside India.",
      "Where personal data is transferred outside India, SPL LEADX will follow applicable Indian legal requirements and restrictions relating to such transfers.",
      "We will take appropriate steps to ensure that relevant service providers handle information responsibly.",
    ],
  },
  {
    number: "17",
    title: "MARKETING AND PROMOTIONAL COMMUNICATION",
    intro: "SPL LEADX may send essential service communications such as:",
    items: [
      "Registration confirmation.",
      "Account security notifications.",
      "Lead status updates.",
      "Reward updates.",
      "Withdrawal notifications.",
      "Important policy changes.",
    ],
    outroParagraphs: [
      "Promotional emails, offers or marketing messages will be handled according to applicable consent and communication requirements.",
      "Users may opt out of promotional communications through available methods.",
      "Essential service and security notifications may continue where necessary.",
    ],
  },
  {
    number: "18",
    title: "CHANGES TO THIS PRIVACY POLICY",
    intro: "We may update this Privacy Policy to reflect:",
    items: [
      "Changes in platform features.",
      "New campaigns or services.",
      "Legal or regulatory requirements.",
      "Changes in technology providers.",
      "Security improvements.",
      "Changes in our data handling practices.",
    ],
    outroParagraphs: [
      "Material changes will be communicated through appropriate notifications or other reasonable methods.",
      "The updated policy will display its revised date.",
      "Where required by law, we will obtain fresh consent before introducing new purposes for personal data processing.",
    ],
  },
  {
    number: "19",
    title: "GRIEVANCE OFFICER AND PRIVACY CONTACT",
    intro:
      "For questions, concerns or complaints about personal information, contact:",
    contactBlock: [
      "Platform: SPL LEADX",
      "Privacy Contact: [Insert Name / Designation]",
      "Grievance Officer: [Insert Official Name]",
      "Email: [Insert Official Email]",
      "Registered Office: [Insert Complete Address]",
      "Website: https://splleadx.vercel.app",
    ],
    footer:
      "Please include your registered email address and a description of your concern when contacting us.",
  },
  {
    number: "20",
    title: "GOVERNING LAW",
    paragraphs: [
      "This Privacy Policy is governed by the applicable laws of India, including applicable provisions of the Information Technology Act, 2000, the Digital Personal Data Protection Act, 2023 and associated rules as and when applicable.",
      "Nothing in this policy limits any privacy rights or legal remedies available to individuals under applicable law.",
    ],
  },
  {
    number: "21",
    title: "YOUR TRUST MATTERS",
    paragraphs: [
      "At SPL LEADX, we believe that privacy, transparency and trust are essential.",
    ],
    intro: "We aim to:",
    items: [
      "Collect only necessary information.",
      "Explain why information is collected.",
      "Protect user and customer information.",
      "Restrict unauthorized access.",
      "Handle privacy requests responsibly.",
      "Maintain transparent data practices.",
    ],
    closingLines: [
      "Thank you for trusting SPL LEADX.",
      "SPL LEADX",
      "Explore. Connect. Complete. Grow.",
      "Your Privacy. Our Responsibility.",
    ],
  },
];

export default function PrivacyPage() {
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-[#040914] px-4 py-7 text-slate-200 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-bold text-slate-300 transition hover:border-emerald-300/40 hover:text-emerald-300"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-400/10 px-3.5 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-400/20"
          >
            <CheckCircle2 size={15} />
            Back to Register
          </Link>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-3xl border border-sky-400/25 bg-gradient-to-b from-[#081936]/95 to-[#040c1c]/95 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.6)] sm:p-8"
        >
          <div className="mb-6 border-b border-white/10 pb-6">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-400/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
              <ShieldCheck size={14} />
              Your Privacy. Your Trust. Our Responsibility.
            </div>

            <h1 className="text-2xl font-black text-white sm:text-3xl">
              SPL LEADX <span className="text-emerald-300">PRIVACY POLICY</span>
            </h1>

            <div className="mt-4 space-y-1 rounded-2xl border border-white/10 bg-white/[0.025] p-4 text-xs text-slate-300">
              <p>
                <strong className="text-white">Effective Date:</strong> [Insert Launch Date]
              </p>
              <p>
                <strong className="text-white">Last Updated:</strong> 5 December 2026
              </p>
              <p>
                <strong className="text-white">Platform:</strong> SPL LEADX
              </p>
              <p>
                <strong className="text-white">Website:</strong> https://splleadx.vercel.app
              </p>
              <p>
                <strong className="text-white">Legal Operator:</strong> [Insert Registered Legal Entity Name]
              </p>
              <p>
                <strong className="text-white">Official Email:</strong> [Insert Official Support Email]
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {PRIVACY_SECTIONS.map((sec) => (
              <article
                key={sec.number}
                className="rounded-2xl border border-sky-300/15 bg-white/[0.025] p-4 sm:p-5"
              >
                <h2 className="mb-3 text-sm font-black tracking-wide text-emerald-300 sm:text-base">
                  {sec.number}. {sec.title}
                </h2>

                {sec.paragraphs && (
                  <div className="mb-2.5 space-y-2.5 text-xs leading-6 text-slate-300 sm:text-sm">
                    {sec.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                )}

                {sec.intro && (
                  <p className="mb-2.5 text-xs leading-6 text-slate-300 sm:text-sm">
                    {sec.intro}
                  </p>
                )}

                {sec.items && (
                  <ul className="list-disc space-y-1.5 pl-5 text-xs leading-6 text-slate-300 sm:text-sm">
                    {sec.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                )}

                {sec.subsections && (
                  <div className="space-y-4 text-xs leading-6 text-slate-300 sm:text-sm">
                    {sec.subsections.map((sub, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-white/5 bg-white/[0.02] p-3.5"
                      >
                        <h3 className="mb-1.5 font-extrabold text-amber-300">
                          {sub.label}
                        </h3>
                        {sub.intro && <p className="mb-1.5">{sub.intro}</p>}
                        {sub.items && (
                          <ul className="list-disc space-y-1 pl-5 text-slate-300">
                            {sub.items.map((item, iIdx) => (
                              <li key={iIdx}>{item}</li>
                            ))}
                          </ul>
                        )}
                        {sub.footer && (
                          <p className="mt-2 text-slate-300">{sub.footer}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {sec.outroParagraphs && (
                  <div className="mt-3 space-y-2 text-xs leading-6 text-slate-300 sm:text-sm">
                    {sec.outroParagraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                )}

                {sec.contactBlock && (
                  <div className="mt-3 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] p-3.5 text-xs leading-6 text-emerald-100">
                    {sec.contactBlock.map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                )}

                {sec.footer && (
                  <p className="mt-3 text-xs leading-6 text-slate-300 sm:text-sm">
                    {sec.footer}
                  </p>
                )}

                {sec.closingLines && (
                  <div className="mt-4 space-y-1 rounded-xl border border-amber-300/20 bg-amber-400/[0.05] p-3.5 text-center text-xs font-semibold text-amber-200">
                    {sec.closingLines.map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/register"
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 px-5 py-3.5 text-sm font-black text-slate-950 transition hover:brightness-105"
            >
              <CheckCircle2 size={17} />
              I Understand — Back to Register
            </Link>
            <Link
              to="/terms"
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-5 py-3.5 text-sm font-bold text-amber-200 transition hover:bg-amber-400/20"
            >
              <FileText size={17} />
              View Terms & Conditions
            </Link>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
