
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Wallet,
  Target,
  TrendingUp,
  Users,
  CheckCircle2,
  Sparkles,
  ChevronRight
} from "lucide-react";

const features = [
  {
    icon: Target,
    title: "Explore Campaigns",
    description: "Discover exciting campaigns and earning opportunities."
  },
  {
    icon: Wallet,
    title: "Secure Wallet",
    description: "Track your rewards and withdrawal requests in one place."
  },
  {
    icon: ShieldCheck,
    title: "Transparent System",
    description: "Clear eligibility, verification and reward tracking."
  },
  {
    icon: TrendingUp,
    title: "Track Progress",
    description: "Monitor your leads, campaign status and performance."
  }
];

const steps = [
  "Create your SPL LEADX account",
  "Explore available campaigns",
  "Complete eligible campaign tasks",
  "Get verified rewards according to campaign terms"
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-[#080b14]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-200 to-yellow-600 text-xl font-extrabold text-black shadow-lg">
              S
            </div>
            <div>
              <h1 className="font-extrabold tracking-wider text-white">
                SPL <span className="text-yellow-400">LEADX</span>
              </h1>
              <p className="text-[10px] tracking-[3px] text-slate-400">
                EARN. CONNECT. GROW.
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-yellow-400"
            >
              Login
            </Link>

            <Link
              to="/register"
              className="rounded-xl bg-gradient-to-r from-yellow-200 to-yellow-500 px-4 py-2.5 text-sm font-bold text-black transition hover:brightness-110"
            >
              Join Now
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-5 pb-20 pt-20 md:pb-28 md:pt-28">
        <div className="pointer-events-none absolute left-1/2 top-10 h-80 w-80 -translate-x-1/2 rounded-full bg-blue-600/10 blur-[100px]" />
        <div className="pointer-events-none absolute right-0 top-20 h-72 w-72 rounded-full bg-yellow-500/10 blur-[100px]" />

        <div className="relative mx-auto max-w-5xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-4 py-2 text-xs font-semibold text-yellow-300"
          >
            <Sparkles size={15} />
            A Smarter Way to Discover Opportunities
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mx-auto max-w-4xl font-['Outfit'] text-5xl font-extrabold leading-tight tracking-tight text-white md:text-7xl"
          >
            Discover.
            <span className="gold-text"> Complete.</span>
            <br />
            Grow With
            <span className="gold-text"> SPL LEADX.</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="mx-auto mt-7 max-w-2xl text-base leading-8 text-slate-400 md:text-lg"
          >
            Explore campaigns, complete eligible tasks, track your leads
            and manage your rewards through one professional platform.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mt-9 flex flex-col justify-center gap-4 sm:flex-row"
          >
            <Link
              to="/register"
              className="gold-button inline-flex items-center justify-center gap-2 px-8 py-4"
            >
              Get Started <ArrowRight size={19} />
            </Link>

            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-8 py-4 font-semibold text-white transition hover:bg-white/10"
            >
              Sign In <ChevronRight size={19} />
            </Link>
          </motion.div>

          {/* Trust indicators */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-7 gap-y-4 text-sm text-slate-400">
            <span className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-green-400" />
              Secure Platform
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} className="text-green-400" />
              Transparent Tracking
            </span>
            <span className="flex items-center gap-2">
              <Users size={17} className="text-blue-400" />
              Partner Opportunities
            </span>
          </div>
        </div>
      </section>

      {/* Feature section */}
      <section className="border-y border-white/5 bg-white/[0.02] px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <p className="text-xs font-bold uppercase tracking-[3px] text-yellow-400">
              Platform Features
            </p>
            <h2 className="mt-4 text-3xl font-bold text-white md:text-4xl">
              Everything In One Place
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-400">
              Manage your campaign journey with a simple and professional
              experience.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="glass-card p-6 transition duration-300 hover:-translate-y-1 hover:border-yellow-400/30"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-yellow-400/20 bg-yellow-400/10 text-yellow-400">
                    <Icon size={23} />
                  </div>

                  <h3 className="text-lg font-bold text-white">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-400">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[3px] text-yellow-400">
              Simple Process
            </p>
            <h2 className="mt-4 text-3xl font-bold text-white md:text-4xl">
              How SPL LEADX Works
            </h2>
          </div>

          <div className="mt-12 space-y-4">
            {steps.map((step, index) => (
              <div
                key={step}
                className="glass-card flex items-center gap-4 p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yellow-400/15 font-bold text-yellow-400">
                  {index + 1}
                </div>
                <p className="text-sm font-medium text-slate-200 md:text-base">
                  {step}
                </p>
                <CheckCircle2
                  className="ml-auto shrink-0 text-green-400"
                  size={19}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-yellow-400/20 bg-gradient-to-br from-[#17243b] to-[#111522] p-8 text-center md:p-14">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-yellow-400/10 blur-3xl" />

          <h2 className="relative text-3xl font-extrabold text-white md:text-5xl">
            Your Journey Starts Here.
          </h2>

          <p className="relative mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-400">
            Create your account and explore available opportunities
            on SPL LEADX.
          </p>

          <Link
            to="/register"
            className="gold-button relative mt-8 inline-flex items-center gap-2 px-8 py-4"
          >
            Create Free Account <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-extrabold tracking-wider text-white">
              SPL <span className="text-yellow-400">LEADX</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Earn. Connect. Grow.
            </p>
          </div>

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} SPL LEADX. All rights reserved.
          </p>

          <div className="flex gap-5 text-xs text-slate-400">
            <Link to="/login" className="hover:text-yellow-400">
              Login
            </Link>
            <Link to="/register" className="hover:text-yellow-400">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
