
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  supabase,
  isSupabaseConfigured,
} from "../lib/supabase";

const AuthContext = createContext(null);
const PIN_CACHE_PREFIX = "spl_leadx_pin_hash_v1:";

const getRedirectUrl = (path = "") => {
  if (typeof window === "undefined") return undefined;
  return `${window.location.origin}${path}`;
};

const configurationError = () =>
  new Error(
    "SPL LEADX authentication is not configured yet. Supabase setup is required."
  );

// Secure server-side login history tracking.
// IP address is collected by the Edge Function, not by the browser.
async function recordLoginHistory() {
  if (!isSupabaseConfigured || !supabase) return;

  try {
    const {
      data: { session: activeSession },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!activeSession?.access_token) {
      console.warn("SPL LEADX: No active session for login tracking.");
      return;
    }

    const { error } = await supabase.functions.invoke(
      "bright-responder",
      {
        body: {},
      }
    );

    if (error) {
      console.error(
        "SPL LEADX Login Tracking Error:",
        error
      );
    }
  } catch (error) {
    // Tracking failure must never block authentication.
    console.error(
      "SPL LEADX Login Tracking Error:",
      error
    );
  }
}

export async function hashSixDigitPin(
  pin,
  salt = "spl_leadx_v1"
) {
  const cleanPin = String(pin || "").trim();
  const payload = `${salt}:${cleanPin}`;

  if (
    typeof window !== "undefined" &&
    window.crypto?.subtle
  ) {
    const encoder = new TextEncoder();
    const data = encoder.encode(payload);
    const hashBuffer = await window.crypto.subtle.digest(
      "SHA-256",
      data
    );
    const hashArray = Array.from(
      new Uint8Array(hashBuffer)
    );

    return hashArray
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  let hash = 0;

  for (let i = 0; i < payload.length; i += 1) {
    hash = (hash << 5) - hash + payload.charCodeAt(i);
    hash |= 0;
  }

  return `fallback_${Math.abs(hash)}`;
}

function savePinHashLocally(email, hash) {
  if (
    typeof window === "undefined" ||
    !email ||
    !hash
  ) return;

  try {
    window.localStorage.setItem(
      `${PIN_CACHE_PREFIX}${email.trim().toLowerCase()}`,
      hash
    );
  } catch {
    // Ignore storage errors.
  }
}

function getLocalPinHash(email) {
  if (
    typeof window === "undefined" ||
    !email
  ) return null;

  try {
    return window.localStorage.getItem(
      `${PIN_CACHE_PREFIX}${email.trim().toLowerCase()}`
    );
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(true);

  const roleRequestRef = useRef(null);
  const currentUserIdRef = useRef(null);
  const mountedRef = useRef(true);

  // Prevent duplicate role requests for the same user.
  const fetchUserRole = useCallback(
    async (userId, force = false) => {
      if (
        !isSupabaseConfigured ||
        !supabase ||
        !userId
      ) {
        if (mountedRef.current) {
          setRole(null);
          setRoleLoading(false);
        }

        return { role: null, error: null };
      }

      if (
        !force &&
        roleRequestRef.current?.userId === userId
      ) {
        return roleRequestRef.current.promise;
      }

      if (currentUserIdRef.current !== userId) {
        currentUserIdRef.current = userId;

        if (mountedRef.current) {
          setRoleLoading(true);
        }
      }

      const request = (async () => {
        try {
          const { data, error } = await supabase
            .from("user_roles")
            .select("role")
            .eq("id", userId)
            .maybeSingle();

          if (error) throw error;

          const userRole = data?.role || "user";

          if (
            mountedRef.current &&
            currentUserIdRef.current === userId
          ) {
            setRole(userRole);
            setRoleLoading(false);
          }

          return {
            role: userRole,
            error: null,
          };
        } catch (error) {
          console.error(
            "SPL LEADX Role Verification Error:",
            error
          );

          if (
            mountedRef.current &&
            currentUserIdRef.current === userId
          ) {
            setRole(null);
            setRoleLoading(false);
          }

          return {
            role: null,
            error,
          };
        }
      })();

      roleRequestRef.current = {
        userId,
        promise: request,
      };

      const result = await request;

      if (
        roleRequestRef.current?.promise === request
      ) {
        roleRequestRef.current = null;
      }

      return result;
    },
    []
  );

  useEffect(() => {
    mountedRef.current = true;

    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setRoleLoading(false);

      return () => {
        mountedRef.current = false;
      };
    }

    let initialized = false;
    let latestAuthSession = null;

    const initializeAuth = async () => {
      try {
        const { data, error } =
          await supabase.auth.getSession();

        if (error) throw error;
        if (!mountedRef.current) return;

        // Auth event may have arrived while getSession was running.
        const currentSession =
          latestAuthSession ?? data.session ?? null;

        const currentUser =
          currentSession?.user ?? null;

        setSession(currentSession);
        setUser(currentUser);

        currentUserIdRef.current =
          currentUser?.id ?? null;

        if (
          currentUser?.email &&
          currentUser?.user_metadata?.pin_hash
        ) {
          savePinHashLocally(
            currentUser.email,
            currentUser.user_metadata.pin_hash
          );
        }

        if (currentUser) {
          await fetchUserRole(currentUser.id);
        } else {
          setRole(null);
          setRoleLoading(false);
        }
      } catch (error) {
        console.error(
          "SPL LEADX Auth Error:",
          error
        );

        if (mountedRef.current) {
          setSession(null);
          setUser(null);
          setRole(null);
          currentUserIdRef.current = null;
          setRoleLoading(false);
        }
      } finally {
        initialized = true;

        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!mountedRef.current) return;

        latestAuthSession = newSession ?? null;

        const currentSession = latestAuthSession;
        const currentUser =
          currentSession?.user ?? null;

        setSession(currentSession);
        setUser(currentUser);

        if (
          currentUser?.email &&
          currentUser?.user_metadata?.pin_hash
        ) {
          savePinHashLocally(
            currentUser.email,
            currentUser.user_metadata.pin_hash
          );
        }

        if (currentUser) {
          currentUserIdRef.current = currentUser.id;

          void fetchUserRole(currentUser.id);
        } else {
          currentUserIdRef.current = null;
          roleRequestRef.current = null;

          setRole(null);
          setRoleLoading(false);
        }

        if (initialized) {
          setLoading(false);
        }
      }
    );

    void initializeAuth();

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [fetchUserRole]);

  const checkConfiguration = useCallback(() => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        configured: false,
        error: configurationError(),
      };
    }

    return {
      configured: true,
      error: null,
    };
  }, []);

  const startRegistration = useCallback(
    async ({
      name,
      email,
      referralCode = "",
      agreedTerms = false,
    }) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      if (!name?.trim() || !email?.trim()) {
        return {
          data: null,
          error: new Error(
            "Please enter your full name and email address."
          ),
        };
      }

      if (!agreedTerms) {
        return {
          data: null,
          error: new Error(
            "Please agree to the Terms & Conditions to continue."
          ),
        };
      }

      const cleanEmail = email.trim().toLowerCase();

      const randomTempPassword = `SplTemp#${
        typeof window !== "undefined" &&
        window.crypto?.randomUUID
          ? window.crypto
              .randomUUID()
              .replace(/-/g, "")
          : `${Date.now()}_Aa1!`
      }`;

      try {
        const { data, error } =
          await supabase.auth.signUp({
            email: cleanEmail,
            password: randomTempPassword,
            options: {
              emailRedirectTo: getRedirectUrl("/login"),
              data: {
                full_name: name.trim(),
                referral_code:
                  referralCode.trim().toUpperCase() ||
                  null,
                agreed_terms: true,
                agreed_terms_at:
                  new Date().toISOString(),
              },
            },
          });

        return { data, error };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration]
  );

  const register = useCallback(
    async ({
      name,
      email,
      password,
      phone = "",
      referralCode = "",
    }) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      if (
        !name?.trim() ||
        !email?.trim() ||
        !password
      ) {
        return {
          data: null,
          error: new Error(
            "Please complete all required fields."
          ),
        };
      }

      try {
        const { data, error } =
          await supabase.auth.signUp({
            email: email.trim().toLowerCase(),
            password,
            options: {
              emailRedirectTo: getRedirectUrl("/login"),
              data: {
                full_name: name.trim(),
                phone: phone.trim() || null,
                referral_code:
                  referralCode.trim().toUpperCase() ||
                  null,
                agreed_terms: true,
              },
            },
          });

        return { data, error };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration]
  );

  const verifyEmailOtp = useCallback(
    async (email, token) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      const cleanToken = token?.trim() || "";

      if (
        !email?.trim() ||
        !/^\d{8}$/.test(cleanToken)
      ) {
        return {
          data: null,
          error: new Error(
            "Please enter a valid 8-digit verification code."
          ),
        };
      }

      try {
        const { data, error } =
          await supabase.auth.verifyOtp({
            email: email.trim().toLowerCase(),
            token: cleanToken,
            type: "signup",
          });

        if (!error && data?.session) {
          setSession(data.session);

          const verifiedUser =
            data.user ?? data.session.user;

          setUser(verifiedUser);

          if (verifiedUser?.id) {
            await fetchUserRole(verifiedUser.id);
          }

          // Record successful OTP verification.
          await recordLoginHistory();
        }

        return { data, error };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration, fetchUserRole]
  );

  const resendVerificationEmail = useCallback(
    async (email) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      if (!email?.trim()) {
        return {
          data: null,
          error: new Error(
            "Please enter your email address."
          ),
        };
      }

      try {
        const { data, error } =
          await supabase.auth.resend({
            type: "signup",
            email: email.trim().toLowerCase(),
            options: {
              emailRedirectTo: getRedirectUrl("/login"),
            },
          });

        return { data, error };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration]
  );

  const login = useCallback(
    async (email, password) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      if (!email?.trim() || !password) {
        return {
          data: null,
          error: new Error(
            "Email and password are required."
          ),
        };
      }

      try {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
          });

        if (!error && data?.user && data?.session) {
          if (data.user.user_metadata?.pin_hash) {
            savePinHashLocally(
              data.user.email,
              data.user.user_metadata.pin_hash
            );
          }

          // Record successful password login.
          await recordLoginHistory();
        }

        return { data, error };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration]
  );

  const setSixDigitPin = useCallback(
    async (pin, targetEmail = "") => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      const cleanPin = String(pin || "").trim();

      if (!/^\d{6}$/.test(cleanPin)) {
        return {
          data: null,
          error: new Error(
            "PIN must be exactly 6 digits."
          ),
        };
      }

      const effectiveEmail = (
        targetEmail ||
        user?.email ||
        ""
      )
        .trim()
        .toLowerCase();

      try {
        const pinHash = await hashSixDigitPin(
          cleanPin,
          "spl_leadx_pin_v1"
        );

        if (effectiveEmail) {
          savePinHashLocally(
            effectiveEmail,
            pinHash
          );
        }

        const { data, error } =
          await supabase.auth.updateUser({
            data: {
              pin_hash: pinHash,
              pin_set: true,
            },
          });

        if (!error && data?.user) {
          setUser(data.user);

          if (data.user.email) {
            savePinHashLocally(
              data.user.email,
              pinHash
            );
          }
        }

        return { data, error };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration, user?.email]
  );

  const loginWithPin = useCallback(
    async (email, pin) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      const cleanEmail = String(email || "")
        .trim()
        .toLowerCase();

      const cleanPin = String(pin || "").trim();

      if (
        !cleanEmail ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          cleanEmail
        )
      ) {
        return {
          data: null,
          error: new Error(
            "Please enter a valid registered email address."
          ),
        };
      }

      if (!/^\d{6}$/.test(cleanPin)) {
        return {
          data: null,
          error: new Error(
            "Please enter your 6-digit PIN."
          ),
        };
      }

      try {
        const enteredHash = await hashSixDigitPin(
          cleanPin,
          "spl_leadx_pin_v1"
        );

        const localHash =
          getLocalPinHash(cleanEmail);

        if (
          user?.email?.toLowerCase() === cleanEmail
        ) {
          const metaHash =
            user?.user_metadata?.pin_hash ||
            localHash;

          if (!metaHash) {
            return {
              data: null,
              error: new Error(
                "6-Digit PIN is not set for this account yet. Please sign in with your password."
              ),
            };
          }

          if (metaHash !== enteredHash) {
            return {
              data: null,
              error: new Error(
                "Incorrect 6-Digit PIN. Please try again."
              ),
            };
          }

          return {
            data: { user, session },
            error: null,
          };
        }

        if (!localHash) {
          return {
            data: null,
            error: new Error(
              "6-Digit PIN login requires PIN setup on this device or password sign-in."
            ),
          };
        }

        if (localHash !== enteredHash) {
          return {
            data: null,
            error: new Error(
              "Incorrect 6-Digit PIN. Please try again."
            ),
          };
        }

        return {
          data: {
            pinVerified: true,
            email: cleanEmail,
            session: session ?? null,
          },
          error: null,
        };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration, user, session]
  );

  const resetPassword = useCallback(
    async (email) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      try {
        const { data, error } =
          await supabase.auth.resetPasswordForEmail(
            email.trim().toLowerCase(),
            {
              redirectTo: getRedirectUrl(
                "/reset-password"
              ),
            }
          );

        return { data, error };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration]
  );

  const updatePassword = useCallback(
    async (newPassword) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return {
          data: null,
          error: config.error,
        };
      }

      if (
        !newPassword ||
        newPassword.length < 8
      ) {
        return {
          data: null,
          error: new Error(
            "Password must contain at least 8 characters."
          ),
        };
      }

      try {
        const { data, error } =
          await supabase.auth.updateUser({
            password: newPassword,
          });

        if (!error && data?.user) {
          setUser(data.user);
        }

        return { data, error };
      } catch (error) {
        return {
          data: null,
          error,
        };
      }
    },
    [checkConfiguration]
  );

  const logout = useCallback(async () => {
    const config = checkConfiguration();

    if (!config.configured) {
      return { error: config.error };
    }

    try {
      const { error } =
        await supabase.auth.signOut();

      if (!error) {
        setSession(null);
        setUser(null);
        setRole(null);
        currentUserIdRef.current = null;
        roleRequestRef.current = null;
        setRoleLoading(false);
      }

      return { error };
    } catch (error) {
      return { error };
    }
  }, [checkConfiguration]);

  const refreshSession = useCallback(async () => {
    const config = checkConfiguration();

    if (!config.configured) {
      return {
        data: null,
        error: config.error,
      };
    }

    try {
      const { data, error } =
        await supabase.auth.refreshSession();

      if (!error) {
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);

        if (data.session?.user) {
          await fetchUserRole(
            data.session.user.id,
            true
          );
        } else {
          setRole(null);
          setRoleLoading(false);
        }
      }

      return { data, error };
    } catch (error) {
      return {
        data: null,
        error,
      };
    }
  }, [checkConfiguration, fetchUserRole]);

  const refreshRole = useCallback(async () => {
    if (!user?.id) {
      setRole(null);
      return {
        role: null,
        error: null,
      };
    }

    return fetchUserRole(user.id, true);
  }, [user?.id, fetchUserRole]);

  const value = {
    user,
    session,
    role,
    loading,
    roleLoading,
    isAdmin: role === "admin",
    isAuthenticated: Boolean(session?.user),
    isEmailVerified: Boolean(user?.email_confirmed_at),
    isSupabaseConfigured,

    startRegistration,
    register,
    verifyEmailOtp,
    resendVerificationEmail,
    login,
    loginWithPin,
    setSixDigitPin,
    logout,
    resetPassword,
    updatePassword,
    refreshSession,
    refreshRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}

export default AuthContext;
