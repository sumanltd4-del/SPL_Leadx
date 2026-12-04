
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load notifications for the currently authenticated user
  const fetchNotifications = useCallback(async () => {
    if (
      !isSupabaseConfigured ||
      !supabase ||
      !isAuthenticated ||
      !user?.id
    ) {
      setNotifications([]);
      return { data: [], error: null };
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (fetchError) throw fetchError;

      setNotifications(data || []);

      return { data: data || [], error: null };
    } catch (err) {
      console.error("Notification fetch error:", err);
      setError(err.message || "Unable to load notifications.");

      return { data: [], error: err };
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.id]);

  // Load notifications when user session changes
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setNotifications([]);
      setError(null);
      setLoading(false);
      return;
    }

    fetchNotifications();
  }, [isAuthenticated, user?.id, fetchNotifications]);

  // Mark one notification as read
  const markAsRead = useCallback(
    async (notificationId) => {
      if (!supabase || !user?.id) {
        return { error: new Error("User session unavailable.") };
      }

      try {
        const { data, error } = await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("id", notificationId)
          .eq("user_id", user.id)
          .select()
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setNotifications((previous) =>
            previous.map((notification) =>
              notification.id === notificationId
                ? { ...notification, is_read: true }
                : notification
            )
          );
        }

        return { data, error: null };
      } catch (error) {
        console.error("Mark notification read error:", error);
        return { error };
      }
    },
    [user?.id]
  );

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    if (!supabase || !user?.id) {
      return { error: new Error("User session unavailable.") };
    }

    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", user.id)
        .eq("is_read", false);

      if (error) throw error;

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );

      return { error: null };
    } catch (error) {
      console.error("Mark all notifications read error:", error);
      return { error };
    }
  }, [user?.id]);

  // Count unread notifications
  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  const value = {
    notifications,
    loading,
    error,
    unreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

// Use notifications anywhere inside the provider
export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider."
    );
  }

  return context;
}

export default NotificationContext;
