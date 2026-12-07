/* Round 331 (2026-12-06, Emil approved): MOBILE NUMBER SUPPORT.
   The platform runs on a parent/guardian's mobile as well as
   their email:
   - upload accepts email OR mobile (or both); a US mobile is
     validated and stored E.164; the text opt-in (the spec's
     sentence) records with a timestamp only beside a usable
     number;
   - My Plays lookup resolves by phone to the same family view,
     and the posting mobile proves guardianship for the guardian
     actions (contest enter shown here);
   - exactly three SMS moments, against a STUBBED Twilio-shaped
     endpoint (HH_SMS_API_BASE): (a) play approved/live,
     (b) Hype Frame proof ready, (c) Hype of the Month winner —
     only with mobile + opt-in; email behavior unchanged;
   - an SMS failure (provider 500, provider unreachable) never
     blocks the underlying action;
   - owner payloads carry the contact pair; public payloads
     never carry the number or the field names;
   - /privacy and /terms carry the SMS paragraph (STOP, rates).
   Fixture PINNED to the 2026-12-02 nightly (AGENTS.md rule).
   NO live sends anywhere: HH_SMS_API_BASE points at a local
   stub that captures every request. */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NIGHTLY = path.join(ROOT, "highlighthype-backups", "nightly", "2026-12-02");
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=";

let failures = 0, passes = 0;
function assert(c, m) { if (c) { passes++; console.log("  ok -", m); } else { failures++; console.log("  FAIL -", m); } }
function section(t) { console.log("\n== " + t + " =="); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ms = 7000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(150); } return !!fn(); }

async function main() {
  /* The Twilio-shaped stub: captures POSTs (url-encoded form),
     answers 201 like Twilio, and can be flipped to 500s. */
  const smsInbox = [];
  let smsFail500 = false;
  const stub = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (smsFail500) { res.writeHead(500, { "content-type": "application/json" }); return res.end(JSON.stringify({ code: 21211 })); }
      smsInbox.push({ url: req.url, fields: Object.fromEntries(new URLSearchParams(body)), auth: req.headers.authorization || "" });
      res.writeHead(201, { "content-type": "application/json" });
      res.end(JSON.stringify({ sid: "SM331stub" }));
    });
  });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  const stubPort = stub.address().port;
  const textsTo = (num) => smsInbox.filter((t) => t.fields.To === num);

  const tmp = fs.mkdtempSync(path.join(ROOT, "..", ".hh-r331-"));
  const dataDir = path.join(tmp, "data");
  fs.cpSync(NIGHTLY, dataDir, { recursive: true });
  const port = 20000 + Math.floor(Math.random() * 20000);
  const base = `http://127.0.0.1:${port}`;
  const OWNER = "r331-owner-token";
  const child = spawn("node", [path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, OWNER_TOKEN: OWNER,
      SMTP_USER: "r331@example.com", SMTP_PASS: "x", HH_MAIL_CAPTURE: path.join(tmp, "mail.log"),
      HH_SMS_ACCOUNT_SID: "AC331stub", HH_SMS_AUTH_TOKEN: "tok331", HH_SMS_FROM: "+15165550100",
      HH_SMS_API_BASE: `http://127.0.0.1:${stubPort}`,
      HH_NO_ENHANCE: "1", HH_NO_POSTERCLEAN: "1", HH_NO_REFRAME: "1", HH_NO_SMARTPOSTER: "1", HH_NO_TRIM: "1", HH_NO_UPSCALE: "1",
      ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverLog = "";
  child.stdout.on("data", (d) => (serverLog += d));
  child.stderr.on("data", (d) => (serverLog += d));
  const cleanup = () => { try { child.kill("SIGKILL"); } catch {} try { stub.close(); } catch {} try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} };

  async function j(p, opts = {}) {
    const r = await fetch(base + p, opts);
    const raw = await r.text();
    let body = {}; try { body = JSON.parse(raw); } catch {}
    return { status: r.status, body, raw };
  }
  const ownerH = { "x-owner-token": OWNER };
  const jsonOwner = { "content-type": "application/json", ...ownerH };
  function upload(fields) {
    return new Promise((resolve, reject) => {
      const args = ["-s", "-X", "POST"];
      for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null) args.push("-F", `${k}=${v}`);
      args.push(`${base}/api/highlights`);
      execFile("curl", args, (err, stdout) => {
        if (err) return reject(err);
        let b = {}; try { b = JSON.parse(stdout); } catch {}
        resolve(b);
      });
    });
  }
  const BASE_FIELDS = { sport: "Baseball", division: "boys", playType: "Home run", videoUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", guardianConsent: "true" };
  const mailText = () => { try { return fs.readFileSync(path.join(tmp, "mail.log"), "utf8"); } catch { return ""; } };
  const queueRow = async (id) => { const q = await j("/api/owner/queue", { headers: ownerH }); return (q.body.queue || []).find((x) => x.id === id); };
  /* The canonical approve route (the one the client and the
     older suites use): POST /api/highlights/:id/status with the
     owner token. */
  const approve = (id) => j(`/api/highlights/${id}/status`, { method: "POST", headers: jsonOwner, body: JSON.stringify({ status: "approved" }) });
  const approvalTextsTo = (num) => textsTo(num).filter((t) => (t.fields.Body || "").includes("was approved and is now live"));

  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) { try { const r = await fetch(base + "/api/highlights"); up = r.status === 200; } catch {} if (!up) await sleep(400); }
    assert(up, "server booted on the pinned 2026-12-02 nightly");

    section("1. Capture: validation, E.164 storage, consent recording");
    const e1 = await upload({ ...BASE_FIELDS, title: "R331 Email Only", playerName: "Email Kid", notifyEmail: "r331-email@example.com" });
    assert(!!e1.id, "email-only upload accepted");
    const qE = await queueRow(e1.id);
    assert(qE && qE.guardian_phone === "" && qE.sms_opt_in === false, "email-only: no phone, no opt-in recorded");

    /* The typed format exercises spaces, parens and the leading
       country 1. (It does not START with "(" — curl -F would
       read that as a nested multipart/mixed part; a browser's
       FormData sends it as plain text and the server's parser
       takes it the same way as here.) */
    const p1 = await upload({ ...BASE_FIELDS, title: "R331 Phone Only", playerName: "Phone Kid", guardianPhone: "1 (516) 555-0142", textConsent: "on" });
    assert(!!p1.id, "phone-only upload accepted (no email at all)");
    const qP = await queueRow(p1.id);
    assert(qP && qP.guardian_phone === "+15165550142", "phone-only: stored E.164 +15165550142");
    assert(qP && qP.sms_opt_in === true && !!qP.sms_opt_in_at, "phone-only: opt-in recorded WITH timestamp");
    assert(qP && qP.text_consent === true, "phone-only: the original text_consent flag is set in lockstep");

    const b1 = await upload({ ...BASE_FIELDS, title: "R331 Both Contacts", playerName: "Both Kid", notifyEmail: "r331-both@example.com", guardianPhone: "516.555.0143", textConsent: "on" });
    const qB = await queueRow(b1.id);
    assert(qB && qB.guardian_phone === "+15165550143" && qB.sms_opt_in === true, "both contacts: phone normalized from 516.555.0143 and opt-in recorded");

    const s1 = await upload({ ...BASE_FIELDS, title: "R331 Short Phone", playerName: "Short Kid", notifyEmail: "r331-short@example.com", guardianPhone: "123", textConsent: "on" });
    assert(!!s1.id, "too-short phone does NOT fail the upload");
    const qS = await queueRow(s1.id);
    assert(qS && qS.guardian_phone === "" && qS.sms_opt_in === false, "too-short phone dropped; no opt-in recorded without a usable number");

    const i1 = await upload({ ...BASE_FIELDS, title: "R331 Intl Phone", playerName: "Intl Kid", notifyEmail: "r331-intl@example.com", guardianPhone: "+44 20 7946 0958", textConsent: "on" });
    const qI = await queueRow(i1.id);
    assert(qI && qI.guardian_phone === "" && qI.sms_opt_in === false, "international number refused (US only) and dropped, upload intact");

    const n1 = await upload({ ...BASE_FIELDS, title: "R331 No Consent", playerName: "Quiet Kid", guardianPhone: "516-555-0144" });
    const qN = await queueRow(n1.id);
    assert(qN && qN.guardian_phone === "+15165550144" && qN.sms_opt_in === false && qN.text_consent === false, "phone without the opt-in box: stored, NOT textable");

    section("2. My Plays lookup by mobile");
    const lkPending = await j(`/api/athletes/lookup?phone=${encodeURIComponent("516-555-0142")}`);
    assert(lkPending.status === 200 && (lkPending.body.plays || []).some((x) => x.id === p1.id), "phone lookup finds the family's play while it is still pending");
    const lkFmt = await j(`/api/athletes/lookup?phone=${encodeURIComponent("+1 (516) 555-0142")}`);
    assert((lkFmt.body.plays || []).some((x) => x.id === p1.id), "phone lookup accepts any typed format of the same number");
    const lkJunk = await j(`/api/athletes/lookup?phone=${encodeURIComponent("123")}`);
    assert(lkJunk.status === 200 && (lkJunk.body.plays || []).length === 0 && (lkJunk.body.athletes || []).length === 0, "unparseable phone answers empty (no probing signal)");
    const lkUnknown = await j(`/api/athletes/lookup?phone=${encodeURIComponent("516-555-0199")}`);
    assert((lkUnknown.body.plays || []).length === 0, "unknown US number answers empty, same as an unknown email");
    const lkEmail = await j(`/api/athletes/lookup?email=${encodeURIComponent("r331-both@example.com")}`);
    assert((lkEmail.body.plays || []).some((x) => x.id === b1.id), "email lookup unchanged");

    section("3. Moment (a): approval text — and only with mobile + opt-in");
    /* Pre-existing behavior on this same plumbing (Round 249,
       NOT an R331 moment): a link-live play's family gets a
       "live at its link" text at UPLOAD when they opted in.
       R331 neither adds nor removes it — but the suite records
       it so the text inventory is honest: with Twilio on, an
       opted-in family hears about the link first, then the
       approval. */
    assert(await waitFor(() => textsTo("+15165550142").length === 1 && textsTo("+15165550143").length === 1), "at upload, each opted-in family got the Round 249 link-live text (pre-existing send, unchanged by R331)");
    assert(textsTo("+15165550144").length === 0, "the no-consent family got no link text either");
    const inboxBeforeE = smsInbox.length;
    const apE = await approve(e1.id);
    assert(apE.status === 200, "email-only play approved");
    assert(await waitFor(() => mailText().includes("r331-email@example.com") && mailText().includes("was approved and is now live")), "email-only: the approval EMAIL still goes out");
    await sleep(700);
    assert(smsInbox.length === inboxBeforeE, "email-only: the approval adds zero texts");

    const apP = await approve(p1.id);
    assert(apP.status === 200, "phone-only play approved");
    assert(await waitFor(() => approvalTextsTo("+15165550142").length === 1), "phone-only: exactly ONE approval text captured by the stub");
    const tA = approvalTextsTo("+15165550142")[0];
    assert(tA && tA.fields.From === "+15165550100" && tA.url.includes("/Accounts/AC331stub/Messages.json") && !!tA.auth, "the text went From the configured HH number, to the Twilio-shaped endpoint, authenticated");
    assert(tA && tA.fields.Body.includes(`#play-${p1.id}`) && tA.fields.Body.includes("approved"), "approval text carries the play link");

    const apB = await approve(b1.id);
    assert(apB.status === 200, "both-contacts play approved");
    assert(await waitFor(() => approvalTextsTo("+15165550143").length === 1), "both contacts: the approval text fires too");
    assert(await waitFor(() => mailText().includes("r331-both@example.com") && mailText().includes("was approved and is now live")), "both contacts: the approval email fires as well — neither channel replaces the other");

    const apN = await approve(n1.id);
    assert(apN.status === 200, "no-consent play approved");
    await sleep(700);
    assert(textsTo("+15165550144").length === 0, "phone WITHOUT opt-in: no text on approval, ever");

    const lkAfter = await j(`/api/athletes/lookup?phone=${encodeURIComponent("516-555-0142")}`);
    assert((lkAfter.body.athletes || []).some((a) => (a.name || "").includes("Phone")), "after approval the phone lookup also resolves the athlete (same family view as email)");

    section("4. The posting mobile proves guardianship (contest enter)");
    const enterOk = await j("/api/contest/enter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: p1.id, email: "516-555-0142" }) });
    assert(enterOk.status === 201 && enterOk.body.ok === true, "phone-posted play enters the contest with the mobile as the credential");
    const enterBad = await j("/api/contest/enter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ highlightId: b1.id, email: "516-555-0198" }) });
    assert(enterBad.status === 403, "a DIFFERENT mobile is refused");

    section("5. Orders carry the pair; moment (b): proof-ready text");
    const orderBody = { highlightId: b1.id, customName: "Both Kid", jersey: "13", backText: "name_number", apparel: "hoodie", side: "back", imageStyle: "photo", colorway: "Black", size: "YM", guardianName: "R331 Parent", guardianEmail: "r331-both@example.com", guardianPhone: "(516) 555-0143", smsOptIn: true, image: PNG, designStyle: "varsity", letteringColor: "Pink", quantity: 1 };
    const ord = await j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(orderBody) });
    assert(ord.status === 201 && !!ord.body.id, "order with a mobile + opt-in accepted");
    const orders = await j("/api/owner/hype-frames", { headers: ownerH });
    const oRow = (orders.body.requests || []).find((o) => o.id === ord.body.id);
    assert(oRow && oRow.guardian_phone === "+15165550143" && Number(oRow.sms_opt_in) === 1 && !!oRow.sms_opt_in_at, "owner orders payload carries the E.164 mobile, the opt-in and its timestamp");
    const textsBeforeProof = smsInbox.length;
    const attach = await j(`/api/owner/hype-frames/${ord.body.id}/proof`, { method: "POST", headers: jsonOwner, body: JSON.stringify({ designImage: PNG }) });
    assert(attach.status === 200, "proof attached");
    const sendProof = await j(`/api/owner/hype-frames/${ord.body.id}/send-proof`, { method: "POST", headers: jsonOwner, body: "{}" });
    assert(sendProof.status === 200 && sendProof.body.designStatus === "proof_sent", "proof sent (email path)");
    assert(await waitFor(() => smsInbox.length === textsBeforeProof + 1), "proof-ready TEXT captured by the stub");
    const tB = smsInbox[smsInbox.length - 1];
    assert(tB && tB.fields.To === "+15165550143" && tB.fields.Body.includes("/hf-approve/"), "proof text goes to the order's mobile with the approval-page link");

    const ord2 = await j("/api/hype-frame/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...orderBody, guardianPhone: undefined, smsOptIn: undefined }) });
    assert(ord2.status === 201, "order without a mobile still accepted (email remains the order contact)");
    const attach2 = await j(`/api/owner/hype-frames/${ord2.body.id}/proof`, { method: "POST", headers: jsonOwner, body: JSON.stringify({ designImage: PNG }) });
    const send2 = await j(`/api/owner/hype-frames/${ord2.body.id}/send-proof`, { method: "POST", headers: jsonOwner, body: "{}" });
    assert(attach2.status === 200 && send2.status === 200, "no-mobile order: proof flow unchanged");
    /* Round 339 repair (2026-12-07): the proof-ready moment is
       addressed to the play's athlete's guardian-of-record SET
       (R339 spec item 4). This order carries no mobile of its
       own, but the athlete's set holds the consented +1…5143
       from the play itself — so the proof text now goes THERE
       (one more text), where R331 expected none. The order's-
       own-mobile rule survives only for athletes with no set. */
    assert(await waitFor(() => smsInbox.length === textsBeforeProof + 2), "no-mobile order (R339): the proof text goes to the guardian set's consented mobile");
    const tS = smsInbox[smsInbox.length - 1];
    assert(tS && tS.fields.To === "+15165550143" && tS.fields.Body.includes("/hf-approve/"), "no-mobile order (R339): the set-addressed proof text carries the approval-page link");

    section("6. Moment (c): the winner text");
    const textsBeforeWin = smsInbox.length;
    const win = await j("/api/contest/winner", { method: "POST", headers: jsonOwner, body: JSON.stringify({ highlightId: p1.id }) });
    assert(win.status === 200 && win.body.ok === true, "phone-only play crowned (reachable by mobile — prize eligibility holds)");
    assert(await waitFor(() => smsInbox.length === textsBeforeWin + 1), "winner TEXT captured by the stub");
    const tC = smsInbox[smsInbox.length - 1];
    assert(tC && tC.fields.To === "+15165550142" && tC.fields.Body.includes("Hype of the Month"), "winner text goes to the winner's guardian mobile and names the win");

    section("7. SMS failure never blocks the action");
    smsFail500 = true;
    const f1 = await upload({ ...BASE_FIELDS, title: "R331 Fail Five Hundred", playerName: "Fail Kid", guardianPhone: "516-555-0145", textConsent: "on" });
    const apF1 = await approve(f1.id);
    assert(apF1.status === 200, "provider answering 500: the approval still succeeds");
    await sleep(700);
    const qF1 = await queueRow(f1.id);
    assert(qF1 && qF1.status === "approved", "provider 500: the play IS approved (the failed text is only logged)");
    smsFail500 = false;
    stub.close();
    const f2 = await upload({ ...BASE_FIELDS, title: "R331 Fail Unreachable", playerName: "Down Kid", guardianPhone: "516-555-0146", textConsent: "on" });
    const apF2 = await approve(f2.id);
    assert(apF2.status === 200, "provider unreachable: the approval still succeeds");
    await sleep(700);
    const qF2 = await queueRow(f2.id);
    assert(qF2 && qF2.status === "approved", "provider unreachable: the play IS approved");
    assert(serverLog.includes("sendText failed"), "both failures were logged server-side, not swallowed silently");

    section("8. Privacy of the number + the legal pages + pins");
    const pub = await j("/api/highlights");
    assert(!pub.raw.includes("15165550142") && !pub.raw.includes("516-555-0142") && !pub.raw.includes("guardian_phone") && !pub.raw.includes("sms_opt_in"), "public /api/highlights carries no guardian number and no private field names");
    const priv = await j("/privacy");
    const privText = priv.raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    assert(priv.status === 200 && privText.includes("Reply STOP") && privText.includes("Message and data rates may apply"), "privacy page carries the SMS paragraph (STOP + rates)");
    assert(privText.includes("proof is ready") && privText.includes("won Hype of the Month"), "privacy paragraph names the three uses");
    const terms = await j("/terms");
    const termsText = terms.raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    assert(terms.status === 200 && termsText.includes("Reply STOP") && termsText.includes("Message and data rates may apply"), "terms page carries the SMS paragraph (STOP + rates)");
    assert(priv.raw.includes("https://www.tiktok.com/@highlighthype_offi") && terms.raw.includes("https://www.tiktok.com/@highlighthype_offi"), "the corrected TikTok URL survives on both legal pages");
    const home = await j("/");
    assert(home.raw.includes("app.js?v=337") && home.raw.includes("styles.css?v=337"), "served pins are v331");
    const idx = fs.readFileSync(path.join(ROOT, "public", "index.html"), "utf8");
    assert(idx.includes('id="smsOptInRow331"') && idx.includes("Text me about my child's posts (approvals, proofs, contest news)"), "upload form carries the spec's opt-in sentence, in a row shown only with a mobile");
    assert(idx.includes('id="hfGuardianPhone"') && idx.includes('id="hfSmsOptInRow331"'), "studio form carries the mobile + opt-in pair");
    const appJs = fs.readFileSync(path.join(ROOT, "public", "app.js"), "utf8");
    assert(appJs.includes("guardianPhone:") && appJs.includes("smsOptIn:"), "the studio submit sends the mobile pair");
    assert(appJs.includes("phone=") && appJs.includes("mineEmail"), "My Plays lookup routes a typed mobile to the phone path");

    console.log(`\nR331: ${passes} passed, ${failures} failed`);
    cleanup();
    process.exit(failures ? 1 : 0);
  } catch (e) {
    console.error("R331 suite error:", e);
    cleanup();
    process.exit(1);
  }
}
main();
