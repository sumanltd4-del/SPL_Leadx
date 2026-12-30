import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

export function useStaffAccess({ monitor = false } = {}) {
  const { user, session } = useAuth();
  const uid = user?.id;
  const token = session?.access_token;
  const seq = useRef(0);
  const [value, setValue] = useState(null);
  const [error, setError] = useState(false);
  const refresh = useCallback(async () => {
    const n = ++seq.current;
    if (!uid) { setValue(null); return null; }
    try {
      const { data, error } = await supabase.rpc("spl_access_context");
      if (error || !data) throw new Error();
      if (n !== seq.current) return null;
      const r = data.user_id === uid ? data : { role: "none", permissions: [], mfa: false, user_id: uid };
      setValue(r); setError(false);
      return r;
    } catch {
      if (n === seq.current) { setValue(null); setError(true); }
      return null;
    }
  }, [uid, token]);
  useEffect(() => {
    setValue(null); setError(false); refresh();
    function visible() { if (document.visibilityState === "visible") refresh(); }
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    const timer = monitor ? setInterval(visible, 30000) : null;
    return () => { ++seq.current; window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", visible); if (timer) clearInterval(timer); };
  }, [refresh, monitor]);
  return { access: value?.user_id === uid ? value : null, error, refresh };
}
