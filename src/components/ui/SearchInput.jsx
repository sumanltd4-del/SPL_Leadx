
import { Search, X } from "lucide-react";

export default function SearchInput({
  value = "",
  onChange,
  placeholder = "Search...",
  className = "",
  disabled = false,
  autoFocus = false,
}) {
  const handleClear = () => {
    onChange?.("");
  };

  return (
    <div
      className={`group relative flex w-full items-center ${className}`}
    >
      <Search
        size={18}
        className="pointer-events-none absolute left-4 text-slate-500 transition-colors group-focus-within:text-amber-400"
      />

      <input
        type="search"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        className="h-12 w-full rounded-xl border border-white/10 bg-slate-900/70 pl-11 pr-11 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-400/40 focus:bg-slate-900 focus:ring-2 focus:ring-amber-400/10 disabled:cursor-not-allowed disabled:opacity-50"
      />

      {value && !disabled && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-3 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
