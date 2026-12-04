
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
  const [loading, setLoading] = useState(true);

  // Initialize authentication and restore saved session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const initializeAuth = async () => {
      try {
        const { data, error } =
          await supabase.auth.getSession();

        if (error) throw error;

        if (mounted) {
          setSession(data.session ?? null);
          setUser(data.session?.user ?? null);
        }
      } catch (error) {
        console.error("SPL LEADX Auth Error:", error);

        if (mounted) {
          setSession(null);
          setUser(null);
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

        setSession(newSession ?? null);
        setUser(newSession?.user ?? null);
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Check Supabase configuration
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

  // Register a new SPL LEADX account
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

  // Verify email using 6-digit signup OTP
  const verifyEmailOtp = useCallback(
    async (email, token) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      if (!email?.trim() || !/^\d{6}$/.test(token?.trim() || "")) {
        return {
          data: null,
          error: new Error("Please enter a valid 6-digit OTP."),
        };
      }

      try {
        const { data, error } =
          await supabase.auth.verifyOtp({
            email: email.trim().toLowerCase(),
            token: token.trim(),
            type: "signup",
          });

        if (!error && data?.session) {
          setSession(data.session);
          setUser(data.user ?? data.session.user);
        }

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration]
  );

  // Resend email verification OTP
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

  // Login using email and password
  const login = useCallback(
    async (email, password) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      try {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
          });

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration]
  );

  // Send password recovery email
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

  // Update password after recovery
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

  // Logout current account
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
      }

      return { error };
    } catch (error) {
      return { error };
    }
  }, [checkConfiguration]);

  // Refresh authentication session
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
      }

      return { data, error };
    } catch (error) {
      return { data: null, error };
    }
  }, [checkConfiguration]);

  const value = {
    user,
    session,
    loading,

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
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Access authentication from any component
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
