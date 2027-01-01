import { Component } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default class AppErrorBoundary extends Component {
  state = { crashed: false };
  static getDerivedStateFromError() {
    return { crashed: true };
  }
  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#040c15] px-5 text-slate-100">
        <section role="alert" className="w-full max-w-md space-y-5 rounded-3xl border border-slate-700 bg-[#0b1c2b] p-7">
          <AlertTriangle className="text-amber-300" size={32} aria-hidden="true" />
          <h1 className="text-2xl font-bold">This page could not load</h1>
          <p className="text-sm leading-6 text-slate-400">Reload the app to try again. If the issue continues, return to the home page. Do not repeat a payment or approval until you check its status.</p>
          <button type="button" onClick={() => window.location.reload()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 font-bold text-[#031a1a]">
            <RefreshCw size={18} aria-hidden="true" /> Reload app
          </button>
          <a className="block rounded-2xl border border-slate-700 px-4 py-3 text-center font-semibold" href="/">Return to home</a>
        </section>
      </main>
    );
  }
}
