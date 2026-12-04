
/**
 * SPL LEADX
 * Form validation helpers
 */

import { VALIDATION_LIMITS } from "./constants";

// Name validation
export function validateName(value) {
  const name = String(value || "").trim();

  if (!name) return "Name is required.";

  if (name.length < VALIDATION_LIMITS.nameMinLength) {
    return "Name must contain at least 2 characters.";
  }

  if (name.length > VALIDATION_LIMITS.nameMaxLength) {
    return "Name is too long.";
  }

  if (!/^[\p{L}\p{M} .'-]+$/u.test(name)) {
    return "Please enter a valid name.";
  }

  return null;
}

// Email validation
export function validateEmail(value) {
  const email = String(value || "").trim().toLowerCase();

  if (!email) return "Email address is required.";

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
  ) {
    return "Please enter a valid email address.";
  }

  return null;
}

// Indian mobile validation
export function validateMobile(value) {
  const mobile = String(value || "").replace(/\D/g, "");

  if (!mobile) return "Mobile number is required.";

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return "Enter a valid 10-digit Indian mobile number.";
  }

  return null;
}

// Password validation
export function validatePassword(value) {
  const password = String(value || "");

  if (!password) return "Password is required.";

  if (
    password.length < VALIDATION_LIMITS.passwordMinLength
  ) {
    return "Password must contain at least 8 characters.";
  }

  if (password.length > 72) {
    return "Password is too long.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Add at least one uppercase letter.";
  }

  if (!/[a-z]/.test(password)) {
    return "Add at least one lowercase letter.";
  }

  if (!/\d/.test(password)) {
    return "Add at least one number.";
  }

  return null;
}

// Confirm password validation
export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) {
    return "Please confirm your password.";
  }

  if (password !== confirmPassword) {
    return "Passwords do not match.";
  }

  return null;
}

// UPI ID validation
export function validateUPI(value) {
  const upi = String(value || "").trim();

  if (!upi) return "UPI ID is required.";

  if (!/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(upi)) {
    return "Please enter a valid UPI ID.";
  }

  return null;
}

// IFSC validation
export function validateIFSC(value) {
  const ifsc = String(value || "").trim().toUpperCase();

  if (!ifsc) return "IFSC code is required.";

  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
    return "Please enter a valid 11-character IFSC code.";
  }

  return null;
}

// Bank account number validation
export function validateBankAccount(value) {
  const account = String(value || "").replace(/\s/g, "");

  if (!account) return "Bank account number is required.";

  if (!/^\d{9,18}$/.test(account)) {
    return "Enter a valid bank account number.";
  }

  return null;
}

// Referral code validation
export function validateReferralCode(value) {
  const code = String(value || "").trim();

  if (!code) return null;

  if (!/^[A-Za-z0-9_-]{4,20}$/.test(code)) {
    return "Please enter a valid referral code.";
  }

  return null;
}

// Required field validation
export function validateRequired(value, label = "This field") {
  if (value === null || value === undefined || String(value).trim() === "") {
    return `${label} is required.`;
  }

  return null;
}

// Amount validation
export function validateAmount(value, minimum = 1, maximum = 100000) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "Enter a valid amount.";
  }

  if (amount < minimum) {
    return `Minimum amount is ₹${minimum}.`;
  }

  if (amount > maximum) {
    return `Maximum amount is ₹${maximum}.`;
  }

  return null;
}

// Registration form validation
export function validateRegistration(values = {}) {
  const errors = {};

  const nameError = validateName(values.fullName);
  const emailError = validateEmail(values.email);
  const mobileError = validateMobile(values.phone);
  const passwordError = validatePassword(values.password);
  const confirmError = validateConfirmPassword(
    values.password,
    values.confirmPassword
  );
  const referralError = validateReferralCode(values.referralCode);

  if (nameError) errors.fullName = nameError;
  if (emailError) errors.email = emailError;
  if (mobileError) errors.phone = mobileError;
  if (passwordError) errors.password = passwordError;
  if (confirmError) errors.confirmPassword = confirmError;
  if (referralError) errors.referralCode = referralError;

  if (!values.acceptTerms) {
    errors.acceptTerms = "Please accept the Terms and Conditions.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

// Login form validation
export function validateLogin(values = {}) {
  const errors = {};

  const emailError = validateEmail(values.email);

  if (emailError) errors.email = emailError;

  if (!values.password) {
    errors.password = "Password is required.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

// Withdrawal form validation
export function validateWithdrawal(values = {}) {
  const errors = {};

  const amountError = validateAmount(
    values.amount,
    values.minimumAmount || 100,
    values.maximumAmount || 100000
  );

  if (amountError) errors.amount = amountError;

  if (!values.method) {
    errors.method = "Please select a withdrawal method.";
  }

  if (values.method === "upi") {
    const upiError = validateUPI(values.upiId);
    if (upiError) errors.upiId = upiError;
  }

  if (values.method === "bank") {
    const accountError = validateBankAccount(values.accountNumber);
    const ifscError = validateIFSC(values.ifsc);

    if (accountError) errors.accountNumber = accountError;
    if (ifscError) errors.ifsc = ifscError;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
