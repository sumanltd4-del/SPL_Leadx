
import React from "react";
import { Download, Smartphone } from "lucide-react";

const APK_URL = import.meta.env.VITE_ANDROID_APK_URL || "";

export default function DownloadAppButton({ compact = false }) {
  return (
    <a
      href={APK_URL || undefined}
      download={APK_URL ? "SPL-LEADX.apk" : undefined}
      target={APK_URL ? "_blank" : undefined}
      rel="noopener noreferrer"
      aria-disabled={!APK_URL}
      onClick={(event) => {
        if (!APK_URL) {
          event.preventDefault();
          alert("SPL LEADX APK is coming soon!");
        }
      }}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 font-semibold text-amber-300 transition-all duration-300 hover:bg-amber-400 hover:text-slate-950"
    >
      {compact ? (
        <Download size={18} />
      ) : (
        <>
          <Smartphone size={19} />
          Download Android App
          <Download size={17} />
        </>
      )}
    </a>
  );
}
