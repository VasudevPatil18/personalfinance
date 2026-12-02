
const CATS = {
    expense: [["🍔", "Food"], ["🚌", "Transport"], ["🛒", "Groceries"], ["🧾", "Bills"], ["🎬", "Entertainment"], ["🛍️", "Shopping"], ["💊", "Health"], ["📚", "Education"], ["🧩", "Other"]],
    income: [["💼", "Salary"], ["💸", "Freelance"], ["🎁", "Gift"], ["📈", "Investment"], ["🧩", "Other"]]
};
const $ = id => document.getElementById(id);
let tx = [], filter = "all";
try { tx = JSON.parse(localStorage.getItem("paisa-tx") || "[]") } catch (e) { tx = [] }
function save() { try { localStorage.setItem("paisa-tx", JSON.stringify(tx)) } catch (e) { } }
const inr = n => (n < 0 ? "-" : "") + "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const today = () => { const d = new Date(); return d.toISOString().slice(0, 10).replace(/^(\d{4}-\d{2}-\d{2})$/, (s) => { const o = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return o.toISOString().slice(0, 10) }) };
$("month").value = today().slice(0, 7);
const icon = (t, c) => (CATS[t].find(x => x[1] === c) || ["🧩"])[0];

function fillCats() {
    const t = document.querySelector('input[name=type]:checked').value;
    $("cat").innerHTML = CATS[t].map(c => `<option>${c[1]}</option>`).join("")
}
document.querySelectorAll("input[name=type]").forEach(r => r.onchange = fillCats);

$("add").onclick = () => { $("f").reset(); $("f").date.value = today(); fillCats(); $("dlg").showModal() };
$("cancel").onclick = () => $("dlg").close();
$("f").onsubmit = e => {
    const f = e.target;
    tx.push({ id: Date.now(), type: f.type.value, amount: parseFloat(f.amount.value), method: f.method.value, cat: f.cat.value, date: f.date.value, note: f.note.value.trim() });
    save(); render()
};
$("month").onchange = render;

function render() {
    const m = $("month").value;
    const all = tx.filter(t => !m || t.date.startsWith(m));
    const sum = (a, fn) => a.reduce((s, t) => s + fn(t), 0);
    const sg = t => t.type === "income" ? t.amount : -t.amount;
    const inc = sum(all.filter(t => t.type === "income"), t => t.amount), exp = sum(all.filter(t => t.type === "expense"), t => t.amount);
    $("inc").textContent = inr(inc); $("exp").textContent = inr(exp); $("bal").textContent = inr(inc - exp);
    // balances are all-time per method
    $("cash").textContent = inr(sum(tx.filter(t => t.method === "cash"), sg));
    $("upi").textContent = inr(sum(tx.filter(t => t.method === "upi"), sg));
    // categories
    const by = {}; all.filter(t => t.type === "expense").forEach(t => by[t.cat] = (by[t.cat] || 0) + t.amount);
    const ent = Object.entries(by).sort((a, b) => b[1] - a[1]);
    $("cats").innerHTML = ent.length ? ent.map(([c, v]) => `<div class="bar"><div class="r"><span>${icon("expense", c)} ${c}</span><span>${inr(v)}</span></div><div class="t"><i style="width:${(v / exp * 100).toFixed(1)}%"></i></div></div>`).join("") : '<div class="empty">No expenses this month</div>';
    // filters
    $("filters").innerHTML = [["all", "All"], ["upi", "UPI"], ["cash", "Cash"], ["income", "Income"], ["expense", "Expense"]].map(([k, l]) => `<button class="chip${filter === k ? " on" : ""}" data-k="${k}">${l}</button>`).join("");
    document.querySelectorAll(".chip").forEach(b => b.onclick = () => { filter = b.dataset.k; render() });
    // list
    const vis = all.filter(t => filter === "all" || t.method === filter || t.type === filter).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    const L = $("list"); L.innerHTML = "";
    if (!vis.length) { L.innerHTML = '<div class="empty">Nothing here yet. Tap “＋ Add” to record a transaction.</div>'; return }
    vis.forEach(t => {
        const d = document.createElement("div"); d.className = "tx";
        d.innerHTML = `<div class="ico">${icon(t.type, t.cat)}</div><div class="m"><div></div><small></small></div><div class="a ${t.type === "income" ? "inc" : "exp"}">${t.type === "income" ? "+" : "−"}${inr(t.amount)}</div><button class="del" aria-label="Delete">×</button>`;
        d.querySelector(".m div").textContent = t.note || t.cat;
        d.querySelector("small").textContent = `${t.cat} · ${t.method === "upi" ? "UPI" : "Cash"} · ${new Date(t.date + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
        d.querySelector(".del").onclick = () => { if (confirm("Delete this transaction?")) { tx = tx.filter(x => x.id !== t.id); save(); render() } };
        L.appendChild(d)
    });
}
render();
