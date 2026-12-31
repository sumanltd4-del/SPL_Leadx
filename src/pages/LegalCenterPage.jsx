import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
  Search,
  ChevronRight,
  Sparkles,
  X,
} from "lucide-react";
import {usePublishedPolicies} from "../hooks/usePublishedPolicies";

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

export default function LegalCenterPage() {
  const navigate = useNavigate();
  const legalBase = useLocation().pathname.startsWith("/app/") ? "/app/legal" : "/legal";
  const [query, setQuery] = useState("");
  const {data:policies,loading,error,refresh}=usePublishedPolicies();

  const filteredPolicies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return policies;
    return policies.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.cardDescription.toLowerCase().includes(q) ||
        p.cardNumber.includes(q) ||
        p.sections.some(
          (s) =>
            s.heading.toLowerCase().includes(q) ||
            s.paragraphs.some((para) => para.toLowerCase().includes(q))
        )
    );
  }, [query,policies]);

  if(loading||error)return <main className="min-h-screen bg-[#040914] p-6 text-slate-100"><p role="status">{loading?"Loading published policies…":"Published policies could not be loaded."}</p>{error&&<button className="mt-3 text-cyan-300 underline" onClick={refresh}>Retry</button>}</main>;
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#040914] px-4 py-6 text-slate-100 sm:px-6 sm:py-9">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-sky-500/15 blur-[120px]" />
        <div className="absolute bottom-10 -left-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-[110px]" />
        <div className="absolute top-1/2 -right-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-[110px]" />
      </div>

      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => legalBase === "/legal" ? navigate("/") : navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/25 bg-[#08152b]/90 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 hover:text-emerald-300"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
            Published policy versions
          </span>
        </div>

        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-6 rounded-3xl border border-sky-400/30 bg-gradient-to-br from-[#091c3a]/95 via-[#061226]/95 to-[#040a17]/95 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.65),0_0_30px_rgba(14,165,233,0.12)] backdrop-blur-xl sm:p-7"
        >
          <div className="flex items-start gap-4">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/40 bg-[#07162e] shadow-[0_0_24px_rgba(16,185,129,0.2)]">
              <img
                src="/icons/spl-leadx-icon-192.png"
                alt="SPL LEADX"
                className="h-10 w-10 rounded-xl object-contain"
              />
              <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-cyan-300/50 bg-[#051124] text-emerald-300">
                <ShieldCheck size={13} />
              </span>
            </div>

            <div>
              <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-cyan-300">
                <Sparkles size={12} />
                Legal &amp; Compliance Center
              </div>

              <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
                Legal &amp; <span className="text-emerald-300">Policies</span>
              </h1>

              <p className="mt-1.5 max-w-2xl text-xs leading-6 text-slate-300 sm:text-sm">
                Your rights, our responsibilities. Everything you need to know about SPL LEADX.
              </p>
            </div>
          </div>

          <div className="relative mt-5">
            <Search
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search policies, withdrawals, ₹50 referral, KYC, privacy, grievance..."
              className="w-full rounded-2xl border border-sky-400/25 bg-[#040d1d]/95 py-3 pl-11 pr-10 text-xs text-white placeholder:text-slate-500 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/15 sm:text-sm"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </motion.header>

        {filteredPolicies.length === 0 ? (
          <div className="rounded-3xl border border-sky-400/20 bg-[#07152c]/80 p-8 text-center">
            <p className="text-sm font-bold text-white">
              No matching policy found for &ldquo;{query}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-4 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-400/25"
            >
              Reset Search
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {filteredPolicies.map((policy, idx) => {
              const Icon = ICON_MAP[policy.iconName] || FileText;
              const isEmerald = policy.accent === "emerald";

              return (
                <motion.div
                  key={policy.slug}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                >
                  <Link
                    to={legalBase + "/" + policy.slug}
                    className={`group flex h-full flex-col justify-between rounded-2xl border p-5 backdrop-blur-xl transition-all duration-300 ${
                      isEmerald
                        ? "border-emerald-400/25 bg-gradient-to-br from-[#081b36]/90 to-[#040d1d]/95 hover:-translate-y-0.5 hover:border-emerald-400/60 hover:shadow-[0_12px_35px_rgba(16,185,129,0.14)]"
                        : "border-cyan-400/25 bg-gradient-to-br from-[#081b36]/90 to-[#040d1d]/95 hover:-translate-y-0.5 hover:border-cyan-300/60 hover:shadow-[0_12px_35px_rgba(34,211,238,0.14)]"
                    }`}
                  >
                    <div>
                      <div className="mb-3.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                              isEmerald
                                ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
                                : "border-cyan-400/35 bg-cyan-400/10 text-cyan-300"
                            }`}
                          >
                            <Icon size={20} />
                          </div>
                          <div>
                            <span className="font-mono text-[11px] font-bold tracking-wider text-slate-400">
                              CARD {policy.cardNumber}
                            </span>
                            <h2 className="text-base font-extrabold text-white transition group-hover:text-emerald-300 sm:text-lg">
                              {policy.title}
                            </h2>
                          </div>
                        </div>

                        <ChevronRight
                          size={18}
                          className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-300"
                        />
                      </div>

                      <p className="text-xs leading-6 text-slate-300 sm:text-sm">
                        {policy.cardDescription}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-slate-400">
                      <span>{policy.sections.length} Key Sections</span>
                      <span
                        className={`font-bold ${
                          isEmerald ? "text-emerald-300" : "text-cyan-300"
                        }`}
                      >
                        Read Policy →
                      </span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
