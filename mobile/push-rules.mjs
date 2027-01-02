export const validPushId = value => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
// A remote payload can never open an arbitrary link or reveal another user's record.
export const pushInboxPath = value => validPushId(value) ? "/app/notifications" : null;
