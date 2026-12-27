/* The arcade in the secret dev room: spot the line with the bug. */
import { h, px, btn } from "./dom.js";
import { bus, progress, save } from "../core/state.js";

const ROUNDS = [
  { t: "The last item prints undefined.", code: ["const items = [\"rice\", \"mango\", \"kape\"];", "for (let i = 0; i <= items.length; i++) {", "  console.log(items[i]);", "}"], bug: 1, why: "Indexes stop at length - 1, so the test must be i < items.length." },
  { t: "The gate is always open.", code: ["let isOwner = false;", "if (isOwner = true) {", "  openVault();", "}"], bug: 1, why: "One = assigns. Comparing needs ===, or simply if (isOwner)." },
  { t: "Someone could read every record.", code: ["$id = $request->input('id');", "$rows = DB::select(\"SELECT * FROM users WHERE id = $id\");", "return response()->json($rows);"], bug: 1, why: "User input is glued into SQL. Bind it: WHERE id = ? with [$id]." },
  { t: "The page renders before the data exists.", code: ["async function load() {", "  const res = await fetch(\"/api/posts\");", "  const posts = res.json();", "  render(posts);", "}"], bug: 2, why: "res.json() returns a promise too, so it needs its own await." },
  { t: "Every click adds one more handler.", code: ["function openMenu() {", "  menu.hidden = false;", "  document.addEventListener(\"keydown\", onKey);", "}", "function closeMenu() {", "  menu.hidden = true;", "}"], bug: 2, why: "The listener is added on open but never removed on close." },
];
export function puzzlePanel(app) {
  const box = h("div.puz"); let r = 0, miss = 0;
  const show = () => {
    const q = ROUNDS[r]; let done = false; const note = h("p.puz__note", { role: "status" });
    const lines = q.code.map((c, i) => h("button", { type: "button", on: { click: (e) => { if (done) return; if (i !== q.bug) { miss++; app.audio.play("wrong"); e.currentTarget.classList.add("is-no"); note.textContent = "That line is fine. Look again."; return; } done = true; app.audio.play("badge"); e.currentTarget.classList.add("is-yes"); note.textContent = q.why; box.append(btn(r < ROUNDS.length - 1 ? "Next bug" : "Finish", () => { r++; if (r < ROUNDS.length) show(); else end(); }, { cls: "btn--main" })); box.lastChild.focus(); } } }, h("i", {}, String(i + 1)), h("code", {}, c)));
    box.replaceChildren(h("p.puz__q", {}, h("small", {}, `Bug ${r + 1} of ${ROUNDS.length}`), q.t), h("div.puz__code", {}, lines), note);
  };
  const end = () => { const score = Math.max(0, 100 - miss * 10), best = Math.max(progress.best, score); progress.best = best; save(); bus.emit("egg", "debugger"); box.replaceChildren(h("p.puz__q", {}, h("small", {}, "All tests passing"), `Score ${score}. Best ${best}.`), btn("Play again", () => { r = miss = 0; show(); }, { cls: "btn--main" })); };
  show(); return { where: "Secret dev room", kids: [h("div.panel__head", {}, px("Debug arcade", "h2"), h("p.sub", {}, "Click the line with the bug.")), box] };
}
