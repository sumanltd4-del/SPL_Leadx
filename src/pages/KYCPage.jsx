import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Upload,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Sparkles,
} from "lucide-react";

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemFadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function KYCPage() {
  const [documentType, setDocumentType] = React.useState("Aadhaar Card");
  const [documentNumber, setDocumentNumber] = React.useState("");
  const [documentFile, setDocumentFile] = React.useState(null);
  const [preview, setPreview] = React.useState("");
  const [message, setMessage] = React.useState("");

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
      setMessage("Please upload a JPG, PNG or PDF file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("File size must be less than 5 MB.");
      return;
    }

    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setDocumentFile(file);
    setMessage("");

    if (file.type.startsWith("image/")) {
      setPreview(URL.createObjectURL(file));
    } else {
      setPreview("");
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!documentNumber.trim()) {
      setMessage("Please enter your document number.");
      return;
    }

    if (!documentFile) {
      setMessage("Please upload your KYC document.");
      return;
    }

    setMessage(
      "Your information is ready, but secure KYC submission is not connected yet. Please try again after backend integration."
    );
  };

  const inputClass =
    "w-full rounded-xl border border-sky-300/15 bg-black/35 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-300/45";

  return (
    <motion.div
      variants={containerStagger}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-2xl space-y-5 pb-20 text-white"
    >
      {/* Header */}
      <motion.div variants={itemFadeUp}>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5">
          <Sparkles size={11} className="text-amber-300" />
          <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-amber-200">
            ACCOUNT VERIFICATION
          </span>
        </div>

        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
          KYC <span className="text-green-400">Verification</span>
        </h1>
        <p className="mt-1 text-xs text-slate-400 sm:text-sm">
          Verify your identity to access eligible account services.
        </p>
      </motion.div>

      {/* KYC Status Banner */}
      <motion.div
        variants={itemFadeUp}
        className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#092c27] via-[#081933] to-[#040b17] p-4 shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:p-5"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl" />
        <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
            <ShieldCheck size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-white">KYC Status</p>
            <p className="mt-0.5 text-xs font-bold text-amber-300">
              Not submitted
            </p>
          </div>
          <div className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/20 bg-black/30 text-amber-300">
            <Clock size={18} />
          </div>
        </div>
      </motion.div>

      {/* KYC Form */}
      <motion.form
        variants={itemFadeUp}
        onSubmit={handleSubmit}
        className="spl-panel space-y-4 rounded-3xl p-4 sm:space-y-5 sm:p-7"
      >
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-200 sm:text-sm">
            Select document type
          </label>
          <select
            value={documentType}
            onChange={(event) => setDocumentType(event.target.value)}
            className={inputClass}
          >
            <option className="bg-[#071324] text-white">Aadhaar Card</option>
            <option className="bg-[#071324] text-white">PAN Card</option>
            <option className="bg-[#071324] text-white">Voter ID</option>
            <option className="bg-[#071324] text-white">Driving Licence</option>
            <option className="bg-[#071324] text-white">Passport</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-200 sm:text-sm">
            Document number
          </label>
          <input
            type="text"
            value={documentNumber}
            onChange={(event) => setDocumentNumber(event.target.value)}
            placeholder="Enter document number"
            autoComplete="off"
            className={inputClass}
          />
          <p className="mt-1.5 text-[11px] text-slate-400">
            Enter details carefully. Do not share your document number with anyone.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-200 sm:text-sm">
            Upload document
          </label>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300/30 bg-emerald-400/[0.04] p-6 text-center transition hover:border-emerald-300/50 hover:bg-emerald-400/[0.08]">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
              <Upload size={22} />
            </div>
            <span className="mt-2.5 text-xs font-extrabold text-white sm:text-sm">
              Choose document file
            </span>
            <span className="mt-1 text-[11px] text-slate-400">
              JPG, PNG or PDF · Maximum 5 MB
            </span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        <AnimatePresence>
          {documentFile && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-2xl border border-sky-300/15 bg-black/35 p-3"
            >
              <div className="flex items-center gap-3">
                {preview ? (
                  <img
                    src={preview}
                    alt="Document preview"
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-400/10 text-amber-300">
                    <FileText size={22} />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white sm:text-sm">
                    {documentFile.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {(documentFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (preview) URL.revokeObjectURL(preview);
                    setDocumentFile(null);
                    setPreview("");
                  }}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
                  aria-label="Remove document"
                >
                  <X size={17} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {message && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/25 bg-amber-400/10 p-3 text-xs font-semibold text-amber-200 sm:text-sm">
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-300" />
            <span>{message}</span>
          </div>
        )}

        <motion.button
          whileTap={{ scale: 0.985 }}
          type="submit"
          className="spl-cta-emerald flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-black"
        >
          <ShieldCheck size={18} />
          Submit KYC for Verification
        </motion.button>

        <p className="text-center text-[11px] leading-5 text-slate-400">
          Your document must belong to you. Your KYC name should match your
          bank account holder name.
        </p>
      </motion.form>

      {/* Admin Verification Info */}
      <motion.div
        variants={itemFadeUp}
        className="spl-panel rounded-2xl p-4"
      >
        <div className="flex gap-3">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-400" />
          <div>
            <p className="text-xs font-extrabold text-white sm:text-sm">
              Admin verification
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400 sm:text-xs">
              After secure submission, your KYC will be reviewed by the
              authorized verification team.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
