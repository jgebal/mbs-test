// Smoke test for the staff editor: starts the local Decap CMS backend (decap-server)
// and checks that it can list the events and read one of them. Run: npm run check:cms
import { spawn } from "node:child_process";
const srv = spawn(process.execPath, ["node_modules/decap-server/dist/index.js"], { env: { ...process.env, PORT: "8081", GIT_REPO_DIRECTORY: process.cwd() }, stdio: "pipe" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = true;
try {
  let res;
  for (let i = 0; i < 30; i++) { try { res = await fetch("http://127.0.0.1:8081/api/v1", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "entriesByFolder", params: { branch: "main", folder: "src/events", extension: "md", depth: 1 } }) }); break; } catch { await wait(300); } }
  const list = await res.json();
  const n = Array.isArray(list) ? list.length : 0;
  console.log(`[${n >= 4 ? "PASS" : "FAIL"}] CMS backend lists ${n} events`); if (n < 4) ok = false;
  const one = list.find((e) => e.file.path.endsWith("traditional-tantra-retreat-2027.md"));
  const okRead = one && /title: Traditional Tantra Retreat Cyprus/.test(one.data);
  console.log(`[${okRead ? "PASS" : "FAIL"}] CMS backend reads an event file`); if (!okRead) ok = false;
} catch (e) { console.log("[FAIL] " + e.message); ok = false; }
srv.kill();
process.exit(ok ? 0 : 1);
