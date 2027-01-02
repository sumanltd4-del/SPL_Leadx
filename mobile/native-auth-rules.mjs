export const NATIVE_AUTH_CALLBACK = "app.splleadx.android.nativepreview://auth/callback";
export const NATIVE_RESET_CALLBACK = "app.splleadx.android.nativepreview://auth/reset-password";
export function parseNativeCallback(raw) {
    if (typeof raw !== "string" || raw.length > 4096) return null;
    try {
        const u = new URL(raw);
        if (u.protocol !== "app.splleadx.android.nativepreview:" || u.host !== "auth" ||
            u.username || u.password || u.hash) return null;
        const route = u.pathname === "/callback" ? "/login" : u.pathname === "/reset-password" ? "/reset-password" : null;
        if (!route) return null;
        const all = u.searchParams.getAll("code");
        if (all.length > 1 || u.searchParams.has("access_token") || u.searchParams.has("refresh_token")) return null;
        const code = all[0];
        if (code && !/^[A-Za-z0-9_-]{10,1024}$/.test(code)) return null;
        if (!code && !u.searchParams.has("error") && !u.searchParams.has("error_code")) return null;
        return {route, code: code || null};
    } catch { return null; }
}
export function pendingAuthIsValid(pending, route, now) {
    return pending?.route === route && Number.isFinite(pending.started) && now >= pending.started &&
        now - pending.started <= (route === "/reset-password" ? 3600000 : 900000);
}
