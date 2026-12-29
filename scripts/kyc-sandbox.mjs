// Local only. No Supabase client, production credentials or user records.
import { randomUUID } from "node:crypto";
import { requestForm, readResult } from "../supabase/functions/kyc-cashfree/provider.mjs";
const { SPL_CF_TEST_CLIENT_ID: client, SPL_CF_TEST_SECRET: secret,
  SPL_CF_TEST_PAN_TEMPLATE: template, SPL_CF_TEST_PHONE: phone } = process.env;
const [action, reference] = process.argv.slice(2);
const start = action === "start";
if (!client || !secret || (start ? (!template || !phone || reference !== undefined)
    : action !== "status" || !/^SPL[a-f0-9]{32}$/.test(reference))) {
  console.error("Missing test configuration or invalid arguments. See docs/kyc-sandbox.md");
  process.exitCode = 2;
} else {
  const id = start ? "SPL" + randomUUID().replaceAll("-","") : reference;
  console.log("Sandbox reference", id);
  try {
    const response = await requestForm("sandbox", {client, secret, id, start, phone, template});
    if (!response.ok) {
      console.error("Sandbox HTTP status", response.status);
      process.exitCode = 1;
    } else {
      const result = readResult(await response.json(), id, "sandbox");
      console.log("Sandbox PAN status", result.status);
      if (result.link && process.stdout.isTTY && process.env.SPL_CF_SHOW_TEST_LINK === "yes")
        console.log(result.link);
    }
  } catch {
    console.error("Unconfirmed sandbox response. Retry status with the same reference.");
    process.exitCode = 1;
  }
}
