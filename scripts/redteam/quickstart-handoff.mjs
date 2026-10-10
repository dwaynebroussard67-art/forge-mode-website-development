/* Probe: PR #34 /quickstart four-tap flow -> /builder hand-off.
 * Plays a real customer: picks a look, types details, previews, follows the
 * "Forge it" link, and checks whether the AUTO-GENERATED preview contains the
 * business the customer typed (the PR claims it does). */
import { buildBundle, bootAt, settle, tick } from "./harness.mjs";

const bundle = await buildBundle();
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -- " + detail : ""}`);
};

const { window, errors } = await bootAt(bundle, "/quickstart");
const doc = window.document;
await settle(800);
const main = () => doc.querySelector("#main");
const mainText = () => (main()?.textContent || "").replace(/\s+/g, " ");
const btnByText = (needle) =>
  Array.from(doc.querySelectorAll("button, a")).find((el) =>
    (el.textContent || "").replace(/\s+/g, " ").toLowerCase().includes(needle.toLowerCase()),
  );
const fieldByLabel = (needle) => {
  for (const label of Array.from(doc.querySelectorAll("label"))) {
    const t = (label.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!t.startsWith(needle.toLowerCase())) continue;
    const el = label.querySelector("input, textarea");
    if (el) return el;
  }
  return null;
};
const nativeSetter = (el) => {
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  return Object.getOwnPropertyDescriptor(proto, "value").set;
};
const type = async (el, value) => {
  el.focus();
  nativeSetter(el).call(el, value);
  el.dispatchEvent(new window.Event("input", { bubbles: true }));
  el.dispatchEvent(new window.Event("change", { bubbles: true }));
  await tick(30);
};
const click = async (el) => {
  if (!el) throw new Error("click target missing");
  el.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  await tick(60);
  await settle(200);
};

// Step 1: look
check("step 1 renders a 'Pick your look' grid", mainText().includes("Pick your look"));
const picks = Array.from(doc.querySelectorAll("#main button img")).map((i) => i.getAttribute("alt"));
check("step 1 shows 8 popular looks", picks.length === 8, `got ${picks.length}: ${picks.join(" | ")}`);
await click(btnByText("Next — add my details"));

// Step 2: details
const BIZ = "Ray's Tire & Alignment";
const nameField = fieldByLabel("business name");
const phoneField = fieldByLabel("phone");
check("step 2 has a business name field", !!nameField);
if (nameField) await type(nameField, BIZ);
if (phoneField) await type(phoneField, "(337) 555-0199");
await click(btnByText("See my site"));

// Step 3: preview
check("step 3 preview shows the typed business name", mainText().includes("Ray's Tire & Alignment"), mainText().slice(0, 160));
const forgeLink = Array.from(doc.querySelectorAll('a[href^="/builder"]'))[0];
const href = forgeLink?.getAttribute("href") || "";
check("step 3 'Forge it' links to /builder with quickstart=1", href.includes("quickstart=1"), href.slice(0, 200));
check("hand-off URL carries the business name", href.includes("name=Ray's") || href.includes("name=Ray%27s"), href.slice(0, 300));

// Follow the hand-off like the browser would (pushState + popstate, as in smoke.mjs)
window.history.pushState({}, "", href);
window.dispatchEvent(new window.PopStateEvent("popstate", { state: {} }));
await settle(3000);

const brief = fieldByLabel("business name");
check("builder brief is pre-filled with the business name", !!brief && brief.value === BIZ, `value="${brief?.value ?? "<missing>"}"`);
const frame = doc.querySelector("iframe");
check("builder auto-generates a preview iframe", !!frame);
const srcdoc = frame?.getAttribute("srcdoc") || frame?.srcdoc || "";
check(
  "AUTO-GENERATED preview contains the business the customer typed",
  srcdoc.includes("Ray") && srcdoc.includes("Tire"),
  `srcdoc has ${srcdoc.length} chars; title="${(srcdoc.match(/<title>([^<]*)<\/title>/) || [])[1] ?? ""}"; h1="${(srcdoc.match(/<h1[^>]*>([^<]*)<\/h1>/) || [])[1] ?? ""}"`,
);
const phoneInPreview = srcdoc.includes("555-0199");
check("AUTO-GENERATED preview contains the phone the customer typed", phoneInPreview);

console.log("\nconsole/runtime errors captured:", errors.length);
for (const e of errors.slice(0, 5)) console.log("  -", e.slice(0, 200));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(0);
