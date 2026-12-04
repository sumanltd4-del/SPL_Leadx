
import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  User,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  Gift,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MailCheck,
} from "lucide-react";

import DownloadAppButton from "../components/ui/DownloadAppButton";
import { useAuth } from "../context/AuthContext.jsx";

export default function RegisterPage() {
  const { register } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    referralCode: searchParams.get("ref")?.toUpperCase() || "",
  });

  const [error, setError] = useState("");

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        name === "referralCode"
          ? value.toUpperCase()
          : name === "mobile"
            ? value.replace(/\D/g, "").slice(0, 10)
            : value,
    }));

    if (error) setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!accepted) {
      setError("Please accept the Terms & Conditions.");
      return;
    }

    if (typeof register !== "function") {
      setError(
        "Registration service is not available. Please refresh and try again."
      );
      return;
    }

    setLoading(true);

    try {
      const { data, error: signupError } = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.mobile,
        referralCode: form.referralCode.trim().toUpperCase(),
      });

      if (signupError) {
        const message = signupError.message || "";

        if (
          message.toLowerCase().includes("already registered") ||
          message.toLowerCase().includes("already exists") ||
          message.toLowerCase().includes("already been registered")
        ) {
          setError(
            "This email is already registered. Please sign in instead."
          );
        } else if (message.toLowerCase().includes("password")) {
          setError("Please check your password and try again.");
        } else {
          setError(message || "Registration failed. Please try again.");
        }

        return;
      }

      if (!data?.user) {
        setError(
          "Account creation could not be confirmed. Please try again or contact support."
        );
        return;
      }

      const cleanEmail = form.email.trim().toLowerCase();

      setRegisteredEmail(cleanEmail);
      setSuccess(true);
    } catch (err) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const fields = [
    {
      name: "name",
      label: "Full Name",
      placeholder: "Enter your full name",
      type: "text",
      icon: User,
      autoComplete: "name",
    },
    {
      name: "email",
      label: "Email Address",
      placeholder: "Enter your email address",
      type: "email",
      icon: Mail,
      autoComplete: "email",
    },
    {
      name: "mobile",
      label: "Mobile Number",
      placeholder: "10-digit mobile number",
      type: "tel",
      icon: Phone,
      autoComplete: "tel",
      inputMode: "numeric",
    },
  ];

  const inputStyle =
    "input-premium block w-full min-w-0 !pl-12 !pr-4";

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-8 sm:py-10">

      <style>{`
        .spl-register-input:-webkit-autofill,
        .spl-register-input:-webkit-autofill:hover,
        .spl-register-input:-webkit-autofill:focus,
        .spl-register-input:-webkit-autofill:active {
          -webkit-text-fill-color: #f8fafc !important;
          caret-color: #f8fafc !important;
          -webkit-box-shadow: 0 0 0 1000px #0b1425 inset !important;
          box-shadow: 0 0 0 1000px #0b1425 inset !important;
          transition: background-color 99999s ease-out 0s;
        }

        .spl-register-input {
          color-scheme: dark;
          color: #f8fafc;
        }

        .spl-register-input::placeholder {
          color: #64748b;
          opacity: 1;
        }
      `}</style>

      <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-blue-600/10 blur-[100px]" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-yellow-500/10 blur-[100px]" />

      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative w-full max-w-lg"
      >
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-yellow-400"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="glass-card rounded-3xl p-5 shadow-2xl sm:p-9">

          <div className="mb-7 text-center">
            <img
              src="/icons/spl-leadx-icon-192.png"
              alt="SPL LEADX Logo"
              className="mx-auto mb-4 h-16 w-16 rounded-2xl object-cover shadow-lg"
            />

            <h1 className="text-2xl font-extrabold text-white">
              {success ? (
                <>Verify Your <span className="gold-text">Email</span></>
              ) : (
                <>Create Your <span className="gold-text">Account</span></>
              )}
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              {success
                ? "One more step to activate your SPL LEADX account."
                : "Join SPL LEADX and explore new opportunities."}
            </p>
          </div>

          {success ? (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10">
                <MailCheck size={38} className="text-emerald-300" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-white">
                  Account Created Successfully!
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Verification instructions have been requested for:
                </p>

                <p className="mt-2 break-all font-semibold text-amber-300">
                  {registeredEmail}
                </p>
              </div>

              <div className="rounded-xl border border-amber-400/15 bg-amber-400/5 p-4 text-left text-xs leading-6 text-amber-100/80">
                Please check your inbox and spam folder. Enter the verification
                code sent to your registered email to activate your account.
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/verify-email?email=${encodeURIComponent(registeredEmail)}`
                  )
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 py-4 text-sm font-bold text-slate-950 transition hover:brightness-110"
              >
                Verify Email with OTP
                <ArrowLeft className="rotate-180" size={17} />
              </button>

              <p className="text-xs text-slate-500">
                Didn't receive an email? You can request another verification
                email from the OTP page.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">

              {fields.map((field) => {
                const Icon = field.icon;

                return (
                  <div key={field.name}>
                    <label
                      htmlFor={field.name}
                      className="mb-2 block text-sm font-semibold text-slate-200"
                    >
                      {field.label}
                    </label>

                    <div className="relative">
                      <Icon
                        size={18}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        id={field.name}
                        name={field.name}
                        type={field.type}
                        inputMode={field.inputMode}
                        autoComplete={field.autoComplete}
                        autoCapitalize={
                          field.name === "name" ? "words" : "none"
                        }
                        spellCheck={false}
                        placeholder={field.placeholder}
                        value={form[field.name]}
                        onChange={updateField}
                        maxLength={field.name === "mobile" ? 10 : undefined}
                        className={`${inputStyle} spl-register-input`}
                        required
                      />
                    </div>
                  </div>
                );
              })}

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  Create Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    value={form.password}
                    onChange={updateField}
                    className={`${inputStyle} !pr-12 spl-register-input`}
                    required
                  />

                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-yellow-400"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  Confirm Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={updateField}
                    className={`${inputStyle} !pr-12 spl-register-input`}
                    required
                  />

                  <button
                    type="button"
                    aria-label="Toggle confirm password visibility"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-slate-400 transition hover:text-yellow-400"
                  >
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="referralCode"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  Referral Code <span className="text-slate-500">(Optional)</span>
                </label>

                <div className="relative">
                  <Gift
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-yellow-400"
                  />

                  <input
                    id="referralCode"
                    name="referralCode"
                    type="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder="Enter referral code"
                    value={form.referralCode}
                    onChange={updateField}
                    className={`${inputStyle} spl-register-input uppercase`}
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(event) => setAccepted(event.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 accent-yellow-400"
                />

                <span className="text-xs leading-6 text-slate-400">
                  I agree to the{" "}
                  <Link
                    to="/terms"
                    className="font-semibold text-yellow-400 hover:underline"
                  >
                    Terms & Conditions
                  </Link>
                  {" "}and{" "}
                  <Link
                    to="/privacy"
                    className="font-semibold text-yellow-400 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  {" "}of SPL LEADX.
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs leading-5 text-red-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="gold-button flex w-full items-center justify-center gap-2 py-4 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    Create Account
                    <CheckCircle2 size={18} />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-slate-500">
              ALREADY REGISTERED?
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <Link
            to="/login"
            className="flex w-full items-center justify-center rounded-xl border border-white/15 py-3.5 text-sm font-semibold text-white transition hover:border-yellow-400/50 hover:bg-white/5"
          >
            Sign In to Your Account
          </Link>

          <p className="mt-6 text-center text-xs text-slate-500">
            <ShieldCheck size={14} className="mr-1 inline text-green-400" />
            Your information is protected.
          </p>
        </div>

        {/* Android App Download - Bottom Center */}
        <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 pb-2">
          <p className="text-center text-[11px] font-semibold tracking-[0.22em] text-slate-500">
            GET THE ANDROID APP
          </p>

          <div className="w-full max-w-[260px]">
            <DownloadAppButton />
          </div>

          <p className="text-center text-[11px] text-slate-600">
            SPL LEADX • Earn. Connect. Grow.
          </p>
        </div>
      </motion.div>
    </main>
  );
}
