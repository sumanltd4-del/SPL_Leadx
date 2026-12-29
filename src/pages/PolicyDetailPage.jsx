import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  Wallet,
  ClipboardList,
  Users,
  RefreshCw,
  Lock,
  Headset,
  Copy,
  Check,
  Share2,
  Printer,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { POLICIES_DATA, getPolicyBySlug } from "../data/policiesData";
import { LEGAL_CONFIG } from "../config/legalConfig";

const ICON_MAP = {
  FileText,
  ShieldCheck,
  Wallet,
  ClipboardList,
  Users,
  RefreshCw,
  Lock,
  Headset,
};

export default function PolicyDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const legalBase = useLocation().pathname.startsWith("/app/") ? "/app/legal" : "/legal";
  const policy = getPolicyBySlug(slug);

  const [openSections, setOpenSections] = useState({});
  const [copied, setCopied] = useState(false);
  const [shareStatus, setShareStatus] = useState("");

  useEffect(() => {
    if (!policy) return;
    const initial = {};
    policy.sections.forEach((_, index) => {
      initial[index] = true;
    });
    setOpenSections(initial);
    setCopied(false);
    setShareStatus("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [policy]);

  if (!policy) {
    return (
      <main className="min-h-screen bg-[#040914] px-4 py-10 text-slate-100">
        <div className="mx-auto max-w-xl rounded-3xl border border-sky-400/25 bg-[#081730] p-6 text-center">
          <h1 className="text-xl font-black text-white">Policy Not Found</h1>
          <p className="mt-2 text-xs text-slate-400 sm:text-sm">
            The requested policy document could not be found.
          </p>
          <Link
            to={legalBase}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950"
          >
            <ArrowLeft size={15} />
            Back to Legal &amp; Policies
          </Link>
        </div>
      </main>
    );
  }

  const Icon = ICON_MAP[policy.iconName] || FileText;
  const allOpen = policy.sections.every((_, i) => Boolean(openSections[i]));

  function toggleSection(index) {
    setOpenSections((prev) => ({ ...prev, [index]: !prev[index] }));
  }

  function setAllSections(expanded) {
    const next = {};
    policy.sections.forEach((_, i) => {
      next[i] = expanded;
    });
    setOpenSections(next);
  }

  async function handleCopyLink() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleShareLink() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${policy.title} — ${LEGAL_CONFIG.platformName}`,
          text: policy.cardDescription,
          url,
        });
        setShareStatus("Shared");
      } catch {
        // User cancelled share
      }
    } else {
      await handleCopyLink();
      setShareStatus("Link copied");
    }
    setTimeout(() => setShareStatus(""), 2000);
  }

  function handlePrint() {
    if (typeof window !== "undefined") {
      window.print();
    }
  }

  const relatedPolicies = (policy.relatedSlugs || [])
    .map((relSlug) => POLICIES_DATA.find((p) => p.slug === relSlug))
    .filter(Boolean);

  return (
    <main className="min-h-screen bg-[#040914] px-4 py-5 text-slate-100 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-4xl">
        {/* Sticky Top Bar */}
        <div className="sticky top-2 z-20 mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-400/25 bg-[#061124]/90 px-3.5 py-2.5 backdrop-blur-xl print:hidden">
          <button
            type="button"
            onClick={() => navigate(legalBase)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300"
          >
            <ArrowLeft size={15} />
            All Policies
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAllSections(!allOpen)}
              className="rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-400/20"
            >
              {allOpen ? "Collapse All" : "Expand All"}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-bold text-slate-200 transition hover:border-emerald-400/40"
            >
              {copied ? (
                <Check size={13} className="text-emerald-300" />
              ) : (
                <Copy size={13} />
              )}
              {copied ? "Copied" : "Copy Link"}
            </button>

            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-bold text-slate-200 transition hover:border-cyan-400/40"
            >
              <Share2 size={13} />
              {shareStatus || "Share"}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-bold text-slate-200 transition hover:border-emerald-400/40"
            >
              <Printer size={13} />
              Print
            </button>
          </div>
        </div>

        {/* Main Policy Document Card */}
        <motion.article
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-3xl border border-sky-400/30 bg-gradient-to-b from-[#091c3a]/95 via-[#061226]/95 to-[#040a17]/95 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.65)] sm:p-8"
        >
          <header className="border-b border-white/10 pb-6">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-400/10 text-emerald-300">
                <Icon size={22} />
              </div>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-cyan-300">
                  {LEGAL_CONFIG.platformName} · Policy {policy.cardNumber}
                </p>
                <h1 className="text-2xl font-black text-white sm:text-3xl">
                  {policy.title}
                </h1>
              </div>
            </div>

            <p className="mt-3 text-xs leading-6 text-slate-300 sm:text-sm">
              {policy.intro}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-white/10 bg-white/[0.025] p-3.5 text-xs text-slate-300 sm:grid-cols-3">
              <div>
                <span className="text-slate-400">Effective Date: </span>
                <strong className="text-white">{policy.effectiveDate}</strong>
              </div>
              <div>
                <span className="text-slate-400">Last Updated: </span>
                <strong className="text-emerald-300">{policy.lastUpdated}</strong>
              </div>
              <div>
                <span className="text-slate-400">Version: </span>
                <strong className="text-cyan-300">{policy.version}</strong>
              </div>
            </div>
          </header>

          {policy.importantNotice && (
            <div className="my-6 flex items-start gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.07] p-4 text-xs leading-6 text-emerald-100 sm:text-sm">
              <AlertCircle size={19} className="mt-0.5 shrink-0 text-emerald-300" />
              <div>
                <p className="font-extrabold text-emerald-300">Important Notice</p>
                <p className="mt-0.5">{policy.importantNotice}</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {policy.sections.map((section, idx) => {
              const isOpen = Boolean(openSections[idx]);

              return (
                <section
                  key={section.heading}
                  className="overflow-hidden rounded-2xl border border-sky-400/20 bg-white/[0.025]"
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.03] sm:px-5"
                  >
                    <h2 className="text-sm font-extrabold text-white sm:text-base">
                      {section.heading}
                    </h2>
                    {isOpen ? (
                      <ChevronUp size={18} className="shrink-0 text-emerald-300" />
                    ) : (
                      <ChevronDown size={18} className="shrink-0 text-cyan-300" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-3 border-t border-white/10 px-4 py-4 text-xs leading-7 text-slate-300 sm:px-5 sm:text-sm">
                      {section.paragraphs.map((para, pIdx) => (
                        <p key={pIdx}>{para}</p>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <div className="mt-7 rounded-2xl border border-cyan-400/25 bg-[#051022]/90 p-4 text-xs leading-6 text-slate-300 sm:p-5 sm:text-sm">
            <h3 className="font-extrabold text-cyan-300">
              Contact &amp; Official Information
            </h3>
            <p className="mt-1">
              Operator:{" "}
              <strong className="text-white">{LEGAL_CONFIG.legalEntityName}</strong> ·
              Support:{" "}
              <strong className="text-emerald-300">
                {LEGAL_CONFIG.supportEmail}
              </strong>{" "}
              · Privacy:{" "}
              <strong className="text-cyan-300">
                {LEGAL_CONFIG.privacyEmail}
              </strong>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Grievance Officer: {LEGAL_CONFIG.grievanceOfficerName} (
              {LEGAL_CONFIG.grievanceOfficerDesignation}) —{" "}
              {LEGAL_CONFIG.grievanceOfficerContact} · Office:{" "}
              {LEGAL_CONFIG.registeredOfficeAddress}
            </p>
          </div>

          {relatedPolicies.length > 0 && (
            <div className="mt-7 border-t border-white/10 pt-6 print:hidden">
              <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                <BookOpen size={14} className="text-emerald-300" />
                Related Policies
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {relatedPolicies.map((rel) => (
                  <Link
                    key={rel.slug}
                    to={legalBase + "/" + rel.slug}
                    className="rounded-xl border border-sky-400/20 bg-white/[0.025] p-3 text-xs transition hover:border-emerald-400/50 hover:bg-emerald-400/5"
                  >
                    <p className="font-extrabold text-white">{rel.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                      {rel.cardDescription}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row print:hidden">
            <Link
              to={legalBase}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-3.5 text-sm font-black text-slate-950 transition hover:brightness-105"
            >
              Back to Legal Center
            </Link>
            <Link
              to={legalBase + "/grievance"}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-400/10 px-5 py-3.5 text-sm font-bold text-cyan-200 transition hover:bg-cyan-400/20"
            >
              Contact &amp; Grievance
            </Link>
          </div>
        </motion.article>
      </div>
    </main>
  );
}
