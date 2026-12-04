
import React from "react";
import {
  ShieldCheck,
  Upload,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
} from "lucide-react";

export default function KYCPage() {
  const [documentType, setDocumentType] = React.useState("Aadhaar Card");
  const [documentNumber, setDocumentNumber] = React.useState("");
  const [documentFile, setDocumentFile] = React.useState(null);
  const [preview, setPreview] = React.useState("");
  const [message, setMessage] = React.useState("");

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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-sm font-medium text-amber-400">ACCOUNT VERIFICATION</p>
        <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">
          KYC Verification
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Verify your identity to access eligible account services.
        </p>
      </div>

      <div className="flex items-center gap-4 rounded-3xl border border-amber-400/20 bg-amber-400/[0.07] p-5">
        <div className="rounded-2xl bg-amber-400/10 p-3 text-amber-300">
          <ShieldCheck size={28} />
        </div>
        <div>
          <p className="font-bold text-white">KYC Status</p>
          <p className="mt-1 text-sm text-amber-300">Not submitted</p>
        </div>
        <div className="ml-auto">
          <Clock size={22} className="text-amber-400" />
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7"
      >
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-200">
            Select document type
          </label>
          <select
            value={documentType}
            onChange={(event) => setDocumentType(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#111b2c] px-4 py-3 text-white outline-none focus:border-amber-400"
          >
            <option>Aadhaar Card</option>
            <option>PAN Card</option>
            <option>Voter ID</option>
            <option>Driving Licence</option>
            <option>Passport</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-200">
            Document number
          </label>
          <input
            type="text"
            value={documentNumber}
            onChange={(event) => setDocumentNumber(event.target.value)}
            placeholder="Enter document number"
            autoComplete="off"
            className="w-full rounded-xl border border-white/10 bg-[#111b2c] px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-amber-400"
          />
          <p className="mt-2 text-xs text-slate-500">
            Enter details carefully. Do not share your document number with anyone.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-200">
            Upload document
          </label>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-amber-400/30 bg-amber-400/[0.04] p-7 text-center transition hover:bg-amber-400/[0.08]">
            <Upload size={28} className="text-amber-400" />
            <span className="mt-3 font-semibold text-white">
              Choose document file
            </span>
            <span className="mt-1 text-xs text-slate-400">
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

        {documentFile && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <div className="flex items-center gap-3">
              {preview ? (
                <img
                  src={preview}
                  alt="Document preview"
                  className="h-16 w-16 rounded-xl object-cover"
                />
              ) : (
                <div className="rounded-xl bg-white/5 p-3 text-amber-300">
                  <FileText size={25} />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {documentFile.name}
                </p>
                <p className="text-xs text-slate-400">
                  {(documentFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDocumentFile(null);
                  setPreview("");
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-red-400"
                aria-label="Remove document"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}

        {message && (
          <div className="flex gap-2 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">
            <AlertCircle size={18} className="shrink-0" />
            {message}
          </div>
        )}

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-3.5 font-bold text-slate-950 transition hover:brightness-110"
        >
          <ShieldCheck size={19} />
          Submit KYC for Verification
        </button>

        <p className="text-center text-xs leading-5 text-slate-500">
          Your document must belong to you. Your KYC name should match your
          bank account holder name.
        </p>
      </form>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex gap-3">
          <CheckCircle2 size={20} className="shrink-0 text-emerald-400" />
          <div>
            <p className="text-sm font-semibold text-white">Admin verification</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              After secure submission, your KYC will be reviewed by the
              authorized verification team.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
