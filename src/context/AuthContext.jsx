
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
const STATUS_CHECK_INTERVAL = 30000;

const getRedirectUrl = (path = "") => {
  if (typeof window === "undefined") return undefined;
  return `${window.location.origin}${path}`;
};

const configurationError = () =>
  new Error(
    "SPL LEADX authentication is not configured yet. Supabase setup is required."
  );

function accountRestrictionError(status) {
  const messages = {
    blocked: "Your account has been blocked. Please contact support.",
    suspended: "Your account has been suspended. Please contact support.",
    temporary_blocked:
      "Your account is temporarily blocked. Please try again after the restriction expires.",
  };

  return new Error(
    messages[status] || "Your account is not permitted to access SPL LEADX."
  );
}

function isRestrictedStatus(profile) {
  if (!profile) return true;

  const status = profile.account_status || "active";

  if (status === "active") return false;

  if (status === "temporary_blocked") {
    if (!profile.blocked_until) return true;

    const expiry = new Date(profile.blocked_until).getTime();

    if (!Number.isFinite(expiry)) return true;

    return expiry > Date.now();
  }

  return true;
}

async function getAccountProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id,account_status,blocked_until")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error(
      "Your account profile could not be verified. Please contact support."
    );
  }

  return data;
}

async function verifyAccountAccess(userId) {
  if (!userId) {
    throw new Error("Account verification failed.");
  }

  const profile = await getAccountProfile(userId);

  if (isRestrictedStatus(profile)) {
    throw accountRestrictionError(
      profile.account_status || "unknown"
    );
  }

  return profile;
}

async function recordLoginHistory(activeSession) {
  if (!isSupabaseConfigured || !supabase) return;

  const accessToken = activeSession?.access_token;

  if (!accessToken || !activeSession?.user?.id) {
    console.error(
      "SPL LEADX Login Tracking: Missing authenticated session."
    );
    return;
  }

  try {
    const { data, error } = await supabase.functions.invoke(
      "bright-responder",
      {
        body: {},
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (error) {
      console.error(
        "SPL LEADX Login Tracking Error:",
        error
      );
      return;
    }

    if (!data?.success) {
      console.error(
        "SPL LEADX Login Tracking Failed:",
        data
      );
      return;
    }

    console.info(
      "SPL LEADX Login Tracking Successful."
    );
  } catch (error) {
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

    return Array.from(new Uint8Array(hashBuffer))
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
  if (typeof window === "undefined" || !email) return null;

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
  const [roleSubject, setRoleSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(true);
  const [accountStatus, setAccountStatus] = useState(null);
  const [accountStatusLoading, setAccountStatusLoading] = useState(true);

  const roleRequestRef = useRef(null);
  const currentUserIdRef = useRef(null);
  const mountedRef = useRef(true);
  const statusRequestRef = useRef(null);
  const lastStatusCheckRef = useRef(0);

  // Prevent duplicate tracking for the same sign-in session.
  const trackedSessionsRef = useRef(new Set());

  const fetchUserRole = useCallback(
    async (userId, force = false) => {
      if (!isSupabaseConfigured || !supabase || !userId) {
        if (mountedRef.current) {
          setRole(null);
          setRoleSubject(null);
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

        if (mountedRef.current) setRoleLoading(true);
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
            setRoleSubject(userId);
            setRoleLoading(false);
          }

          return { role: userRole, error: null };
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
            setRoleSubject(null);
            setRoleLoading(false);
          }

          return { role: null, error };
        }
      })();

      roleRequestRef.current = { userId, promise: request };

      const result = await request;

      if (roleRequestRef.current?.promise === request) {
        roleRequestRef.current = null;
      }

      return result;
    },
    []
  );

  const clearLocalAuth = useCallback(() => {
    setSession(null);
    setUser(null);
    setRole(null);
    setRoleSubject(null);
    setAccountStatus(null);
    setAccountStatusLoading(false);

    currentUserIdRef.current = null;
    roleRequestRef.current = null;
    statusRequestRef.current = null;
    lastStatusCheckRef.current = 0;

    setRoleLoading(false);
  }, []);

  const checkAccountStatus = useCallback(
    async (userId, options = {}) => {
      if (!userId || !supabase) {
        return {
          allowed: false,
          error: new Error("Account verification unavailable."),
        };
      }

      if (
        !options.force &&
        statusRequestRef.current?.userId === userId
      ) {
        return statusRequestRef.current.promise;
      }

      const request = (async () => {
        try {
          if (mountedRef.current) {
            setAccountStatusLoading(true);
          }

          const profile = await verifyAccountAccess(userId);

          if (
            mountedRef.current &&
            currentUserIdRef.current === userId
          ) {
            setAccountStatus(profile.account_status || "active");
            lastStatusCheckRef.current = Date.now();
            setAccountStatusLoading(false);
          }

          return {
            allowed: true,
            profile,
            error: null,
          };
        } catch (error) {
          console.error(
            "SPL LEADX Account Status Error:",
            error
          );

          if (
            mountedRef.current &&
            currentUserIdRef.current === userId
          ) {
            setAccountStatus(error?.message || "restricted");
            setAccountStatusLoading(false);
          }

          return {
            allowed: false,
            error,
          };
        } finally {
          if (
            statusRequestRef.current?.userId === userId
          ) {
            statusRequestRef.current = null;
          }
        }
      })();

      statusRequestRef.current = { userId, promise: request };

      return request;
    },
    []
  );

  const enforceAccountStatus = useCallback(
    async (userId, options = {}) => {
      const result = await checkAccountStatus(userId, {
        force: options.force !== false,
      });

      if (!result.allowed) {
        if (mountedRef.current && currentUserIdRef.current === userId) {
          await supabase.auth.signOut();
          clearLocalAuth();
        }

        return {
          allowed: false,
          error: result.error,
        };
      }

      return {
        allowed: true,
        profile: result.profile,
        error: null,
      };
    },
    [checkAccountStatus, clearLocalAuth]
  );

  // Track each successful authentication event.
  const handleSuccessfulSignIn = useCallback(
    (activeSession) => {
      if (!activeSession?.user?.id) return;

      const sessionKey = [
        activeSession.user.id,
        activeSession.refresh_token || activeSession.access_token,
      ].join(":");

      if (trackedSessionsRef.current.has(sessionKey)) {
        return;
      }

      trackedSessionsRef.current.add(sessionKey);

      // Keep the deduplication cache bounded.
      if (trackedSessionsRef.current.size > 20) {
        const oldestKey =
          trackedSessionsRef.current.values().next().value;

        trackedSessionsRef.current.delete(oldestKey);
      }

      // Do not await Supabase calls inside onAuthStateChange.
      void recordLoginHistory(activeSession);
    },
    []
  );

  useEffect(() => {
    mountedRef.current = true;

    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setRoleLoading(false);
      setAccountStatusLoading(false);

      return () => {
        mountedRef.current = false;
      };
    }

    let initialized = false;
    let latestAuthSession = null;
    let statusInterval = null;

    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;
        if (!mountedRef.current) return;

        const currentSession =
          latestAuthSession ?? data.session ?? null;

        const currentUser = currentSession?.user ?? null;

        setSession(currentSession);
        setUser(currentUser);

        currentUserIdRef.current = currentUser?.id ?? null;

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
          const statusResult = await enforceAccountStatus(
            currentUser.id
          );

          if (statusResult.allowed) {
            await fetchUserRole(currentUser.id);
          } else {
            setRole(null);
            setRoleSubject(null);
          }
        } else {
          setRole(null);
          setRoleSubject(null);
          setRoleLoading(false);
          setAccountStatus(null);
          setAccountStatusLoading(false);
        }
      } catch (error) {
        console.error(
          "SPL LEADX Auth Initialization Error:",
          error
        );

        if (mountedRef.current) {
          await supabase.auth.signOut();
          clearLocalAuth();
        }
      } finally {
        initialized = true;

        if (mountedRef.current) setLoading(false);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        if (!mountedRef.current) return;

        latestAuthSession = newSession ?? null;

        const currentSession = latestAuthSession;
        const currentUser = currentSession?.user ?? null;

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

          if (event === "SIGNED_IN") {
            handleSuccessfulSignIn(currentSession);
          }

          if (
            event === "SIGNED_IN" ||
            event === "TOKEN_REFRESHED" ||
            event === "USER_UPDATED"
          ) {
            setTimeout(() => {
              if (!mountedRef.current || currentUserIdRef.current !== currentUser.id) return;

              void (async () => {
                const statusResult =
                  await enforceAccountStatus(currentUser.id);

                if (statusResult.allowed && currentUserIdRef.current === currentUser.id) {
                  await fetchUserRole(currentUser.id);
                }
              })();
            }, 0);
          }
        } else {
          currentUserIdRef.current = null;
          roleRequestRef.current = null;
          statusRequestRef.current = null;

          setRole(null);
          setRoleSubject(null);
          setRoleLoading(false);
          setAccountStatus(null);
          setAccountStatusLoading(false);
        }

        if (initialized) setLoading(false);
      }
    );

    void initializeAuth();

    statusInterval = setInterval(async () => {
      const currentUserId = currentUserIdRef.current;

      if (!currentUserId || !mountedRef.current) return;

      await enforceAccountStatus(currentUserId);
    }, STATUS_CHECK_INTERVAL);

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();

      if (statusInterval) clearInterval(statusInterval);
    };
  }, [
    fetchUserRole,
    enforceAccountStatus,
    clearLocalAuth,
    handleSuccessfulSignIn,
  ]);

  const checkConfiguration = useCallback(() => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        configured: false,
        error: configurationError(),
      };
    }

    return { configured: true, error: null };
  }, []);

  // Registration using email OTP.
  const startRegistration = useCallback(
    async ({
      name,
      email,
      referralCode = "",
      agreedTerms = false,
    }) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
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
          ? window.crypto.randomUUID().replace(/-/g, "")
          : `${Date.now()}_Aa1!`
      }`;

      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: randomTempPassword,
          options: {
            emailRedirectTo: getRedirectUrl("/login"),
            data: {
              full_name: name.trim(),
              referral_code:
                referralCode.trim().toUpperCase() || null,
              agreed_terms: true,
              agreed_terms_at: new Date().toISOString(),
            },
          },
        });

        return { data, error };
      } catch (error) {
        return { data: null, error };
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
        return { data: null, error: config.error };
      }

      if (!name?.trim() || !email?.trim() || !password) {
        return {
          data: null,
          error: new Error("Please complete all required fields."),
        };
      }

      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            emailRedirectTo: getRedirectUrl("/login"),
            data: {
              full_name: name.trim(),
              phone: phone.trim() || null,
              referral_code:
                referralCode.trim().toUpperCase() || null,
              agreed_terms: true,
            },
          },
        });

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration]
  );

  // Verify 8-digit email OTP.
  const verifyEmailOtp = useCallback(
    async (email, token) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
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
        const { data, error } = await supabase.auth.verifyOtp({
          email: email.trim().toLowerCase(),
          token: cleanToken,
          type: "signup",
        });

        if (!error && data?.session) {
          setSession(data.session);

          const verifiedUser = data.user ?? data.session.user;

          setUser(verifiedUser);
          currentUserIdRef.current = verifiedUser?.id ?? null;

          if (verifiedUser?.id) {
            const statusResult = await enforceAccountStatus(
              verifiedUser.id
            );

            if (!statusResult.allowed) {
              return {
                data: null,
                error: statusResult.error,
              };
            }

            await fetchUserRole(verifiedUser.id);
            handleSuccessfulSignIn(data.session);
          }
        }

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [
      checkConfiguration,
      fetchUserRole,
      enforceAccountStatus,
      handleSuccessfulSignIn,
    ]
  );

  const resendVerificationEmail = useCallback(
    async (email) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      if (!email?.trim()) {
        return {
          data: null,
          error: new Error("Please enter your email address."),
        };
      }

      try {
        const { data, error } = await supabase.auth.resend({
          type: "signup",
          email: email.trim().toLowerCase(),
          options: {
            emailRedirectTo: getRedirectUrl("/login"),
          },
        });

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration]
  );

  // Email and password login.
  const login = useCallback(
    async (email, password) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      if (!email?.trim() || !password) {
        return {
          data: null,
          error: new Error("Email and password are required."),
        };
      }

      try {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
          });

        if (error) return { data, error };

        if (data?.user && data?.session) {
          setSession(data.session);
          setUser(data.user);
          currentUserIdRef.current = data.user.id;

          const statusResult = await enforceAccountStatus(
            data.user.id
          );

          if (!statusResult.allowed) {
            return {
              data: null,
              error: statusResult.error,
            };
          }

          const roleResult = await fetchUserRole(data.user.id);

          if (roleResult.error) {
            await supabase.auth.signOut();
            clearLocalAuth();

            return {
              data: null,
              error: new Error(
                "Unable to verify account permissions. Please try again."
              ),
            };
          }

          handleSuccessfulSignIn(data.session);
        }

        return { data, error: null };
      } catch (error) {
        return { data: null, error };
      }
    },
    [
      checkConfiguration,
      enforceAccountStatus,
      fetchUserRole,
      clearLocalAuth,
      handleSuccessfulSignIn,
    ]
  );

  // Google OAuth login.
  const loginWithGoogle = useCallback(async () => {
    const config = checkConfiguration();

    if (!config.configured) {
      return { data: null, error: config.error };
    }

    try {
      const { data, error } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: getRedirectUrl("/app"),
            queryParams: {
              access_type: "offline",
              prompt: "select_account",
            },
          },
        });

      return { data, error };
    } catch (error) {
      return { data: null, error };
    }
  }, [checkConfiguration]);

  // Set or update the six-digit PIN.
  const setSixDigitPin = useCallback(
    async (pin, targetEmail = "") => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      const cleanPin = String(pin || "").trim();

      if (!/^\d{6}$/.test(cleanPin)) {
        return {
          data: null,
          error: new Error("PIN must be exactly 6 digits."),
        };
      }

      const effectiveEmail = (
        targetEmail ||
        user?.email ||
        ""
      ).trim().toLowerCase();

      try {
        const pinHash = await hashSixDigitPin(
          cleanPin,
          "spl_leadx_pin_v1"
        );

        if (effectiveEmail) {
          savePinHashLocally(effectiveEmail, pinHash);
        }

        const { data, error } = await supabase.auth.updateUser({
          data: {
            pin_hash: pinHash,
            pin_set: true,
          },
        });

        if (!error && data?.user) {
          setUser(data.user);

          if (data.user.email) {
            savePinHashLocally(data.user.email, pinHash);
          }
        }

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration, user?.email]
  );

  // PIN login. PIN alone does not create a new auth session.
  const loginWithPin = useCallback(
    async (email, pin) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      const cleanEmail = String(email || "")
        .trim()
        .toLowerCase();

      const cleanPin = String(pin || "").trim();

      if (
        !cleanEmail ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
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
          error: new Error("Please enter your 6-digit PIN."),
        };
      }

      try {
        const enteredHash = await hashSixDigitPin(
          cleanPin,
          "spl_leadx_pin_v1"
        );

        const localHash = getLocalPinHash(cleanEmail);

        if (user?.email?.toLowerCase() === cleanEmail) {
          const metaHash =
            user?.user_metadata?.pin_hash || localHash;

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

          const statusResult = await enforceAccountStatus(user.id);

          if (!statusResult.allowed) {
            return { data: null, error: statusResult.error };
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
          data: null,
          error: new Error(
            "PIN alone cannot create a secure login session on this device. Please sign in with your password."
          ),
        };
      } catch (error) {
        return { data: null, error };
      }
    },
    [
      checkConfiguration,
      user,
      session,
      enforceAccountStatus,
    ]
  );

  // Send password reset email.
  const resetPassword = useCallback(
    async (email) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      if (!email?.trim()) {
        return {
          data: null,
          error: new Error("Please enter your email address."),
        };
      }

      try {
        const { data, error } =
          await supabase.auth.resetPasswordForEmail(
            email.trim().toLowerCase(),
            {
              redirectTo: getRedirectUrl("/reset-password"),
            }
          );

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration]
  );

  // Update password after reset.
  const updatePassword = useCallback(
    async (newPassword) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      if (!newPassword || newPassword.length < 8) {
        return {
          data: null,
          error: new Error(
            "Password must contain at least 8 characters."
          ),
        };
      }

      try {
        const { data, error } = await supabase.auth.updateUser({
          password: newPassword,
        });

        if (!error && data?.user) setUser(data.user);

        return { data, error };
      } catch (error) {
        return { data: null, error };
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
      const { error } = await supabase.auth.signOut();

      if (!error) clearLocalAuth();

      return { error };
    } catch (error) {
      return { error };
    }
  }, [checkConfiguration, clearLocalAuth]);

  const refreshSession = useCallback(async () => {
    const config = checkConfiguration();

    if (!config.configured) {
      return { data: null, error: config.error };
    }

    try {
      const { data, error } =
        await supabase.auth.refreshSession();

      if (error) return { data, error };

      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);

      if (data.session?.user) {
        currentUserIdRef.current = data.session.user.id;

        const statusResult = await enforceAccountStatus(
          data.session.user.id
        );

        if (!statusResult.allowed) {
          return {
            data: null,
            error: statusResult.error,
          };
        }

        await fetchUserRole(data.session.user.id, true);
      } else {
        clearLocalAuth();
      }

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }, [
    checkConfiguration,
    fetchUserRole,
    enforceAccountStatus,
    clearLocalAuth,
  ]);

  const refreshRole = useCallback(async () => {
    if (!user?.id) {
      setRole(null);
      setRoleSubject(null);
      return { role: null, error: null };
    }

    return fetchUserRole(user.id, true);
  }, [user?.id, fetchUserRole]);

  const value = {
    user,
    session,
    role: roleSubject === user?.id ? role : null,
    loading,
    roleLoading: roleLoading || Boolean(user?.id && roleSubject && roleSubject !== user.id),
    accountStatus,
    accountStatusLoading,

    isAdmin: Boolean(user?.id && roleSubject === user.id && (role === "admin" || role === "super_admin")),
    isAuthenticated: Boolean(session?.user),
    isEmailVerified: Boolean(user?.email_confirmed_at),
    isSupabaseConfigured,

    startRegistration,
    register,
    verifyEmailOtp,
    resendVerificationEmail,

    login,
    loginWithGoogle,
    loginWithPin,

    setSixDigitPin,
    logout,

    resetPassword,
    updatePassword,

    refreshSession,
    refreshRole,
    checkAccountStatus,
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
