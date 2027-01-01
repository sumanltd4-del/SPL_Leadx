// Supabase Auth email OTP length must match the hosted Auth provider configuration.
// Keep this separate from trusted-device PINs and authenticator codes.
export const EMAIL_OTP_LENGTH = 6;
export const isEmailOtp = value => typeof value === 'string' && value.length === EMAIL_OTP_LENGTH && /^[0-9]+$/.test(value);
export const normalizeEmailOtp = value => String(value ?? '').replace(/\D/g, '').slice(0, EMAIL_OTP_LENGTH);
