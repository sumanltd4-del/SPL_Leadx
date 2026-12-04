
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load existing login session and listen for authentication changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (mounted) {
          setSession(data.session);
          setUser(data.session?.user ?? null);
        }
      } catch (error) {
        console.error("Auth initialization error:", error);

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
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
        setUser(newSession?.user ?? null);
        setLoading(false);
      }
    });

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
        error: new Error(
          "Authentication is not configured. Please connect Supabase first."
        ),
      };
    }

    return { configured: true, error: null };
  }, []);

  // Register a new account using email and password
  const register = useCallback(
    async ({ name, email, password, phone, referralCode }) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: name.trim(),
              phone: phone.trim(),
              referral_code: referralCode?.trim() || null,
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

  // Login with email and password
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
              redirectTo: `${window.location.origin}/reset-password`,
            }
          );

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration]
  );

  // Update password for an authenticated recovery session
  const updatePassword = useCallback(
    async (newPassword) => {
      const config = checkConfiguration();

      if (!config.configured) {
        return { data: null, error: config.error };
      }

      try {
        const { data, error } = await supabase.auth.updateUser({
          password: newPassword,
        });

        return { data, error };
      } catch (error) {
        return { data: null, error };
      }
    },
    [checkConfiguration]
  );

  // Logout current user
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

  // Refresh current session
  const refreshSession = useCallback(async () => {
    const config = checkConfiguration();

    if (!config.configured) {
      return { data: null, error: config.error };
    }

    try {
      const { data, error } = await supabase.auth.refreshSession();

      if (!error) {
        setSession(data.session);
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
    isSupabaseConfigured,
    register,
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

// Access authentication functions from any component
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
