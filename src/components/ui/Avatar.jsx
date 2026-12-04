
import { useState } from "react";
import { motion } from "framer-motion";
import { UserRound } from "lucide-react";
import { getInitials } from "../../lib/utils";

const sizes = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-2xl",
  "2xl": "h-24 w-24 text-3xl",
};

export default function Avatar({
  src,
  name = "",
  size = "md",
  online = false,
  showOnline = false,
  className = "",
}) {
  const [imageFailed, setImageFailed] = useState(false);

  const initials = getInitials(name);
  const sizeClass = sizes[size] || sizes.md;
  const hasImage = Boolean(src) && !imageFailed;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <motion.div
        whileHover={{ scale: 1.04 }}
        className={`flex items-center justify-center overflow-hidden rounded-full border border-amber-400/20 bg-gradient-to-br from-slate-700 to-slate-950 font-bold text-amber-400 shadow-lg shadow-black/20 ${sizeClass}`}
      >
        {hasImage ? (
          <img
            src={src}
            alt={name ? `${name}'s profile` : "Profile"}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : initials ? (
          initials
        ) : (
          <UserRound size={20} />
        )}
      </motion.div>

      {showOnline && (
        <span
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-950 ${
            online ? "bg-emerald-400" : "bg-slate-500"
          }`}
          aria-label={online ? "Online" : "Offline"}
          title={online ? "Online" : "Offline"}
        />
      )}
    </div>
  );
}
