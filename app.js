const DEF = {
    expense: [["🍔", "Food"], ["🚌", "Transport"], ["🛒", "Groceries"], ["🧾", "Bills"], ["🎬", "Entertainment"], ["🛍️", "Shopping"], ["💊", "Health"], ["📚", "Education"], ["🏠", "Rent"], ["🧩", "Other"]],
    income: [["💼", "Salary"], ["💸", "Freelance"], ["🎁", "Gift"], ["📈", "Investment"], ["🧩", "Other"]]
};
const $ = id => document.getElementById(id);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
let tx = load("paisa-tx", []), cats = load("paisa-cats", DEF), set = load("paisa-set", { budget: 0, oc: 0, ou: 0 });
let view = "home", filter = "all", q = "", catF = "", ctype = "expense", editId = null;
const saveAll = () => { store("paisa-tx", tx); store("paisa-cats", cats); store("paisa-set", set) };
const inr = n => (n < 0 ? "-" : "") + "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) };
const icon = (t, c) => ((cats[t] || []).find(x => x[1] === c) || ["🧩"])[0];
const sg = t => t.type === "income" ? t.amount : -t.amount;
const sum = (a, f) => a.reduce((s, t) => s + f(t), 0);
function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 1800) }
$("month").value = today().slice(0, 7);

/* navigation */
function go(v) { view = v;["home", "tx", "cat"].forEach(x => $("v-" + x).hidden = x !== v); document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.v === v)); window.scrollTo(0, 0); render() }
document.querySelectorAll("nav button").forEach(b => b.onclick = () => { if (b.dataset.v === "tx") catF = ""; go(b.dataset.v) });
$("seeall").onclick = e => { e.preventDefault(); catF = ""; go("tx") };
function shift(n) { const [y, m] = $("month").value.split("-").map(Number), d = new Date(y, m - 1 + n, 1); $("month").value = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); render() }
$("prev").onclick = () => shift(-1); $("next").onclick = () => shift(1); $("month").onchange = render;
$("q").oninput = e => { q = e.target.value.toLowerCase(); render() };

/* transaction dialog */
function fillCats(sel) { const t = document.querySelector("input[name=type]:checked").value; $("cat").innerHTML = cats[t].map(c => `<option>${esc(c[1])}</option>`).join(""); if (sel) $("cat").value = sel }
document.querySelectorAll("input[name=type]").forEach(r => r.onchange = () => fillCats());
$("add").onclick = () => { editId = null; $("f").reset(); $("f").date.value = today(); $("dtitle").textContent = "Add transaction"; $("del").hidden = true; fillCats(); $("dlg").showModal() };
function edit(t) {
    editId = t.id; const f = $("f"); f.reset(); f.type.value = t.type; f.method.value = t.method; f.amount.value = t.amount; f.date.value = t.date; f.note.value = t.note || "";
    $("dtitle").textContent = "Edit transaction"; $("del").hidden = false; fillCats(); if (![...$("cat").options].some(o => o.value === t.cat)) $("cat").add(new Option(t.cat)); $("cat").value = t.cat; $("dlg").showModal()
}
$("cancel").onclick = () => $("dlg").close();
$("del").onclick = () => { if (confirm("Delete this transaction?")) { tx = tx.filter(x => x.id !== editId); saveAll(); $("dlg").close(); render(); toast("Deleted") } };
$("f").onsubmit = e => {
    e.preventDefault(); const f = e.target;
    const o = { type: f.type.value, amount: parseFloat(f.amount.value), method: f.method.value, cat: f.cat.value, date: f.date.value, note: f.note.value.trim() };
    if (editId) tx = tx.map(x => x.id === editId ? { ...x, ...o } : x); else tx.push({ id: Date.now(), ...o });
    saveAll(); $("dlg").close(); if (o.date.slice(0, 7) !== $("month").value) $("month").value = o.date.slice(0, 7); render(); toast(editId ? "Updated" : "Saved")
};

/* settings */
$("gear").onclick = () => { const f = $("sf"); f.budget.value = set.budget || 0; f.oc.value = set.oc || 0; f.ou.value = set.ou || 0; $("sdlg").showModal() };
$("sclose").onclick = () => $("sdlg").close();
$("sf").onsubmit = e => { e.preventDefault(); const f = e.target; set = { budget: +f.budget.value || 0, oc: +f.oc.value || 0, ou: +f.ou.value || 0 }; saveAll(); $("sdlg").close(); render(); toast("Settings saved") };
$("csv").onclick = () => {
    const rows = [["Date", "Type", "Amount", "Method", "Category", "Note"], ...tx.map(t => [t.date, t.type, t.amount, t.method, t.cat, t.note || ""])];
    const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "paisa-transactions.csv"; a.click()
};
$("wipe").onclick = () => { if (confirm("Delete ALL transactions and settings? This cannot be undone.")) { tx = []; set = { budget: 0, oc: 0, ou: 0 }; cats = JSON.parse(JSON.stringify(DEF)); saveAll(); $("sdlg").close(); render(); toast("Data cleared") } };

/* categories */
document.querySelectorAll("input[name=ct]").forEach(r => r.onchange = () => { ctype = r.value; render() });
$("addcat").onsubmit = e => {
    e.preventDefault(); const n = $("cname").value.trim(), em = $("cemoji").value.trim() || "🏷️";
    if (cats[ctype].some(c => c[1].toLowerCase() === n.toLowerCase())) return toast("Category already exists");
    cats[ctype].unshift([em, n]); saveAll(); $("cname").value = ""; render(); toast("Category added")
};

/* rendering */
function row(t) {
    const d = document.createElement("div"); d.className = "tx";
    d.innerHTML = `<div class="ico">${esc(icon(t.type, t.cat))}</div><div class="m"><div>${esc(t.note || t.cat)}</div><small>${esc(t.cat)} · ${t.method === "upi" ? "📱 UPI" : "💵 Cash"} · ${new Date(t.date + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</small></div><div class="a ${t.type === "income" ? "inc" : "exp"}">${t.type === "income" ? "+" : "−"}${inr(t.amount)}</div>`;
    d.onclick = () => edit(t); return d
}
function fillList(el, arr, msg) { el.innerHTML = ""; if (!arr.length) el.innerHTML = `<div class="empty">${msg}</div>`; arr.forEach(t => el.appendChild(row(t))) }
function render() {
    const m = $("month").value, all = tx.filter(t => !m || t.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    const inc = sum(all.filter(t => t.type === "income"), t => t.amount), exp = sum(all.filter(t => t.type === "expense"), t => t.amount);
    const ex = all.filter(t => t.type === "expense");
    if (view === "home") {
        $("inc").textContent = inr(inc); $("exp").textContent = inr(exp); $("bal").textContent = inr(inc - exp);
        $("cash").textContent = inr((set.oc || 0) + sum(tx.filter(t => t.method === "cash"), sg));
        $("upi").textContent = inr((set.ou || 0) + sum(tx.filter(t => t.method === "upi"), sg));
        const b = set.budget;
        $("budget").hidden = false;
        if (b > 0) { const p = exp / b * 100; $("budget").innerHTML = `<small style="color:var(--mut)">Monthly budget</small><div class="bar ${p > 100 ? "over" : "ok"}"><div class="r"><b>${inr(exp)} <small style="font-weight:400;color:var(--mut)">of ${inr(b)}</small></b><span>${p > 100 ? inr(exp - b) + " over" : inr(b - exp) + " left"}</span></div><div class="t"><i style="width:${Math.min(p, 100)}%"></i></div></div>` }
        else $("budget").innerHTML = `<small style="color:var(--mut)">Set a monthly budget and opening balances in ⚙️ Settings.</small>`;
        const by = {}; ex.forEach(t => by[t.cat] = (by[t.cat] || 0) + t.amount);
        const ent = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5);
        $("top").innerHTML = ent.length ? ent.map(([c, v]) => `<div class="bar"><div class="r"><span>${esc(icon("expense", c))} ${esc(c)}</span><span>${inr(v)} · ${(v / exp * 100).toFixed(0)}%</span></div><div class="t"><i style="width:${v / exp * 100}%"></i></div></div>`).join("") : '<div class="empty">No expenses this month</div>';
        fillList($("recent"), all.slice(0, 5), "No transactions yet. Tap “＋ Add”.")
    }
    if (view === "tx") {
        $("filters").innerHTML = [["all", "All"], ["upi", "📱 UPI"], ["cash", "💵 Cash"], ["income", "Income"], ["expense", "Expense"]].map(([k, l]) => `<button class="chip${filter === k ? " on" : ""}" data-k="${k}">${l}</button>`).join("");
        document.querySelectorAll(".chip").forEach(b => b.onclick = () => { filter = b.dataset.k; render() });
        $("catNote").hidden = !catF; if (catF) { $("catNote").innerHTML = `<span>Category: <b>${esc(catF)}</b></span><button id="clr">Clear</button>`; $("clr").onclick = () => { catF = ""; render() } }
        const v = all.filter(t => (filter === "all" || t.method === filter || t.type === filter) && (!catF || t.cat === catF) && (!q || (t.note + " " + t.cat).toLowerCase().includes(q)));
        fillList($("list"), v, "No matching transactions.");
        if (v.length) { const s = document.createElement("div"); s.className = "empty"; s.textContent = `${v.length} transaction${v.length > 1 ? "s" : ""} · net ${inr(sum(v, sg))}`; $("list").appendChild(s) }
    }
    if (view === "cat") {
        const mine = all.filter(t => t.type === ctype), L = $("catlist"); L.innerHTML = "";
        const names = [...new Set([...cats[ctype].map(c => c[1]), ...mine.map(t => t.cat)])];
        const tot = sum(mine, t => t.amount);
        names.map(n => { const a = mine.filter(t => t.cat === n); return { n, c: a.length, v: sum(a, t => t.amount) } }).sort((a, b) => b.v - a.v).forEach(({ n, c, v }) => {
            const d = document.createElement("div"); d.className = "cat"; const custom = !DEF[ctype].some(x => x[1] === n);
            d.innerHTML = `<div class="main"><div class="ico">${esc(icon(ctype, n))}</div><div class="m"><b>${esc(n)}</b><small>${c} transaction${c === 1 ? "" : "s"}${tot ? " · " + (v / tot * 100).toFixed(0) + "%" : ""}</small></div><div class="a ${ctype === "income" ? "inc" : "exp"}"><b>${inr(v)}</b></div></div>${custom ? '<button class="x" aria-label="Delete category">×</button>' : ""}`;
            d.querySelector(".main").onclick = () => { catF = n; filter = ctype; go("tx") };
            const x = d.querySelector(".x"); if (x) x.onclick = () => { if (confirm(`Remove category “${n}”? Existing transactions keep their label.`)) { cats[ctype] = cats[ctype].filter(c => c[1] !== n); saveAll(); render() } };
            L.appendChild(d)
        })
    }
}
render();
