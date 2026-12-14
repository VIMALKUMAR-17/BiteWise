import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Droplets, GlassWater, LoaderCircle, Plus, Scale, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Alert from "../components/Alert";
import { addWater, deleteWater, fetchWater, fetchWeightHistory, saveWeight } from "../services/tracking";
import { errorMessage } from "../services/api";
import { fmt, fmt1 } from "../utils/format";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const panel = "min-w-0 rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6";

function WaterPanel({ date }) {
  const [data, setData] = useState(null);
  const [amount, setAmount] = useState("250");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await fetchWater(date)); } catch (e) { setError(errorMessage(e) || "Could not load water intake."); }
    finally { setLoading(false); }
  }, [date]);
  useEffect(() => { load(); }, [load]);
  async function add(value = amount) {
    const ml = Number(value);
    if (!Number.isInteger(ml) || ml < 1 || ml > 5000) { setError("Enter a whole number from 1 to 5,000 ml."); return; }
    setSaving(true); setError(""); setNotice("");
    try { await addWater({ date, amount_ml: ml }); setNotice(`${ml} ml of water logged.`); await load(); }
    catch (e) { setError(errorMessage(e) || "Could not save water intake."); }
    finally { setSaving(false); }
  }
  async function remove(id) {
    try { await deleteWater(id); setNotice("Water entry removed."); await load(); }
    catch (e) { setError(errorMessage(e) || "Could not remove water entry."); }
  }
  const percent = data?.percentage ?? 0;
  return <section className={panel}>
    <div className="flex items-center gap-2"><Droplets className="h-5 w-5 text-brand"/><h2 className="font-display text-xl font-bold text-deep">Water intake</h2></div>
    <p className="mt-1 text-sm text-forest/70">Record each glass or bottle and track your daily hydration target.</p>
    {error && <div className="mt-4"><Alert>{error}</Alert></div>}{notice && <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}
    {loading ? <div className="flex justify-center py-8"><LoaderCircle className="h-6 w-6 animate-spin text-brand"/></div> : <>
      <div className="mt-5 rounded-2xl bg-ivory p-4">
        <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-forest/65">Consumed today</p><p className="mt-1 font-display text-3xl font-bold text-deep">{fmt(data.total_ml)} <span className="text-base font-semibold">ml</span></p></div><p className="text-right text-sm text-forest/70">Target<br/><strong className="text-deep">{data.target_ml ? `${fmt(data.target_ml)} ml` : "Not set"}</strong></p></div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-forest/10"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(percent, 100)}%` }}/></div>
        <p className="mt-2 text-xs text-forest/70">{data.target_ml ? `${fmt1(percent)}% of target${data.remaining_ml ? ` · ${fmt(data.remaining_ml)} ml remaining` : " · target reached"}` : "Complete your profile to calculate a water target."}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">{[150, 250, 500, 750].map((ml) => <button key={ml} disabled={saving} onClick={() => add(ml)} className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-forest/20 px-3.5 py-2 text-sm font-semibold text-deep hover:bg-ivory disabled:opacity-50">+ {ml} ml</button>)}</div>
      <form className="mt-3 flex flex-wrap gap-2 sm:flex-nowrap" onSubmit={(e) => { e.preventDefault(); add(); }}><label className="sr-only" htmlFor="water-amount">Custom water amount in ml</label><input id="water-amount" type="number" min="1" max="5000" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-forest/20 bg-white px-3 py-2.5 text-base"/><button disabled={saving} className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-deep px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4"/>Add water</button></form>
      <h3 className="mt-6 text-sm font-bold text-deep">Entries for {date}</h3>
      {data.entries.length ? <ul className="mt-2 divide-y divide-forest/10">{data.entries.map((entry) => <li key={entry.id} className="flex min-w-0 items-center justify-between gap-2 py-2"><span className="flex min-w-0 items-center gap-2 text-sm text-deep"><GlassWater className="h-4 w-4 shrink-0 text-brand"/><span className="truncate">{fmt(entry.amount_ml)} ml <span className="text-xs text-forest/60">{new Date(entry.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></span></span><button onClick={() => remove(entry.id)} aria-label={`Delete ${entry.amount_ml} ml water entry`} className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4"/></button></li>)}</ul> : <p className="mt-2 rounded-xl bg-ivory p-4 text-sm text-forest/70">No water logged for this date yet.</p>}
    </>}
  </section>;
}

function WeightPanel({ date }) {
  const [history, setHistory] = useState(null);
  const [weight, setWeight] = useState("");
  const [entryDate, setEntryDate] = useState(date);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const result = await fetchWeightHistory(daysAgo(89), date); setHistory(result); if (!weight && result.current_weight_kg) setWeight(String(result.current_weight_kg)); }
    catch (e) { setError(errorMessage(e) || "Could not load weight history."); }
    finally { setLoading(false); }
  }, [date]);
  useEffect(() => { load(); }, [load]);
  async function submit(e) {
    e.preventDefault(); const value = Number(weight);
    if (!Number.isFinite(value) || value < 25 || value > 400) { setError("Enter a weight between 25 and 400 kg."); return; }
    setSaving(true); setError(""); setNotice("");
    try { await saveWeight({ date: entryDate, weight_kg: value.toFixed(1) }); setNotice("Weight entry saved. Your latest weight and nutrition targets are updated when this is your newest weigh-in."); await load(); }
    catch (e2) { setError(errorMessage(e2) || "Could not save weight."); }
    finally { setSaving(false); }
  }
  const entries = history?.entries || [];
  const first = entries[0]?.weight_kg ? Number(entries[0].weight_kg) : null;
  const latest = history?.current_weight_kg ? Number(history.current_weight_kg) : null;
  const change = first !== null && latest !== null ? latest - first : null;
  return <section className={panel}>
    <div className="flex items-center gap-2"><Scale className="h-5 w-5 text-brand"/><h2 className="font-display text-xl font-bold text-deep">Weight tracking</h2></div>
    <p className="mt-1 text-sm text-forest/70">Save weigh-ins and follow your progress over time.</p>
    {error && <div className="mt-4"><Alert>{error}</Alert></div>}{notice && <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}
    {loading ? <div className="flex justify-center py-8"><LoaderCircle className="h-6 w-6 animate-spin text-brand"/></div> : <>
      <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-ivory p-4"><p className="text-xs text-forest/65">Latest weight</p><p className="mt-1 font-display text-2xl font-bold text-deep">{latest !== null ? `${fmt1(latest)} kg` : "—"}</p></div><div className="rounded-2xl bg-ivory p-4"><p className="text-xs text-forest/65">Target weight</p><p className="mt-1 font-display text-2xl font-bold text-deep">{history?.target_weight_kg ? `${fmt1(history.target_weight_kg)} kg` : "—"}</p></div></div>
      {change !== null && <p className="mt-3 flex items-center gap-2 text-sm text-forest/75">{change <= 0 ? <TrendingDown className="h-4 w-4 text-brand"/> : <TrendingUp className="h-4 w-4 text-brand"/>} {change > 0 ? "+" : ""}{fmt1(change)} kg since the first entry in this period</p>}
      <form onSubmit={submit} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><label className="text-xs font-semibold text-deep">Weight (kg)<input aria-label="Weight in kilograms" type="number" min="25" max="400" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} required className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3 py-2.5 text-base"/></label><label className="text-xs font-semibold text-deep">Weigh-in date<input aria-label="Weigh-in date" type="date" value={entryDate} max={today()} onChange={(e) => setEntryDate(e.target.value)} required className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3 py-2.5 text-base"/></label><button disabled={saving} className="min-h-[44px] cursor-pointer self-end rounded-xl bg-deep px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving…" : "Save weight"}</button></form>
      <div className="mt-6"><h3 className="text-sm font-bold text-deep">Last 90 days</h3>{entries.length > 1 ? <div className="mt-3 h-56 w-full"><ResponsiveContainer width="100%" height="100%"><LineChart data={entries} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)}/><YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 10 }} width={44}/><Tooltip formatter={(v) => [`${fmt1(v)} kg`, "Weight"]}/><Line type="monotone" dataKey="weight_kg" stroke="#2e7255" strokeWidth={3} dot={{ r: 3 }}/></LineChart></ResponsiveContainer></div> : <p className="mt-2 rounded-xl bg-ivory p-4 text-sm text-forest/70">Add at least two weigh-ins to see your progress chart.</p>}</div>
      {entries.length > 0 && <div className="mt-3 max-h-40 overflow-auto"><ul className="divide-y divide-forest/10">{[...entries].reverse().slice(0, 8).map((entry) => <li key={entry.id} className="flex justify-between py-2 text-sm"><span className="text-forest/75">{entry.date}</span><strong className="text-deep">{fmt1(entry.weight_kg)} kg</strong></li>)}</ul></div>}
    </>}
  </section>;
}

export default function TrackingPage() {
  const [date, setDate] = useState(today);
  return <div className="w-full min-w-0"><header className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-brand">BiteWise · Phase 9</p><h1 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">Weight & water</h1><p className="mt-2 text-sm text-forest/75">Track hydration each day and keep a history of your weigh-ins.</p></header><div className="mb-5 flex flex-col gap-3 rounded-2xl border border-forest/15 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"><div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3"><label htmlFor="tracking-date" className="text-sm font-semibold text-deep">Water log date</label><input id="tracking-date" aria-label="Tracking date" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-forest/20 bg-white px-3 py-2 text-base font-normal sm:w-auto"/></div><span className="text-xs text-forest/65">Weight history shows the last 90 days</span></div><div className="grid min-w-0 items-start gap-6 lg:grid-cols-2"><WaterPanel date={date}/><WeightPanel date={date}/></div><p className="mt-5 text-xs leading-5 text-forest/65">Hydration targets and weight trends are general tracking estimates, not medical advice. Water needs vary with climate, activity and individual circumstances.</p></div>;
}
