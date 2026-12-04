
/**
 * SPL LEADX
 * Frontend permission helpers
 *
 * IMPORTANT:
 * These helpers control UI visibility only.
 * Real security must be enforced by Supabase RLS
 * and trusted server-side authorization.
 */

import { USER_ROLES } from "./constants";

export const PERMISSIONS = {
  VIEW_DASHBOARD: "view_dashboard",
  VIEW_CAMPAIGNS: "view_campaigns",
  SUBMIT_LEADS: "submit_leads",
  VIEW_WALLET: "view_wallet",
  REQUEST_WITHDRAWAL: "request_withdrawal",
  VIEW_REFERRALS: "view_referrals",
  VIEW_NOTIFICATIONS: "view_notifications",
  USE_SUPPORT: "use_support",
  EDIT_PROFILE: "edit_profile",

  MANAGE_CAMPAIGNS: "manage_campaigns",
  MANAGE_USERS: "manage_users",
  MANAGE_LEADS: "manage_leads",
  MANAGE_WALLET: "manage_wallet",
  MANAGE_WITHDRAWALS: "manage_withdrawals",
  MANAGE_SUPPORT: "manage_support",
  MANAGE_NOTIFICATIONS: "manage_notifications",
  VIEW_ANALYTICS: "view_analytics",
  MANAGE_SETTINGS: "manage_settings",
  VIEW_AUDIT_LOGS: "view_audit_logs",
  MANAGE_ADMINS: "manage_admins",
};

const USER_PERMISSIONS = [
  PERMISSIONS.VIEW_DASHBOARD,
  PERMISSIONS.VIEW_CAMPAIGNS,
  PERMISSIONS.SUBMIT_LEADS,
  PERMISSIONS.VIEW_WALLET,
  PERMISSIONS.REQUEST_WITHDRAWAL,
  PERMISSIONS.VIEW_REFERRALS,
  PERMISSIONS.VIEW_NOTIFICATIONS,
  PERMISSIONS.USE_SUPPORT,
  PERMISSIONS.EDIT_PROFILE,
];

const ADMIN_PERMISSIONS = [
  ...USER_PERMISSIONS,
  PERMISSIONS.MANAGE_CAMPAIGNS,
  PERMISSIONS.MANAGE_USERS,
  PERMISSIONS.MANAGE_LEADS,
  PERMISSIONS.MANAGE_WALLET,
  PERMISSIONS.MANAGE_WITHDRAWALS,
  PERMISSIONS.MANAGE_SUPPORT,
  PERMISSIONS.MANAGE_NOTIFICATIONS,
  PERMISSIONS.VIEW_ANALYTICS,
  PERMISSIONS.MANAGE_SETTINGS,
  PERMISSIONS.VIEW_AUDIT_LOGS,
];

const SUPER_ADMIN_PERMISSIONS = [
  ...ADMIN_PERMISSIONS,
  PERMISSIONS.MANAGE_ADMINS,
];

export const ROLE_PERMISSIONS = {
  [USER_ROLES.USER]: USER_PERMISSIONS,
  [USER_ROLES.ADMIN]: ADMIN_PERMISSIONS,
  [USER_ROLES.SUPER_ADMIN]: SUPER_ADMIN_PERMISSIONS,
};

/**
 * Get role from authenticated user metadata.
 * Never trust user-editable profile metadata for security.
 */
export function getUserRole(user) {
  const role = user?.app_metadata?.role;

  if (Object.values(USER_ROLES).includes(role)) {
    return role;
  }

  return USER_ROLES.USER;
}

/**
 * Check whether a role has a permission.
 */
export function hasPermission(role, permission) {
  const permissions = ROLE_PERMISSIONS[role] || USER_PERMISSIONS;

  return permissions.includes(permission);
}

/**
 * Check permissions for an authenticated user.
 */
export function userHasPermission(user, permission) {
  const role = getUserRole(user);

  return hasPermission(role, permission);
}

/**
 * Check whether the user is an admin.
 */
export function isAdmin(user) {
  const role = getUserRole(user);

  return (
    role === USER_ROLES.ADMIN ||
    role === USER_ROLES.SUPER_ADMIN
  );
}

/**
 * Check whether the user is a super admin.
 */
export function isSuperAdmin(user) {
  return getUserRole(user) === USER_ROLES.SUPER_ADMIN;
}

/**
 * Check whether a user can access an admin section.
 */
export function canAccessAdmin(user) {
  return isAdmin(user);
}
