import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Scale, CheckCircle2, ShieldCheck } from "lucide-react";

const TERMS_SECTIONS = [
  {
    number: "1",
    title: "INTRODUCTION",
    paragraphs: [
      "Welcome to SPL LEADX.",
      "SPL LEADX is a digital campaign discovery, lead submission, task management and reward tracking platform.",
      "The platform enables eligible registered users to explore available campaigns, understand campaign requirements, submit genuine leads, track verification progress and receive applicable rewards for successfully approved activities.",
      "These Terms & Conditions govern your access to and use of the SPL LEADX website, mobile application, services, campaigns, wallet/reward records and associated features.",
      "By registering, logging in or using SPL LEADX, you acknowledge that you have read and understood these Terms & Conditions and agree to comply with them.",
      "If you do not agree with these Terms, please do not use the platform.",
    ],
  },
  {
    number: "2",
    title: "DEFINITIONS",
    intro: "For the purposes of these Terms:",
    items: [
      "1. Platform: Refers to SPL LEADX, including its website, application and associated services.",
      "2. Company: Refers to the legal entity operating SPL LEADX.",
      "3. User / Partner: A registered individual using the platform to participate in campaigns.",
      "4. Campaign: An offer, activity, service promotion or lead-generation opportunity published on SPL LEADX.",
      "5. Lead: Information submitted by a user regarding a potential customer or interested individual.",
      "6. Campaign Provider: A bank, financial institution, business, brand, service provider or authorized campaign partner.",
      "7. Reward: An amount or benefit offered for an eligible and successfully verified campaign activity.",
      "8. Wallet: The platform's internal reward and earnings ledger displaying eligible, pending and processed rewards.",
      "9. Admin: An authorized SPL LEADX administrator responsible for platform operations.",
      "10. KYC: Know Your Customer identity verification.",
      "11. Referral: An invitation allowing a new eligible user to register through an existing user's referral code.",
    ],
  },
  {
    number: "3",
    title: "ELIGIBILITY AND ACCOUNT REGISTRATION",
    clauses: [
      {
        label: "3.1.",
        text: "You must be at least 18 years old to register and participate in campaigns.",
      },
      {
        label: "3.2.",
        text: "You must provide accurate information during registration, including:",
        bullets: [
          "Full legal name.",
          "Valid email address.",
          "Active mobile number.",
          "Other information reasonably required for account verification.",
        ],
      },
      {
        label: "3.3.",
        text: "One individual should maintain only one personal SPL LEADX account unless expressly authorized by the platform.",
      },
      {
        label: "3.4.",
        text: "Fake identities, duplicate accounts, misleading information and unauthorized registrations are prohibited.",
      },
      {
        label: "3.5.",
        text: "Users must keep their login credentials confidential.",
      },
      {
        label: "3.6.",
        text: "Users are responsible for activities performed through their accounts, subject to applicable law and unauthorized-access reporting procedures.",
      },
      {
        label: "3.7.",
        text: "SPL LEADX may request additional information to verify account ownership and prevent fraud.",
      },
    ],
  },
  {
    number: "4",
    title: "CAMPAIGN PARTICIPATION",
    clauses: [
      {
        label: "4.1.",
        text: "Users may explore available campaigns from the SPL LEADX dashboard.",
      },
      {
        label: "4.2.",
        text: "Every campaign may contain its own:",
        bullets: [
          "Eligibility requirements.",
          "Reward amount.",
          "Campaign duration.",
          "Required actions.",
          "Verification process.",
          "Rejection conditions.",
          "Submission limits.",
          "Special terms.",
        ],
      },
      {
        label: "4.3.",
        text: "Users must read the campaign details and applicable terms before participating.",
      },
      {
        label: "4.4.",
        text: "Users must follow the exact campaign instructions.",
      },
      {
        label: "4.5.",
        text: "Campaign availability may change depending on provider requirements, campaign limits or operational decisions.",
      },
      {
        label: "4.6.",
        text: "A campaign being visible does not guarantee that every user is eligible to participate.",
      },
      {
        label: "4.7.",
        text: "SPL LEADX may temporarily pause, modify or close a campaign where reasonably necessary.",
      },
      {
        label: "4.8.",
        text: "Users must not misrepresent any product, financial service or campaign to potential customers.",
      },
    ],
  },
  {
    number: "5",
    title: "LEAD SUBMISSION RULES",
    clauses: [
      {
        label: "5.1.",
        text: "Users must submit genuine, accurate and verifiable lead information.",
      },
      {
        label: "5.2.",
        text: "Required lead information may include:",
        bullets: [
          "Customer's full name.",
          "Customer's mobile number.",
          "Customer's email address.",
          "Campaign-specific information.",
        ],
      },
      {
        label: "5.3.",
        text: "Users must have appropriate permission from the individual before submitting their personal information.",
      },
      {
        label: "5.4.",
        text: "Users must not:",
        bullets: [
          "Submit fabricated customer details.",
          "Submit another person's information without authorization.",
          "Use randomly generated mobile numbers or email addresses.",
          "Submit duplicate leads to manipulate rewards.",
          "Misuse another user's account.",
          "Submit stolen or unlawfully obtained information.",
          "Misrepresent customer consent.",
          "Attempt to manipulate campaign verification.",
        ],
      },
      {
        label: "5.5.",
        text: "Users must ensure that submitted information is accurate to the best of their knowledge.",
      },
      {
        label: "5.6.",
        text: "SPL LEADX may reject leads that fail campaign requirements or verification checks.",
      },
      {
        label: "5.7.",
        text: "Submission of a lead does not automatically guarantee approval or reward eligibility.",
      },
    ],
  },
  {
    number: "6",
    title: "LEAD VERIFICATION AND STATUS",
    intro: "Submitted leads may display the following statuses:",
    items: [
      "Pending: The lead has been submitted and is awaiting review.",
      "In Progress: Verification or campaign-provider processing is ongoing.",
      "Approved: The lead has successfully passed the applicable verification requirements.",
      "Rejected: The lead has failed verification or does not satisfy campaign conditions.",
      "Cancelled: The submission or associated campaign activity has been cancelled.",
    ],
    clauses: [
      {
        label: "6.1.",
        text: "Verification may be performed by SPL LEADX administrators, campaign providers or authorized verification partners.",
      },
      {
        label: "6.2.",
        text: "Verification time may differ between campaigns and providers.",
      },
      {
        label: "6.3.",
        text: "Users must not assume that a lead is approved merely because it has been submitted.",
      },
      {
        label: "6.4.",
        text: "Rejected leads are not eligible for rewards unless the applicable campaign terms expressly provide otherwise.",
      },
      {
        label: "6.5.",
        text: "Users may contact Support to request clarification regarding a lead's status.",
      },
    ],
  },
  {
    number: "7",
    title: "REWARDS AND EARNINGS",
    clauses: [
      {
        label: "7.1.",
        text: "Each campaign may specify a reward amount or other benefit.",
      },
      {
        label: "7.2.",
        text: "Rewards are subject to successful completion of campaign requirements and verification.",
      },
      {
        label: "7.3.",
        text: "Pending rewards are not confirmed or withdrawable earnings.",
      },
      {
        label: "7.4.",
        text: "Only rewards marked as approved and eligible may become available for withdrawal.",
      },
      {
        label: "7.5.",
        text: "Campaign reward amounts may differ based on provider conditions.",
      },
      {
        label: "7.6.",
        text: "SPL LEADX does not guarantee any fixed income, minimum earnings or number of approved leads.",
      },
      {
        label: "7.7.",
        text: "Users must not participate in campaigns based on misleading income expectations.",
      },
      {
        label: "7.8.",
        text: "Rewards may be withheld or reversed where an approval is subsequently found to have resulted from fraud, duplicate activity, provider reversal or a genuine verification error. Users must be informed of the relevant reason and provided an opportunity to raise a dispute.",
      },
      {
        label: "7.9.",
        text: "No reward shall be arbitrarily withheld or removed.",
      },
    ],
  },
  {
    number: "8",
    title: "WALLET AND TRANSACTION HISTORY",
    clauses: [
      {
        label: "8.1.",
        text: "The SPL LEADX Wallet is intended to display the user's platform reward records and eligible earnings.",
      },
      {
        label: "8.2.",
        text: "Wallet information may include:",
        bullets: [
          "Available reward balance.",
          "Pending rewards.",
          "Approved earnings.",
          "Withdrawal requests.",
          "Paid withdrawals.",
          "Rejected or cancelled withdrawals.",
          "Transaction history.",
        ],
      },
      {
        label: "8.3.",
        text: "Pending rewards must not be treated as available withdrawal balance.",
      },
      {
        label: "8.4.",
        text: "Wallet entries may be corrected where a genuine technical or accounting error is identified, with an appropriate transaction record and explanation.",
      },
      {
        label: "8.5.",
        text: "Users must not attempt to manipulate wallet balances or exploit technical vulnerabilities.",
      },
      {
        label: "8.6.",
        text: "The platform reward ledger is not represented as a bank account or an independent deposit facility. Users cannot assume that it is a regulated prepaid payment instrument.",
      },
      {
        label: "8.7.",
        text: "SPL LEADX does not accept deposits or provide a facility to transfer user reward balances between users under these Terms.",
      },
      {
        label: "8.8.",
        text: "Any actual payment or stored-value functionality will be subject to applicable laws and the relevant authorized payment service arrangements.",
      },
    ],
  },
  {
    number: "9",
    title: "WITHDRAWAL POLICY",
    clauses: [
      {
        label: "9.1.",
        text: "Users may request withdrawal of their eligible available reward balance.",
      },
      {
        label: "9.2.",
        text: "Available withdrawal methods may include:",
        bullets: [
          "UPI.",
          "Direct Bank Transfer.",
          "Google Play redemption codes, if offered and supported.",
        ],
      },
      {
        label: "9.3.",
        text: "Withdrawal methods, minimum limits and processing conditions may be updated and displayed inside the platform.",
      },
      {
        label: "9.4.",
        text: "Users must provide correct payment details.",
      },
      {
        label: "9.5.",
        text: "Bank account details should belong to the verified user and match the identity requirements communicated by SPL LEADX.",
      },
      {
        label: "9.6.",
        text: "Users may be required to complete KYC before withdrawing rewards.",
      },
      {
        label: "9.7.",
        text: "Withdrawal requests may undergo identity, account ownership, fraud and transaction verification.",
      },
      {
        label: "9.8.",
        text: "A withdrawal request is not considered completed until the payment has been successfully processed.",
      },
      {
        label: "9.9.",
        text: "Processing times may depend on payment partners, banks, holidays and verification requirements.",
      },
      {
        label: "9.10.",
        text: "If a payment fails, is returned or remains unresolved, users may contact Support for investigation.",
      },
      {
        label: "9.11.",
        text: "Any applicable withdrawal fee must be disclosed before the user confirms the request.",
      },
      {
        label: "9.12.",
        text: "SPL LEADX must not impose undisclosed withdrawal charges.",
      },
      {
        label: "9.13.",
        text: "Users should not share their UPI PIN, OTP, bank password, ATM PIN or other confidential banking credentials with anyone claiming to represent SPL LEADX.",
      },
    ],
  },
  {
    number: "10",
    title: "KYC AND BANK ACCOUNT POLICY",
    clauses: [
      {
        label: "10.1.",
        text: "SPL LEADX may require identity verification before allowing certain financial or reward-related activities.",
      },
      {
        label: "10.2.",
        text: "Users must submit genuine and valid KYC information.",
      },
      {
        label: "10.3.",
        text: "Documents may include officially accepted identity and address documents, subject to applicable law.",
      },
      {
        label: "10.4.",
        text: "Bank account holders should match the verified user's legal identity.",
      },
      {
        label: "10.5.",
        text: "A user may maintain up to two bank accounts in their profile if this feature is enabled.",
      },
      {
        label: "10.6.",
        text: "Users may request changes to their bank information.",
      },
      {
        label: "10.7.",
        text: "Changes to sensitive bank details may require additional verification or administrative approval.",
      },
      {
        label: "10.8.",
        text: "SPL LEADX may reject incomplete, inconsistent, altered or unverifiable documents.",
      },
      {
        label: "10.9.",
        text: "KYC information must only be collected, used, stored and shared for disclosed lawful purposes.",
      },
    ],
  },
  {
    number: "11",
    title: "REFERRAL PROGRAM",
    clauses: [
      {
        label: "11.1.",
        text: "SPL LEADX may offer a referral program to eligible registered users.",
      },
      {
        label: "11.2.",
        text: "Users may share their unique referral code with friends.",
      },
      {
        label: "11.3.",
        text: "The invited individual must register using the correct referral code.",
      },
      {
        label: "11.4.",
        text: "Referral rewards may depend on completion of specified qualifying activities.",
      },
      {
        label: "11.5.",
        text: "Where the ₹50 referral campaign is active, the existing reward conditions are:",
        bullets: [
          "The invited friend must register successfully.",
          "The invited friend must complete at least one qualifying task.",
          "The referral must pass applicable verification.",
          "The referral reward is subject to administrative review.",
        ],
      },
      {
        label: "11.6.",
        text: "Referral rewards are not automatically guaranteed merely because someone registers.",
      },
      {
        label: "11.7.",
        text: "Self-referrals, duplicate accounts, fake registrations and artificial referral activity are prohibited.",
      },
      {
        label: "11.8.",
        text: "SPL LEADX may suspend referral benefits for proven abuse, following a reasonable review.",
      },
      {
        label: "11.9.",
        text: "Referral amounts and eligibility requirements may change for future referral campaigns. Applicable terms must be displayed before participation.",
      },
    ],
  },
  {
    number: "12",
    title: "USER RESPONSIBILITIES",
    intro: "Every user agrees to:",
    items: [
      "Provide truthful and accurate information.",
      "Follow campaign instructions.",
      "Respect customer privacy.",
      "Obtain appropriate consent before submitting personal information.",
      "Use the platform lawfully.",
      "Maintain account security.",
      "Avoid fraudulent or deceptive activities.",
      "Cooperate with reasonable verification requests.",
      "Avoid harassment, abusive communication or threats.",
      "Avoid unauthorized access to the platform.",
    ],
  },
  {
    number: "13",
    title: "PROHIBITED ACTIVITIES",
    intro: "The following activities are prohibited:",
    items: [
      "1. Fake or duplicate lead submissions.",
      "2. Identity theft or impersonation.",
      "3. Referral manipulation.",
      "4. Use of bots or automated fraudulent submissions.",
      "5. Hacking or attempting unauthorized access.",
      "6. Exploiting application vulnerabilities.",
      "7. Submitting stolen personal information.",
      "8. Manipulating reward or withdrawal records.",
      "9. Creating multiple accounts to bypass campaign restrictions.",
      "10. Misleading customers about campaign benefits.",
      "11. Using SPL LEADX for unlawful activities.",
      "12. Attempting to damage the reputation or operations of the platform through fraudulent conduct.",
    ],
  },
  {
    number: "14",
    title: "ACCOUNT SUSPENSION AND TERMINATION",
    clauses: [
      {
        label: "14.1.",
        text: "SPL LEADX may temporarily restrict or suspend accounts where there is reasonable evidence of fraud, security threats, identity misuse or serious violations.",
      },
      {
        label: "14.2.",
        text: "Where reasonably possible, users will be informed of the reason and given an opportunity to respond.",
      },
      {
        label: "14.3.",
        text: "Accounts may be permanently terminated for serious or repeated violations, subject to applicable law.",
      },
      {
        label: "14.4.",
        text: "Pending rewards may be investigated before a final decision is made.",
      },
      {
        label: "14.5.",
        text: "Legitimately earned and undisputed amounts will not be arbitrarily forfeited because an account is closed.",
      },
      {
        label: "14.6.",
        text: "Users may request account closure through the designated support process.",
      },
      {
        label: "14.7.",
        text: "Certain records may be retained where required by law, dispute resolution, fraud prevention or legitimate compliance obligations.",
      },
    ],
  },
  {
    number: "15",
    title: "THIRD-PARTY CAMPAIGNS AND SERVICES",
    clauses: [
      {
        label: "15.1.",
        text: "SPL LEADX may display campaigns provided by third-party brands, businesses, banks or financial service providers.",
      },
      {
        label: "15.2.",
        text: "Such providers may maintain their own eligibility conditions, privacy policies and service agreements.",
      },
      {
        label: "15.3.",
        text: "SPL LEADX does not guarantee that a third-party provider will approve a customer's application, account or service request.",
      },
      {
        label: "15.4.",
        text: "Final approval of a financial product or service rests with the relevant provider.",
      },
      {
        label: "15.5.",
        text: "Users must review third-party terms before completing an external application.",
      },
      {
        label: "15.6.",
        text: "SPL LEADX is not a bank, lender, credit bureau or financial institution merely because it displays financial-service campaigns.",
      },
      {
        label: "15.7.",
        text: "The platform must not be used to promise guaranteed loans, credit cards or financial approvals.",
      },
    ],
  },
  {
    number: "16",
    title: "PRIVACY AND PERSONAL DATA PROTECTION",
    clauses: [
      {
        label: "16.1.",
        text: "SPL LEADX may collect personal information necessary to operate user accounts and provide platform services.",
      },
      {
        label: "16.2.",
        text: "Information may include:",
        bullets: [
          "Name.",
          "Email address.",
          "Mobile number.",
          "Account information.",
          "KYC documents, where required.",
          "Bank or UPI details, where required for payments.",
          "Lead information.",
          "Referral information.",
          "Transaction and activity records.",
          "Technical and security information.",
        ],
      },
      {
        label: "16.3.",
        text: "Personal information will be processed only for disclosed, lawful and specified purposes.",
      },
      {
        label: "16.4.",
        text: "Depending on the purpose, information may be shared with:",
        bullets: [
          "Relevant campaign providers.",
          "Authorized verification partners.",
          "Payment processing partners.",
          "Technical service providers.",
          "Government or regulatory authorities where legally required.",
        ],
      },
      {
        label: "16.5.",
        text: "Users must receive appropriate privacy information and consent choices before their personal data is processed where consent is the applicable legal basis.",
      },
      {
        label: "16.6.",
        text: "SPL LEADX will take reasonable technical and organizational measures to protect personal information.",
      },
      {
        label: "16.7.",
        text: "Users may request access, correction, withdrawal of consent or deletion through the designated privacy contact, subject to applicable law and lawful retention requirements.",
      },
      {
        label: "16.8.",
        text: "SPL LEADX will not sell personal information as a general business practice.",
      },
      {
        label: "16.9.",
        text: "Personal information must not be used for unrelated promotional activities without an appropriate lawful basis and required consent.",
      },
      {
        label: "16.10.",
        text: "Full details are provided in the separate SPL LEADX Privacy Policy.",
      },
    ],
  },
  {
    number: "17",
    title: "CUSTOMER CONSENT AND LEAD DATA",
    clauses: [
      {
        label: "17.1.",
        text: "Users must obtain appropriate authorization from potential customers before submitting their information.",
      },
      {
        label: "17.2.",
        text: "Users must clearly explain the relevant campaign and intended contact where applicable.",
      },
      {
        label: "17.3.",
        text: "Users must not submit information merely because it is publicly available.",
      },
      {
        label: "17.4.",
        text: "Customer information must not be reused for unrelated campaigns without appropriate authorization.",
      },
      {
        label: "17.5.",
        text: "SPL LEADX and relevant providers must handle lead data according to their respective disclosed privacy responsibilities.",
      },
    ],
  },
  {
    number: "18",
    title: "NOTIFICATIONS AND COMMUNICATION",
    clauses: [
      {
        label: "18.1.",
        text: "SPL LEADX may send essential account-related notifications through email, in-app notifications or other supported channels.",
      },
      {
        label: "18.2.",
        text: "Such notifications may include:",
        bullets: [
          "Account registration.",
          "Security alerts.",
          "Lead status updates.",
          "Reward approval.",
          "Withdrawal updates.",
          "KYC verification.",
          "Referral updates.",
          "Important policy changes.",
        ],
      },
      {
        label: "18.3.",
        text: "Promotional communications will be handled according to applicable consent and communication requirements.",
      },
      {
        label: "18.4.",
        text: "Users must maintain an active and accessible email address.",
      },
    ],
  },
  {
    number: "19",
    title: "CUSTOMER SUPPORT AND GRIEVANCE REDRESSAL",
    clauses: [
      {
        label: "19.1.",
        text: "Users may contact SPL LEADX through the official Help & Support section.",
      },
      {
        label: "19.2.",
        text: "Support requests may concern:",
        bullets: [
          "Login problems.",
          "Account verification.",
          "Campaign instructions.",
          "Lead rejection.",
          "Reward discrepancies.",
          "Wallet transactions.",
          "Withdrawal delays.",
          "Bank account updates.",
          "Referral disputes.",
          "Privacy concerns.",
        ],
      },
      {
        label: "19.3.",
        text: "Users should provide relevant transaction references and supporting evidence when submitting a complaint.",
      },
      {
        label: "19.4.",
        text: "SPL LEADX will maintain an appropriate grievance-handling mechanism.",
      },
      {
        label: "19.5.",
        text: "A grievance officer's name and contact details must be displayed once officially appointed.",
      },
    ],
    grievanceOfficer: [
      "Grievance Officer: [Insert Name]",
      "Designation: Grievance Officer",
      "Email: [Insert Grievance Email]",
      "Postal Address: [Insert Registered Office Address]",
    ],
  },
  {
    number: "20",
    title: "PLATFORM AVAILABILITY AND TECHNICAL ISSUES",
    clauses: [
      {
        label: "20.1.",
        text: "SPL LEADX aims to maintain reliable platform availability.",
      },
      {
        label: "20.2.",
        text: "Temporary interruptions may occur because of maintenance, upgrades, internet failures, security incidents or third-party service disruptions.",
      },
      {
        label: "20.3.",
        text: "SPL LEADX may introduce new features or improve existing services.",
      },
      {
        label: "20.4.",
        text: "Users must not exploit technical errors for personal financial gain.",
      },
      {
        label: "20.5.",
        text: "Verified technical errors affecting reward or transaction records will be investigated and corrected appropriately.",
      },
    ],
  },
  {
    number: "21",
    title: "INTELLECTUAL PROPERTY",
    clauses: [
      {
        label: "21.1.",
        text: "SPL LEADX branding, logos, designs, interface elements, original content and software are protected by applicable intellectual property laws.",
      },
      {
        label: "21.2.",
        text: "Users may not copy, reproduce, distribute or commercially exploit platform materials without permission.",
      },
      {
        label: "21.3.",
        text: "Campaign provider trademarks and logos remain the property of their respective owners.",
      },
      {
        label: "21.4.",
        text: "Unauthorized use of the SPL LEADX name or branding is prohibited.",
      },
    ],
  },
  {
    number: "22",
    title: "LIMITATION OF LIABILITY",
    clauses: [
      {
        label: "22.1.",
        text: "SPL LEADX will exercise reasonable care in providing its services.",
      },
      {
        label: "22.2.",
        text: "The platform does not guarantee campaign approval, customer conversion, financial product approval or a particular income level.",
      },
      {
        label: "22.3.",
        text: "SPL LEADX will not be responsible for independent decisions made by third-party campaign providers, except to the extent responsibility arises under applicable law.",
      },
      {
        label: "22.4.",
        text: "Nothing in these Terms excludes liability that cannot legally be excluded, including liability arising from fraud, wilful misconduct or statutory consumer rights.",
      },
      {
        label: "22.5.",
        text: "Users retain all rights and remedies available to them under applicable Indian law.",
      },
    ],
  },
  {
    number: "23",
    title: "CHANGES TO THESE TERMS",
    clauses: [
      {
        label: "23.1.",
        text: "SPL LEADX may update these Terms to reflect legal, operational, technical or service changes.",
      },
      {
        label: "23.2.",
        text: "Material changes will be communicated through appropriate platform notifications or other reasonable methods.",
      },
      {
        label: "23.3.",
        text: "Updated Terms will mention the revised effective date.",
      },
      {
        label: "23.4.",
        text: "Users may stop using the platform if they do not agree with updated Terms, subject to outstanding obligations and applicable law.",
      },
      {
        label: "23.5.",
        text: "Continued use after an updated version becomes effective will be governed by the updated Terms, to the extent legally permitted.",
      },
    ],
  },
  {
    number: "24",
    title: "GOVERNING LAW AND JURISDICTION",
    clauses: [
      {
        label: "24.1.",
        text: "These Terms are governed by the laws of India.",
      },
      {
        label: "24.2.",
        text: "Disputes will be handled by competent courts having jurisdiction over the properly identified registered office of the platform operator.",
      },
    ],
  },
];

export default function TermsPage() {
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-[#040914] px-4 py-7 text-slate-200 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-bold text-slate-300 transition hover:border-amber-300/40 hover:text-amber-300"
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
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              <Scale size={14} />
              User Agreement, Platform Rules & Reward Policy
            </div>

            <h1 className="text-2xl font-black text-white sm:text-3xl">
              SPL LEADX <span className="text-amber-300">TERMS & CONDITIONS</span>
            </h1>

            <div className="mt-4 space-y-1 rounded-2xl border border-white/10 bg-white/[0.025] p-4 text-xs text-slate-300">
              <p>
                <strong className="text-white">Effective Date:</strong> [Insert Launch Date]
              </p>
              <p>
                <strong className="text-white">Last Updated:</strong> 5 December 2026
              </p>
              <p>
                <strong className="text-white">Platform Name:</strong> SPL LEADX
              </p>
              <p>
                <strong className="text-white">Website:</strong> https://splleadx.vercel.app
              </p>
              <p>
                <strong className="text-white">Platform Operator / Legal Entity:</strong> [Insert Registered Legal Name]
              </p>
              <p>
                <strong className="text-white">Contact Email:</strong> [Insert Official Support Email]
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {TERMS_SECTIONS.map((sec) => (
              <article
                key={sec.number}
                className="rounded-2xl border border-sky-300/15 bg-white/[0.025] p-4 sm:p-5"
              >
                <h2 className="mb-3 text-sm font-black tracking-wide text-amber-300 sm:text-base">
                  {sec.number}. {sec.title}
                </h2>

                {sec.paragraphs && (
                  <div className="space-y-2.5 text-xs leading-6 text-slate-300 sm:text-sm">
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
                  <ul className="space-y-2 text-xs leading-6 text-slate-300 sm:text-sm">
                    {sec.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                )}

                {sec.clauses && (
                  <div className="space-y-3 text-xs leading-6 text-slate-300 sm:text-sm">
                    {sec.clauses.map((clause, idx) => (
                      <div key={idx}>
                        <p>
                          <strong className="text-white">{clause.label}</strong>{" "}
                          {clause.text}
                        </p>
                        {clause.bullets && (
                          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-300">
                            {clause.bullets.map((b, bIdx) => (
                              <li key={bIdx}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {sec.grievanceOfficer && (
                  <div className="mt-4 rounded-xl border border-amber-300/25 bg-amber-400/[0.06] p-3.5 text-xs leading-6 text-amber-100">
                    {sec.grievanceOfficer.map((line, idx) => (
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
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-5 py-3.5 text-sm font-black text-slate-950 transition hover:brightness-105"
            >
              <CheckCircle2 size={17} />
              I Understand — Back to Register
            </Link>
            <Link
              to="/privacy"
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-sky-300/30 bg-sky-400/10 px-5 py-3.5 text-sm font-bold text-sky-200 transition hover:bg-sky-400/20"
            >
              <ShieldCheck size={17} />
              View Privacy Policy
            </Link>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
