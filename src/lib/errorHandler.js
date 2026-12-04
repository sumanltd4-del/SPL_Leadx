
/**
 * SPL LEADX
 * Centralized error handling
 */

const ERROR_MESSAGES = {
  invalid_credentials: "Email or password is incorrect.",
  user_already_exists: "An account with this email already exists.",
  email_not_confirmed: "Please verify your email before logging in.",
  invalid_email: "Please enter a valid email address.",
  weak_password: "Please choose a stronger password.",
  over_email_send_rate_limit: "Too many email requests. Please try again later.",
  insufficient_balance: "Your wallet balance is insufficient.",
  network_error: "Connection problem. Please check your internet.",
  unauthorized: "You are not authorized to perform this action.",
  forbidden: "You do not have permission to access this resource.",
  not_found: "The requested information could not be found.",
  duplicate: "This information already exists.",
  timeout: "The request took too long. Please try again.",
};

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;

  const code = String(error.code || "").toLowerCase();
  const message = String(error.message || "").toLowerCase();

  if (ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code];
  }

  if (
    message.includes("invalid login credentials") ||
    message.includes("invalid credentials")
  ) {
    return ERROR_MESSAGES.invalid_credentials;
  }

  if (
    message.includes("already registered") ||
    message.includes("already exists")
  ) {
    return ERROR_MESSAGES.user_already_exists;
  }

  if (
    message.includes("email not confirmed") ||
    message.includes("email_not_confirmed")
  ) {
    return ERROR_MESSAGES.email_not_confirmed;
  }

  if (message.includes("weak password")) {
    return ERROR_MESSAGES.weak_password;
  }

  if (
    message.includes("network") ||
    message.includes("failed to fetch")
  ) {
    return ERROR_MESSAGES.network_error;
  }

  if (message.includes("timeout")) {
    return ERROR_MESSAGES.timeout;
  }

  if (
    error.status === 401 ||
    code === "unauthorized"
  ) {
    return ERROR_MESSAGES.unauthorized;
  }

  if (
    error.status === 403 ||
    code === "forbidden"
  ) {
    return ERROR_MESSAGES.forbidden;
  }

  if (
    error.status === 404 ||
    code === "not_found"
  ) {
    return ERROR_MESSAGES.not_found;
  }

  // Do not expose raw database or server errors to users.
  return fallback;
}

export function createAppError(message, code = "APP_ERROR") {
  const error = new Error(message);

  error.code = code;
  error.name = "SPLLeadxError";

  return error;
}

export function logError(error, context = "Application") {
  if (import.meta.env.DEV) {
    console.error(`[SPL LEADX] ${context}:`, error);
  }

  // Production error reporting can be integrated later.
}

export async function handleAsyncError(
  callback,
  fallback = "Something went wrong. Please try again.",
  context = "Application"
) {
  try {
    const result = await callback();

    return {
      success: true,
      data: result,
      error: null,
    };
  } catch (error) {
    logError(error, context);

    return {
      success: false,
      data: null,
      error: getErrorMessage(error, fallback),
    };
  }
}

export function isNetworkError(error) {
  if (!error) return false;

  const message = String(error.message || "").toLowerCase();

  return (
    message.includes("network") ||
    message.includes("failed to fetch") ||
    message.includes("connection")
  );
}
