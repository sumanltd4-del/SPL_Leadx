import React, { useRef, useState } from "react";
import { ArrowDownToLine, Smartphone, ShieldCheck, LoaderCircle, AlertCircle } from "lucide-react";
import { supabase } from "../lib/supabase";
import { ANDROID_RELEASE, verifyAndroidRelease } from "../lib/androidRelease.mjs";

export default function AndroidAppDownload() {
  const [state, setState] = useState("idle");
  const busy = useRef(false);
  if (typeof window !== "undefined" && window.Capacitor?.isNativePlatform?.()) return null;

  async function download() {
    if (busy.current) return;
    busy.current = true;
    setState("loading");
    try {
      const { data, error } = await supabase.storage.from(ANDROID_RELEASE.bucket).download(ANDROID_RELEASE.filename);
      if (error || !(await verifyAndroidRelease(data))) throw new Error("Could not verify the release");
      const url = URL.createObjectURL(data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = ANDROID_RELEASE.filename;
      document.body.appendChild(anchor);
      try { anchor.click(); } finally {
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
      setState("started");
    } catch {
      setState("error");
    } finally {
      busy.current = false;
    }
  }

  return (
    <section aria-labelledby="android-download-title" className="relative isolate overflow-hidden rounded-2xl border border-amber-300/35 bg-gradient-to-br from-[#17332d] via-[#0b1b2b] to-[#10131d] p-4 shadow-lg sm:p-5">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />
      <div className="relative flex items-center gap-3.5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-300/50 bg-[#080f1a] shadow-lg">
          <img src="/icons/spl-leadx-icon-512.png" alt="" className="h-full w-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-300"><Smartphone size={13} aria-hidden="true" /> Android app</p>
          <h2 id="android-download-title" className="mt-1 text-lg font-extrabold text-white sm:text-xl">SPL LEADX</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-300">Your partner dashboard, in your pocket.</p>
        </div>
      </div>
      <div className="relative mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-amber-300/15 py-3 text-xs text-slate-200">
        <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 font-bold text-amber-200">v{ANDROID_RELEASE.version} preview</span>
        <span>{(ANDROID_RELEASE.bytes / 1000000).toFixed(2)} MB</span><span aria-hidden="true" className="text-amber-400">•</span><span>Android 7.0+</span>
      </div>
      <button type="button" onClick={download} disabled={state === "loading"} aria-busy={state === "loading"} className="relative mt-4 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#e9b849] via-[#f7dc82] to-[#d9a335] px-4 py-3 text-sm font-extrabold text-[#18120a] shadow-md transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-wait disabled:opacity-75">
        {state === "loading" ? <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /> : <ArrowDownToLine size={20} aria-hidden="true" />}
        {state === "loading" ? "Downloading & verifying…" : "Download APK"}
      </button>
      <div className="relative mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-300">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
        <p>Signed preview build · SHA-256 file integrity checked before download. Firebase-ready preview; live push delivery requires device validation.</p>
      </div>
      <p className="relative mt-2 text-[11px] leading-relaxed text-slate-400">If an older preview has a different signing key, Android may require uninstalling it first. Your account data stays on the server.</p>
      <div aria-live="polite" role="status">
        {state === "started" && <p className="mt-3 rounded-lg bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200">Download started. Open the downloaded APK to install it.</p>}
        {state === "error" && <p className="mt-3 flex gap-2 rounded-lg bg-rose-400/10 px-3 py-2 text-xs text-rose-200"><AlertCircle size={15} className="shrink-0" /> Download could not be verified. Check your connection and sign-in, then try again.</p>}
      </div>
    </section>
  );
}

