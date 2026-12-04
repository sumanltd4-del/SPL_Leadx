
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  supabase,
  isSupabaseConfigured,
} from "../lib/supabase";

const AuthContext = createContext(null);

const getRedirectUrl = (path = "") => {
  if (typeof window === "undefined") return undefined;
  return `${window.location.origin}${path}`;
};

const configurationError = () =>
  new Error(
    "SPL LEADX authentication is not configured yet. Supabase setup is required."
  );

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(true);

  // Fetch the authenticated user's role from Supabase.
  const fetchUserRole = useCallback(async (userId) => {
    if (!isSupabaseConfigured || !supabase || !userId) {
      setRole(null);
      setRoleLoading(false);
      return { role: null, error: null };
    }

    setRoleLoading(true);

    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      if (error) throw error;

      const userRole = data?.role || "user";
      setRole(userRole);
      setRoleLoading(false);

      return { role: userRole, error: null };
    } catch (error) {
      console.error("SPL LEADX Role Verification Error:", error);
      setRole(null);
      setRoleLoading(false);

      return { role: null, error };
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setRoleLoading(false);
      return;
    }

    let mounted = true;

    const initializeAuth = async () => {
      try {
        const { data, error } =
          await supabase.auth.getSession();

        if (error) throw error;

        if (!mounted) return;

        const currentSession = data.session ?? null;
        const currentUser = currentSession?.user ?? null;

        setSession(currentSession);
        setUser(currentUser);

        if (currentUser) {
          await fetchUserRole(currentUser.id);
        } else {
          setRole(null);
          setRoleLoading(false);
        }
      } catch (error) {
        console.error("SPL LEADX Auth Error:", error);

        if (mounted) {
          setSession(null);
          setUser(null);
          setRole(null);
          setRoleLoading(false);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!mounted) return;

        const currentSession = newSession ?? null;
        const currentUser = currentSession?.user ?? null;

        setSession(currentSession);
        setUser(currentUser);

        if (currentUser) {
          void fetchUserRole(currentUser.id);
        } else {
          setRole(null);
          setRoleLoading(false);
        }

        setLoading(false);
      }
    );

    return () => {
      mounted = false;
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

  const register = useCallback(
    async ({
      name,
      email,
      password,
      phone,
      referralCode = "",
    }) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      if (
        !name?.trim() ||
        !email?.trim() ||
        !password ||
        !phone?.trim()
      ) {
        return {
          data: null,
          error: new Error("Please complete all required fields."),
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
                phone: phone.trim(),
                referral_code:
                  referralCode.trim().toUpperCase() || null,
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

  // Verify email using 8-digit signup OTP.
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
          error: new Error("Please enter a valid 8-digit OTP."),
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
          setUser(data.user ?? data.session.user);
          await fetchUserRole(
            (data.user ?? data.session.user).id
          );
        }

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration, fetchUserRole]
  );

  // Resend email verification OTP.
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
        return { data: null, error };
      }
    },
    [checkConfiguration]
  );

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

        if (!error && data?.user) {
          await fetchUserRole(data.user.id);
        }

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration, fetchUserRole]
  );

  const resetPassword = useCallback(
    async (email) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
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
        const { data, error } =
          await supabase.auth.updateUser({
            password: newPassword,
          });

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

      if (!error) {
        setSession(null);
        setUser(null);
        setRole(null);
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
      return { data: null, error: config.error };
    }

    try {
      const { data, error } =
        await supabase.auth.refreshSession();

      if (!error) {
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);

        if (data.session?.user) {
          await fetchUserRole(data.session.user.id);
        } else {
          setRole(null);
        }
      }

      return { data, error };
    } catch (error) {
      return { data: null, error };
    }
  }, [checkConfiguration, fetchUserRole]);

  const refreshRole = useCallback(async () => {
    if (!user?.id) {
      setRole(null);
      return { role: null, error: null };
    }

    return fetchUserRole(user.id);
  }, [user, fetchUserRole]);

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
    register,
    verifyEmailOtp,
    resendVerificationEmail,
    login,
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
