import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";

// Mock the existing page's functions, following other SPL LEADX regression tests.
// No live Supabase requests or setting writes are made.
const source = readFileSync(new URL("../src/pages/AdminSettings.jsx", import.meta.url), "utf8");
const between = (start, end) => {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert(from >= 0 && to > from, "Expected settings source block");
  return source.slice(from, to);
};
const helpers = between("const DEFAULT_SETTINGS", "const SECTIONS")
  + between("const AUDIT_PAGE_SIZE", "export default function");
const context = {
  useCallback: (fn) => fn,
  auditRequestId: { current: 0 },
  supabase: {},
};
const installSetters = (ctx, names) => {
  for (const name of names) {
    const key = name[0].toLowerCase() + name.slice(1);
    ctx["set" + name] = (value) => {
      ctx[key] = typeof value === "function" ? value(ctx[key]) : value;
    };
  }
};
installSetters(context, ["Settings","OriginalSettings","Metadata","CheckedAt","Connected","Loading","Error","Audit","AuditLoading","AuditError","AuditTotal","AuditPage"]);
const { loadSettings, loadAudit, settingError, DEFAULT_SETTINGS, getDateStart, getDateEnd, csvCell } = runInNewContext(
  helpers
  + between("  const loadSettings =", "  useEffect(() =>")
  + ";({loadSettings,loadAudit,settingError,DEFAULT_SETTINGS,getDateStart,getDateEnd,csvCell})",
  context
);

const records = [
  { setting_key:"platform_name", setting_value:"SPL LEADX", is_editable:true, updated_at:"2026-12-09T00:00:00Z" },
  { setting_key:"maintenance_mode", setting_value:false, is_editable:true },
  { setting_key:"registration_enabled", setting_value:true, is_editable:false },
  { setting_key:"support_email", setting_value:123, is_editable:true },
  null,
  { setting_key:"unrecognized", setting_value:"ignored", is_editable:true },
];
context.supabase.rpc = async () => ({data:{settings:records,generated_at:"2026-12-30T00:00:00Z"}});
await loadSettings();
assert.equal(context.settings.platform_name,"SPL LEADX");
assert.equal(context.settings.maintenance_mode,false);
assert.equal(context.settings.registration_enabled,true);
assert.equal(context.metadata.registration_enabled.editable,false);
assert.equal(context.metadata.support_email,undefined);
assert.equal(context.metadata.unrecognized,undefined);
assert.equal(context.connected,true);
assert.equal(context.loading,false);
context.supabase.rpc = async () => ({data:{settings:[records[0],records[0]]}});
await loadSettings();
assert.equal(context.connected,false);
assert.match(context.error,/Duplicate setting/);
context.supabase.rpc = async () => ({error:{message:"Access denied"}});
await loadSettings();
assert.equal(context.connected,false);
assert.equal(context.error,"Access denied");
assert.equal(context.loading,false);

assert.equal(getDateStart("2026-12-30"),"2026-12-29T18:30:00.000Z");
assert.equal(getDateEnd("2026-12-30"),"2026-12-30T18:29:59.999Z");
assert.equal(getDateStart(""),null);
assert.equal(settingError(DEFAULT_SETTINGS[2],"invalid"),"Enter a valid email address.");
assert.equal(settingError(DEFAULT_SETTINGS[0],"  "),"Platform name cannot be empty.");
assert.equal(settingError(DEFAULT_SETTINGS[4],false),"");
assert.equal(csvCell("=1+1"),"\"'=1+1\"");
assert.equal(csvCell("normal,\"text\""),"\"normal,\"\"text\"\"\"");
assert.equal(csvCell("  @SUM(1)"),"\"'  @SUM(1)\"");

// A late history response must not replace the latest filter/page result.
const waits = [];
context.supabase.rpc = () => new Promise(resolve => waits.push(resolve));
const first = loadAudit(0);
const second = loadAudit(1);
waits[1]({data:{success:true,total:11,records:[{id:"new"}]}});
await second;
waits[0]({error:{message:"stale failure"}});
await first;
assert.equal(context.audit[0].id,"new");
assert.equal(context.auditPage,1);
assert.equal(context.auditError,"");
assert.equal(context.auditLoading,false);

const saveBlock = between("  const saveSettings =", "  const handleRefresh =");
function saveContext() {
  const ctx = {
    canSave:true, reviewing:true, saveLock:{current:false},
    changed:[{key:"platform_name"},{key:"maintenance_mode"}],
    changedCount:2, settings:{platform_name:"New Name",maintenance_mode:true},
    originalSettings:{platform_name:"Old Name",maintenance_mode:false},
    metadata:{platform_name:{editable:true},maintenance_mode:{editable:true}},
    reason:"Regression test only", connected:true, saving:false,
    showAudit:false, appliedAuditFilters:{}, loadAudit:async()=>{},
    loadSettings:async()=>ctx.settings, supabase:{},
  };
  installSetters(ctx,["Saving","Error","Success","OriginalSettings","Settings","Metadata","Reason","Connected","Reviewing"]);
  return ctx;
}
const savedContext=saveContext();
const writes=[];
let resolveWrite;
savedContext.supabase.rpc = (_,args) => {
  writes.push(args);
  if (writes.length===1) return new Promise(resolve => { resolveWrite=resolve; });
  return Promise.resolve({error:{message:"Denied update"}});
};
const {saveSettings}=runInNewContext(saveBlock+";({saveSettings})",savedContext);
const pending=saveSettings();
await saveSettings(); // duplicate click must not submit a second RPC
assert.equal(writes.length,1);
resolveWrite({data:{success:true,setting_key:"platform_name",new_value:"New Name"}});
await pending;
assert.equal(writes.length,2);
assert.equal(savedContext.originalSettings.platform_name,"New Name");
assert.equal(savedContext.originalSettings.maintenance_mode,false);
assert.equal(savedContext.settings.maintenance_mode,true);
assert.equal(savedContext.connected,false);
assert.match(savedContext.error,/1 of 2 updates confirmed/);
assert.equal(savedContext.saveLock.current,false);

const mismatch=saveContext();
mismatch.supabase.rpc=async()=>({data:{success:true,setting_key:"platform_name",new_value:"Different"}});
await runInNewContext(saveBlock+";saveSettings()",mismatch);
assert.equal(mismatch.originalSettings.platform_name,"Old Name");
assert.equal(mismatch.connected,false);
assert.match(mismatch.error,/0 of 2 updates confirmed/);

console.log("Admin Settings regression checks passed: RPC contract, malformed/duplicate or read-only fields, access failures, IST filters, CSV formulas, stale audit reads, duplicate save prevention, partial/mismatched responses.");
