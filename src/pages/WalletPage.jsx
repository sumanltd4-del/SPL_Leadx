
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Wallet,
  ArrowDownToLine,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CalendarDays,
  History,
  ShieldCheck,
  CreditCard,
  IndianRupee,
  ChevronRight,
  Info,
  Sparkles,
  LockKeyhole,
  Coins,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import TransactionDialog from "../components/TransactionDialog";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function walletRow(item) {
  return {
    id:item.id, type:item.transaction_type,
    title:item.description || item.category?.replace(/_/g," ") || "Wallet transaction",
    subtitle:(item.category?.replace(/_/g," ") || "Transaction")+" • "+formatDate(item.created_at),
    amount:Number(item.amount || 0), status:item.status, category:item.category, createdAt:item.created_at
  };
}

function formatAmount(amount) {
  return Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function StatCard({ title, amount, icon: Icon, theme = "green" }) {
  const badgeStyles = {
    green: "border-green-300/25 bg-green-400/15 text-green-300",
    gold: "border-amber-300/25 bg-amber-400/15 text-amber-300",
    cyan: "border-sky-300/25 bg-sky-400/15 text-sky-300",
  }[theme];

  return (
    <div className="spl-panel relative overflow-hidden rounded-2xl p-3 sm:p-4">
      <div className="flex items-center justify-between gap-1.5">
        <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-xs">
          {title}
        </p>

        <div className={`shrink-0 rounded-lg border p-1.5 sm:p-2 ${badgeStyles}`}>
          <Icon size={15} />
        </div>
      </div>

      <p className="mt-3 truncate text-lg font-black tracking-tight text-white sm:text-2xl">
        {amount===null ? "—" : "₹"+formatAmount(amount)}
      </p>
    </div>
  );
}

/* =========================================
   RIGHT-SIDE 3D COIN-BOX VAULT ANIMATION
========================================= */

function AnimatedCoinVault3D() {
  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
      <style>{`
        @keyframes splWalletVaultFloat {
          0%, 100% {
            transform: translateY(0px) rotate(-1deg);
          }
          50% {
            transform: translateY(-5px) rotate(1.5deg);
          }
        }

        @keyframes splWalletCoinDropA {
          0% {
            opacity: 0;
            transform: translate(-12px, -24px) scale(0.6) rotate(-14deg);
          }
          25% {
            opacity: 1;
          }
          75% {
            opacity: 1;
            transform: translate(-4px, 2px) scale(0.96) rotate(10deg);
          }
          100% {
            opacity: 0;
            transform: translate(-4px, 10px) scale(0.7) rotate(18deg);
          }
        }

        @keyframes splWalletCoinDropB {
          0% {
            opacity: 0;
            transform: translate(12px, -28px) scale(0.6) rotate(16deg);
          }
          25% {
            opacity: 1;
          }
          75% {
            opacity: 1;
            transform: translate(5px, 1px) scale(0.96) rotate(-12deg);
          }
          100% {
            opacity: 0;
            transform: translate(5px, 10px) scale(0.7) rotate(-20deg);
          }
        }

        .spl-wallet-vault-float {
          animation: splWalletVaultFloat 4s ease-in-out infinite;
        }

        .spl-wallet-coin-a {
          animation: splWalletCoinDropA 2.7s ease-in-out infinite;
        }

        .spl-wallet-coin-b {
          animation: splWalletCoinDropB 3.1s ease-in-out 0.9s infinite;
        }
      `}</style>

      <div className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-emerald-400/25 via-amber-300/20 to-sky-400/25 blur-lg" />

      <div className="spl-wallet-coin-a pointer-events-none absolute z-20 flex h-5 w-5 items-center justify-center rounded-full border border-amber-100/80 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 text-[9px] font-black text-amber-950 shadow-md">
        ₹
      </div>

      <div className="spl-wallet-coin-b pointer-events-none absolute z-20 flex h-5 w-5 items-center justify-center rounded-full border border-yellow-100/80 bg-gradient-to-br from-amber-200 via-yellow-400 to-orange-500 text-[9px] font-black text-amber-950 shadow-md">
        <Coins size={10} />
      </div>

      <div className="spl-wallet-vault-float relative z-10 mt-3 w-20 sm:w-24">
        <div className="mx-auto h-2.5 w-[90%] rounded-t-lg border border-b-0 border-amber-300/45 bg-gradient-to-r from-amber-500/40 via-yellow-300/35 to-emerald-400/35" />

        <div className="relative overflow-hidden rounded-xl border border-sky-200/35 bg-gradient-to-br from-[#163861] via-[#0b1e38] to-[#072622] p-2 shadow-[0_10px_22px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.22)]">
          <div className="flex items-center justify-between">
            <span className="h-1.5 w-6 rounded-full bg-amber-300/40" />
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-amber-300 to-amber-500 text-[10px] font-black text-amber-950">
              ₹
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between rounded-lg bg-black/40 px-2 py-1">
            <span className="text-[8px] font-extrabold uppercase tracking-wider text-emerald-300">
              VAULT
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#4ade80]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================
   WALLET PAGE (/app/wallet)
========================================= */

export default function WalletPage() {
  const { user } = useAuth();
  return <MemberWallet key={user?.id} user={user} />;
}

function MemberWallet({user}) {
  const navigate = useNavigate();
  const [selectedId,setSelectedId] = useState(null);
  const [hasMore,setHasMore] = useState(false);
  const [pageError,setPageError] = useState(false);
  const [paging,setPaging] = useState(false);
  const [search,setSearch] = useState("");
  const [from,setFrom] = useState("");
  const [until,setUntil] = useState("");
  const [month,setMonth] = useState(()=>new Date(Date.now()+19800000).toISOString().slice(0,7));
  const [exporting,setExporting] = useState(false);
  const [exportMessage,setExportMessage] = useState("");
  const [revision,setRevision] = useState(0);
  const [historyBusy,setHistoryBusy] = useState(true);
  const [historyError,setHistoryError] = useState(false);
  const cursor=useRef(0);
  const invalidRange=Boolean(from && until && from>until);
  const [activeFilter, setActiveFilter] = useState("All");

  const [walletBalance, setWalletBalance] = useState(0);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [pendingCredits,setPendingCredits]=useState(null);
  const [eligibleRewards,setEligibleRewards]=useState(0);
  const pendingRewards=pendingCredits===null || historyError ? null : pendingCredits+eligibleRewards;
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchWalletData = useCallback(
    async (isRefresh = false) => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setRevision(r=>r+1);
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const [
          walletResult,
          referralResult,
        ] = await Promise.all([
          supabase
            .from("wallet_accounts")
            .select("balance, total_earned, total_withdrawn")
            .eq("user_id", user.id)
            .maybeSingle(),


          supabase
            .from("referral_relationships")
            .select("id")
            .eq("referrer_user_id", user.id)
            .eq("status", "eligible"),
        ]);

        if (walletResult.error) throw walletResult.error;

        if (referralResult.error) throw referralResult.error;

        const wallet = walletResult.data;

        setWalletBalance(Number(wallet?.balance || 0));
        setTotalEarnings(Number(wallet?.total_earned || 0));
        setTotalWithdrawn(Number(wallet?.total_withdrawn || 0));

        setEligibleRewards((referralResult.data || []).length*50);
      } catch (err) {
        console.error("Wallet loading error:", err);
        setError(
          err.message || "Unable to load wallet information."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user?.id]
  );

  useEffect(() => {
    fetchWalletData();
  }, [fetchWalletData]);

  const historyQuery=useCallback(last=>supabase.rpc("spl_wallet_history",{
    p_search:search.trim(),p_from:from||null,p_to:until||null,
    p_type:activeFilter==="All"?null:activeFilter==="Received"?"credit":"debit",
    p_before:last?.createdAt||null,p_before_id:last?.id||null
  }),[search,from,until,activeFilter]);

  useEffect(()=>{
    const controller=new AbortController();
    const current=++cursor.current;
    setTransactions([]); setHasMore(false); setPageError(false); setPaging(false);
    setHistoryBusy(true); setHistoryError(false);
    if(!user?.id || invalidRange){setHistoryBusy(false);return;}
    const timer=setTimeout(async()=>{
      try {
        const {data,error}=await historyQuery().abortSignal(controller.signal);
        if(controller.signal.aborted || current!==cursor.current) return;
        if(error || !Array.isArray(data?.items)) throw Error();
        setPendingCredits(Number(data.pending));
        setHasMore(data.items.length>50);
        setTransactions(data.items.slice(0,50).map(walletRow));
      } catch {if(!controller.signal.aborted) setHistoryError(true);}
      finally {if(!controller.signal.aborted) setHistoryBusy(false);}
    },search ? 300:0);
    return ()=>{clearTimeout(timer); controller.abort(); cursor.current++;};
  },[historyQuery,user?.id,revision,invalidRange,search]);

  async function loadOlder(){
    if(paging || historyBusy || !transactions.length) return;
    const current=cursor.current;
    setPaging(true); setPageError(false);
    try {
      const {data,error}=await historyQuery(transactions.at(-1));
      if(current!==cursor.current) return;
      if(error || !Array.isArray(data?.items)) throw Error();
      setTransactions(prev=>prev.concat(data.items.slice(0,50).map(walletRow)));
      setHasMore(data.items.length>50);
    } catch {if(current===cursor.current) setPageError(true);}
    finally {if(current===cursor.current) setPaging(false);}
  }

  async function saveStatement(){
    if(exporting || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return;
    const currentMember=user?.id;
    setExporting(true); setExportMessage("");
    try {
      const {data,error}=await supabase.rpc("spl_wallet_history",{p_month:month+"-01"});
      if(error || !Array.isArray(data?.items)) throw Error();
      if(!data.items.length){setExportMessage("No wallet entries for this month.");return;}
      const {statementPDF,savePDF}=await import("../lib/walletPDF.mjs");
      const bytes=await statementPDF(data.items,month,data.as_of);
      const {data:session}=await supabase.auth.getSession();
      if(!currentMember || session.session?.user?.id!==currentMember) return;
      savePDF(new File([bytes],"SPL-Leadx-statement-"+month+".pdf",{type:"application/pdf"}));
      setExportMessage("Statement prepared · "+data.items.length+" entries");
    } catch {setExportMessage("Statement unavailable. Please try again.");}
    finally {setExporting(false);}
  }

  const field="min-w-0 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 py-3 text-sm text-white [color-scheme:dark] focus:border-emerald-300";
  const openWithdrawal = () => {
    navigate("/app/withdrawal");
  };

  const openWithdrawalHistory = () => {
    navigate("/app/withdrawal#withdrawal-history");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="mx-auto w-full max-w-6xl space-y-5 pb-20 text-white"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-green-400/20 bg-green-400/10 px-2.5 py-0.5">
            <Sparkles size={12} className="text-green-300" />
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-green-300">
              SPL LEADX FINANCE
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            My <span className="text-green-400">Wallet</span>
          </h1>

          <p className="mt-0.5 text-xs text-slate-400">
            Manage your earnings and withdrawals
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-green-400/25 bg-green-400/10 px-3 py-1.5 text-[11px] font-bold text-green-300">
          <ShieldCheck size={14} />
          Secure Wallet
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>

          <button
            type="button"
            onClick={() => fetchWalletData(true)}
            className="font-bold text-rose-200 underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Wallet Card */}
      <div className="group relative overflow-hidden rounded-3xl border border-sky-300/25 bg-gradient-to-br from-[#0e2a4a] via-[#08172b] to-[#06211e] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-400/15 blur-2xl transition duration-500 group-hover:bg-emerald-400/25" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-200 sm:text-sm">
            <Wallet size={17} className="text-green-300" />
            Available Balance
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchWalletData(true)}
              disabled={refreshing || paging || loading}
              aria-label="Refresh wallet"
              className="rounded-lg border border-white/10 p-1.5 text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>

            <div className="rounded-lg border border-amber-300/25 bg-amber-400/10 p-1.5 text-amber-300">
              <LockKeyhole size={15} />
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <IndianRupee size={24} className="text-green-300" />

              <span className="text-3xl font-black tracking-tight text-white sm:text-5xl">
                {loading ? "—" : formatAmount(walletBalance)}
              </span>
            </div>

            <p className="mt-1 text-[11px] text-slate-300/70">
              Your verified and withdrawable wallet balance
            </p>
          </div>

          <AnimatedCoinVault3D />
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openWithdrawal}
            className="spl-cta-emerald flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs transition hover:scale-[1.02] active:scale-95 sm:text-sm"
          >
            <ArrowDownToLine size={16} />
            Withdraw
          </button>

          <button
            type="button"
            onClick={openWithdrawalHistory}
            className="spl-cta-ghost flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs transition hover:bg-white/10 active:scale-95 sm:text-sm"
          >
            <History size={16} />
            Withdrawal History
          </button>
        </div>

        <div className="relative z-10 mt-3.5 flex items-center gap-1.5 text-[11px] text-emerald-200/80">
          <ShieldCheck size={13} className="shrink-0 text-emerald-300" />
          Minimum withdrawal ₹50 • Secure manual payout
        </div>
      </div>

      {/* Wallet Statistics */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <StatCard
          title="Earnings"
          amount={totalEarnings}
          icon={ArrowDownLeft}
          theme="green"
        />

        <StatCard
          title="Pending"
          amount={pendingRewards}
          icon={Clock}
          theme="gold"
        />

        <StatCard
          title="Withdrawn"
          amount={totalWithdrawn}
          icon={ArrowUpRight}
          theme="cyan"
        />
      </div>

      <section className="spl-panel rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-bold">Monthly statement</h2>
            <p className="text-xs text-slate-400">All entries for the selected month in IST, regardless of filters.</p>
          </div>
          <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto">
            <input type="month" aria-label="Statement month" value={month} disabled={exporting}
              onChange={e=>{setMonth(e.target.value);setExportMessage("");}} className={field+" flex-1 basis-36"} />
            <button type="button" onClick={saveStatement} disabled={!month||exporting}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-300 px-4 py-3 text-xs font-extrabold text-slate-950 disabled:opacity-50">
              <ArrowDownToLine size={15}/>{exporting?"Preparing…":"Get PDF"}</button>
          </div>
        </div>
        {exportMessage && <p role="status" className="mt-2 text-xs text-sky-200">{exportMessage}</p>}
      </section>
      {/* Transaction History */}
      <section className="spl-panel overflow-hidden rounded-3xl p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-white sm:text-lg">
              Transaction History
            </h2>

            <p className="mt-0.5 text-xs text-slate-400">
              Tap an entry for details and timing
            </p>
          </div>

          <div className="rounded-xl border border-sky-300/20 bg-sky-400/10 p-2 text-sky-300">
            <CalendarDays size={17} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 items-end gap-2 sm:grid-cols-4">
          <label className="col-span-2 text-xs text-slate-300">Search transactions
            <input type="search" className={field+" mt-1"} maxLength={100} value={search}
              placeholder="Description, amount or ID" onChange={e=>setSearch(e.target.value)} /></label>
          <label className="min-w-0 text-xs text-slate-300">From (IST)
            <input type="date" value={from} className={field+" mt-1"} onChange={e=>setFrom(e.target.value)} /></label>
          <label className="min-w-0 text-xs text-slate-300">Through (IST)
            <input type="date" value={until} className={field+" mt-1"} onChange={e=>setUntil(e.target.value)} /></label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 pb-1">
          {["All", "Received", "Withdrawals"].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                activeFilter === filter
                  ? "border-green-300/40 bg-green-400/15 text-green-300"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              {filter}
            </button>
          ))}
          {(search||from||until||activeFilter!=="All") && <button type="button" className="ml-auto px-2 text-xs text-sky-300" onClick={()=>{setSearch("");setFrom("");setUntil("");setActiveFilter("All");}}>Reset</button>}
        </div>

        <div className="mt-3 space-y-2.5">
          {invalidRange ? <p role="alert">Choose an end date on or after the start date.</p> : historyError ?
            <button type="button" onClick={()=>setRevision(r=>r+1)} className="py-3 text-rose-200">History unavailable · Retry</button> : historyBusy ? (
            <div className="flex items-center justify-center rounded-2xl border border-dashed border-sky-300/20 bg-black/25 px-4 py-8 text-center">
              <RefreshCw size={18} className="animate-spin text-green-300" />
              <span className="ml-2 text-xs text-slate-400">
                Loading transactions...
              </span>
            </div>
          ) : transactions.length > 0 ? (
            transactions.map((item) => (
              <button type="button" aria-haspopup="dialog" onClick={()=>setSelectedId(item.id)}
                key={item.id}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-sky-300/15 bg-black/30 p-3 text-left transition hover:border-emerald-300/40 hover:bg-white/5 focus-visible:outline focus-visible:outline-emerald-300 sm:p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.type === "credit"
                        ? "bg-green-400/15 text-green-300"
                        : "bg-red-500/15 text-red-400"
                    }`}
                  >
                    {item.type === "credit" ? (
                      <ArrowDownLeft size={18} />
                    ) : (
                      <ArrowUpRight size={18} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold capitalize text-white sm:text-sm">
                      {item.title}
                    </p>

                    <p className="truncate text-[11px] text-slate-400">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="ml-auto shrink-0 text-right">
                  <p
                    className={`text-sm font-black ${
                      item.type === "credit"
                        ? "text-green-300"
                        : "text-red-400"
                    }`}
                  >
                    {item.type === "credit" ? "+" : "-"}₹
                    {formatAmount(item.amount)}
                  </p>

                  <p className="text-[10px] capitalize text-slate-400">
                    {item.category==="withdrawal" && item.status==="completed" ? "Debited" : item.status}
                  </p>
                </div>
                <ChevronRight size={15} aria-hidden="true" className="shrink-0 text-slate-400"/>
              </button>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-sky-300/20 bg-black/25 px-4 py-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-green-300/20 bg-green-400/10">
                <History size={22} className="text-green-300/80" />
              </div>

              <h3 className="mt-3 text-sm font-bold text-white">
                No transactions found
              </h3>

              <p className="mx-auto mt-1 max-w-xs text-xs text-slate-400">
                Try changing the filters or checking another date range.
              </p>
            </div>
          )}
        </div>
        {pageError && <p role="alert" className="mt-4 text-xs text-rose-300">Could not load older transactions. Please retry.</p>}
        {hasMore && <button type="button" disabled={paging || refreshing || loading} onClick={loadOlder} className="mt-4 w-full rounded-xl border border-white/10 p-3 text-xs font-bold text-sky-200 disabled:opacity-50">
          {paging ? "Loading…" : "Load older transactions"}
        </button>}
      </section>
      {selectedId && <TransactionDialog key={selectedId} id={selectedId} onClose={()=>setSelectedId(null)} onRelated={setSelectedId} />}

      {/* Withdrawal Information */}
      <section className="spl-panel rounded-3xl p-4 sm:p-6">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-amber-300/25 bg-amber-400/10 p-2.5 text-amber-300">
            <CreditCard size={18} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-white sm:text-base">
              Withdrawal Information
            </h3>

            <p className="text-[11px] text-slate-400">
              Secure and verified payouts
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
          {[
            { name: "UPI Transfer", detail: "UPI ID" },
            { name: "Bank Transfer", detail: "Direct Bank" },
            { name: "Google Play", detail: "Redeem Code" },
          ].map((method) => (
            <div
              key={method.name}
              className="rounded-xl border border-sky-300/15 bg-black/25 p-3"
            >
              <p className="truncate text-xs font-bold text-white">
                {method.name}
              </p>

              <p className="mt-0.5 truncate text-[10px] text-slate-400">
                {method.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-400/10 p-2.5 text-xs font-semibold text-emerald-200">
          <ShieldCheck size={14} className="shrink-0 text-emerald-300" />
          Manual admin verification and payout
          <ChevronRight size={14} className="ml-auto" />
        </div>

        <p className="mt-3.5 flex items-start gap-2 text-xs leading-5 text-slate-400">
          <Info size={14} className="mt-0.5 shrink-0 text-sky-300" />
          Minimum withdrawal is ₹50. Your wallet is debited when a request is submitted. Failed or rejected requests are refunded according to the withdrawal system rules.
        </p>
      </section>
    </motion.div>
  );
}
