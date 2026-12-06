// Follow-up test (2026-11-03): guardian mobile + text opt-in at upload.
// Run: node test-text-consent.js
// Starts the server on a scratch DATA_DIR with NO Twilio env vars and
// exercises: capture + consent storage, public stripping, owner-only
// visibility, prize eligibility (email OR guardian phone — since
// Round 9 (2026-11-05) a phone on file is enough on its own; text
// consent governs only whether we may TEXT it), invalid
// phone handling, and the inert SMS no-op log line on winner marking.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hh-text-test-"));
const PORT = 3457;
const base = `http://localhost:${PORT}`;
const env = { ...process.env, PORT: String(PORT), DATA_DIR: tmp };
delete env.TWILIO_ACCOUNT_SID; delete env.TWILIO_AUTH_TOKEN; delete env.TWILIO_FROM;
const child = spawn(process.execPath, ["server.js"], { cwd: new URL(".", import.meta.url).pathname, env, stdio: "pipe" });
let serverLog = "";
child.stdout.on("data", (d) => { serverLog += d.toString(); });
child.stderr.on("data", (d) => { serverLog += d.toString(); });
const assert = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const j = async (p, opts = {}) => { const r = await fetch(base + p, opts); const text = await r.text(); let body = {}; try { body = JSON.parse(text); } catch {} return { status: r.status, body, raw: text }; };
const post = (p, payload, tok) => j(p, { method: "POST", headers: { "content-type": "application/json", ...(tok ? { "x-owner-token": tok } : {}) }, body: JSON.stringify(payload) });
const upload = (payload) => post("/api/highlights", { sport: "baseball", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", guardianConsent: "true", ...payload });
const approve = (id, tok) => post(`/api/highlights/${id}/status`, { status: "approved" }, tok);
try {
  for (let i = 0; i < 50; i++) { try { await fetch(base + "/api/health"); break; } catch { await wait(200); } }
  let h = await j("/api/health"); assert(h.body.ok, "health endpoint");

  let claim = await post("/api/owner/claim", {}); assert(claim.body.token, "owner claim returns token");
  const tok = claim.body.token;

  // --- Play A: guardian phone + consent, NO email ---
  const PHONE_A = "516-555-0142";
  let a = await upload({ title: "Play A", playerName: "Sam Carter", team: "Plainview Hawks", guardianPhone: PHONE_A, textConsent: "on" });
  assert(a.status === 201 && a.body.status === "pending", "A: upload with phone+consent starts pending");
  const idA = a.body.id;

  // Owner queue: forbidden without token, shows phone + consent with token
  let q0 = await j("/api/owner/queue"); assert(q0.status === 403 && !q0.raw.includes(PHONE_A), "owner queue requires token and leaks no phone anonymously");
  let q = await j("/api/owner/queue", { headers: { "x-owner-token": tok } });
  const qA = q.body.queue.find((x) => x.id === idA);
  assert(qA && qA.guardian_phone === "+15165550142", "A: owner queue shows guardian phone (owner only) — Round 331: stored E.164 (input was 516-555-0142)");
  assert(qA && qA.text_consent === true, "A: owner queue shows text_consent = true");
  assert(qA && qA.guardian_email === "", "A: guardian email empty as expected");

  await approve(idA, tok);

  // Public board: present, but phone stripped everywhere
  let pub = await j("/api/highlights");
  assert(pub.body.highlights.length === 1, "A: approved play is public");
  assert(!pub.raw.includes(PHONE_A) && !pub.raw.includes("5165550142") && !pub.raw.includes("guardian_phone") && !pub.raw.includes("text_consent"), "A: public /api/highlights contains NO phone or private field names");
  const pubA = pub.body.highlights[0];
  assert(pubA.hasGuardianText === true && pubA.hasGuardianEmail === false, "A: public booleans — hasGuardianText true, hasGuardianEmail false");

  // Athlete collection: same stripping
  let coll = await j(`/api/highlights?athlete_id=${encodeURIComponent(pubA.athlete_id)}`);
  assert(coll.body.highlights.length === 1 && coll.body.highlights[0].id === idA, "A: athlete collection returns the play");
  assert(!coll.raw.includes(PHONE_A) && !coll.raw.includes("guardian_phone"), "A: athlete collection contains NO phone");

  // Contest: prize-eligible via consented phone alone. Round 121:
  // entry is gated to the posting guardian's EMAIL (or the owner) —
  // a phone-only play has no email to prove with, so the owner path
  // enters it here; eligibility computation is what's under test.
  let eA = await post("/api/contest/enter", { highlightId: idA }, tok); assert(eA.body.ok, "A: contest enter succeeds (owner path)");
  let contest = await j("/api/contest");
  assert(!contest.raw.includes(PHONE_A) && !contest.raw.includes("guardian_phone"), "contest response contains NO phone");
  assert(contest.body.entries.find((x) => x.id === idA)?.prizeEligible === true, "A: prizeEligible TRUE with consented phone and no email");

  // --- Play B: phone WITHOUT consent, no email → stored for owner, NOT textable,
  //     but prize-ELIGIBLE since Round 9 (the phone alone reaches the guardian;
  //     consent gates texting only, and B must never receive a text) ---
  const PHONE_B = "516-555-9999";
  let b = await upload({ title: "Play B", playerName: "Jo Lee", team: "Plainview Hawks", guardianPhone: PHONE_B });
  const idB = b.body.id;
  await approve(idB, tok);
  await post("/api/contest/enter", { highlightId: idB }, tok);
  q = await j("/api/owner/queue", { headers: { "x-owner-token": tok } });
  const qB = q.body.queue.find((x) => x.id === idB);
  assert(qB.guardian_phone === "+15165559999" && qB.text_consent === false, "B: owner sees phone with text_consent = false (not textable) — Round 331: stored E.164 (input was 516-555-9999)");
  contest = await j("/api/contest");
  assert(contest.body.entries.find((x) => x.id === idB)?.prizeEligible === true, "B: prizeEligible TRUE since Round 9 — a guardian phone on file is enough, consent or not");
  pub = await j("/api/highlights");
  assert(!pub.raw.includes(PHONE_B), "B: public board contains NO phone");
  const pubB = pub.body.highlights.find((x) => x.id === idB);
  assert(pubB && pubB.hasGuardianPhone === true && pubB.hasGuardianText === false, "B: public booleans — hasGuardianPhone true, hasGuardianText false (phone yes, texting no)");

  // --- Play C: neither phone nor email → not eligible (rule not weakened) ---
  let c = await upload({ title: "Play C", playerName: "Pat Kim" });
  const idC = c.body.id;
  await approve(idC, tok);
  await post("/api/contest/enter", { highlightId: idC }, tok);
  contest = await j("/api/contest");
  assert(contest.body.entries.find((x) => x.id === idC)?.prizeEligible === false, "C: prizeEligible FALSE with no guardian contact at all");

  // --- Play D: email only → eligible (existing rule preserved) ---
  let d = await upload({ title: "Play D", playerName: "Rue Fox", notifyEmail: "parent@example.com" });
  const idD = d.body.id;
  await approve(idD, tok);
  await post("/api/contest/enter", { highlightId: idD, email: "parent@example.com" });
  contest = await j("/api/contest");
  assert(contest.body.entries.find((x) => x.id === idD)?.prizeEligible === true, "D: prizeEligible TRUE with guardian email only");
  assert(!contest.raw.includes("parent@example.com"), "D: contest response contains NO guardian email");

  // --- Play E: garbage phone + consent → phone dropped, not textable ---
  let e = await upload({ title: "Play E", playerName: "Mel Ray", guardianPhone: "123", textConsent: "on" });
  const idE = e.body.id;
  q = await j("/api/owner/queue", { headers: { "x-owner-token": tok } });
  const qE = q.body.queue.find((x) => x.id === idE);
  assert(qE.guardian_phone === "", "E: too-short phone is dropped at capture");
  await approve(idE, tok);
  pub = await j("/api/highlights");
  assert(pub.body.highlights.find((x) => x.id === idE)?.hasGuardianText === false, "E: hasGuardianText false after phone dropped");

  // --- Winner marking: A (consented phone) → no warning + inert SMS log; C → warning ---
  serverLog = "";
  let winA = await post("/api/contest/winner", { highlightId: idA }, tok);
  assert(winA.body.ok && winA.body.warning === "", "winner A: no contact warning (consented phone reaches guardian)");
  await wait(400);
  assert(serverLog.includes("[sms] SMS not configured (HH_SMS_*/TWILIO_* unset)"), "winner A: SMS path is INERT without SMS env — log line proves no text was sent (Round 331 log wording)");
  let winC = await post("/api/contest/winner", { highlightId: idC }, tok);
  assert(winC.body.ok && /cannot be contacted/.test(winC.body.warning || ""), "winner C: warning fires when no guardian contact exists");

  // --- Winner B (Round 9): phone without consent → NO warning (eligible),
  //     but also NO text attempt — consent still gates texting ---
  serverLog = "";
  let winB = await post("/api/contest/winner", { highlightId: idB }, tok);
  assert(winB.body.ok && winB.body.warning === "", "winner B: no contact warning — phone-only is prize-eligible since Round 9");
  await wait(400);
  assert(!serverLog.includes("[sms]"), "winner B: NO text is attempted without consent (eligibility widened, texting rules unchanged)");

  // --- Upload Assist labels (Round 99): the browser's AI result rides
  //     the upload as an UNTRUSTED label — stored, shown owner-only in
  //     the queue, never public, and it never changes the status. ---
  let uF = await upload({ title: "Play F", playerName: "Sam Carter", ai: JSON.stringify({ sport: "baseball", division: "boys", title: "Sam's highlight", story: "", gate: "play", confidence: 0.9, reason: "" }) });
  assert(uF.status === 201 && uF.body.status === "pending", "F: upload with AI assist labels starts pending");
  let qF = await j("/api/owner/queue", { headers: { "x-owner-token": tok } });
  const rowF = qF.body.queue.find((x) => x.id === uF.body.id);
  assert(rowF && rowF.ai && rowF.ai.sport === "baseball" && rowF.ai.gate === "play", "F: owner queue carries the AI first pass (owner only)");
  let pubF = await j("/api/highlights");
  assert(!JSON.stringify(pubF.body).includes('"ai"') && !JSON.stringify(pubF.body).includes("ai_json"), "F: AI labels never appear in the public API");
  let uG = await upload({ title: "Play G", playerName: "Sam Carter", ai: JSON.stringify({ sport: null, division: null, title: "", story: "", gate: "override", confidence: 0.97, reason: "looks like a screen recording" }) });
  assert(uG.status === 201 && uG.body.status === "pending", "G: gate-override upload still starts pending (the AI never approves or rejects)");
  let qG = await j("/api/owner/queue", { headers: { "x-owner-token": tok } });
  const rowG = qG.body.queue.find((x) => x.id === uG.body.id);
  assert(rowG && rowG.ai && rowG.ai.gate === "override", "G: owner queue shows the gate override");

  console.log("\nALL TEXT-OPT-IN TESTS PASSED");
} finally {
  child.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
}
