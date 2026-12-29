// Hosts are paired. Callers cannot supply an arbitrary URL or callback.
function endpoints(mode) {
  if (mode === "sandbox") return ["https://sandbox.cashfree.com", "https://forms-test.cashfree.com"];
  if (mode === "production") return ["https://api.cashfree.com", "https://forms.cashfree.com"];
  throw Error("Unknown environment");
}

export async function requestForm(mode, {client, secret, id, start, phone, template}) {
  const [host] = endpoints(mode);
  if (!client || !secret || !/^SPL[a-f0-9]{32}$/.test(id)) throw Error("Invalid configuration");
  if (start && (!template || !/^[6-9][0-9]{9}$/.test(phone))) throw Error("Invalid form input");
  return fetch(host + "/verification/form" +
    (start ? "" : "?verificationID=" + encodeURIComponent(id)), {
    method: start ? "POST" : "GET", redirect: "error", signal: AbortSignal.timeout(12000),
    headers: { "x-client-id": client, "x-client-secret": secret, "Content-Type":"application/json" },
    body: start ? JSON.stringify({phone,template_name:template,verification_id:id}) : undefined,
  });
}

export function readResult(result, id, mode) {
  const [, forms] = endpoints(mode);
  if (!result || result.verification_id !== id) throw Error("Reference mismatch");
  const pan = (result.verification_details || []).filter(d => d.type === "PANDETAILS_VERIFICATION");
  const verified = pan.length === 1 && pan[0].status === "SUCCESS" && Number.isSafeInteger(pan[0].reference_id) && pan[0].reference_id > 0;
  const closed = ["EXPIRED","FAILED","REJECTED"].includes(result.form_status);
  if (pan.length > 1 || (closed && verified)) throw Error("Conflicting response");
  if (verified) return { status: "verified" };
  if (closed || (pan.length === 1 && pan[0].status === "FAILED")) return { status: "rejected" };
  if (!result.form_link) return { status: "pending" };
  const link = new URL(result.form_link);
  if (link.origin !== forms || link.username || link.password ||
      !/^\/verification\/[a-zA-Z0-9_-]+$/.test(link.pathname)) throw Error("Invalid destination");
  return { status: "pending", link: link.href };
}

