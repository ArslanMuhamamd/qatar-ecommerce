import { useState } from "react";

export default function DeliverySettings({ api }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [date, setDate] = useState("");
  const dirty = draft && JSON.stringify(saved.policy) !== JSON.stringify(draft);
  async function request(save) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) throw new Error("Sign in again.");
      const response = await fetch(api + "/api/orders/delivery-settings", {
        method: save ? "PATCH" : "GET",
        cache: "no-store",
        headers: { Authorization: "Bearer " + token, "Content-Type":"application/json" },
        body: save ? JSON.stringify({version:saved.version,policy:draft}) : undefined,
      });
      const data = await response.json().catch(() => null);
      if (response.status === 404) throw new Error("Delivery settings are disabled here. For local testing, use the settings test server.");
      if (!response.ok || !data?.policy) throw new Error(data?.message || "Could not load or save settings.");
      setSaved(data);
      setDraft(data.policy);
      setDate("");
      if (save) setNotice("Saved. Existing orders keep their prices and requested times.");
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  function edit(changes) {
    setDraft({...draft,...changes});
    setNotice("");
  }
  function number(label, key, group) {
    const limit = group === "limits";
    const value = group ? draft[group][key] : draft[key];
    return <label key={key}>{label}
      <input type="number" required min="0" max={limit ? 9999 : 999999}
        step={limit ? 1 : 0.01} value={value} onChange={e => {
          const next = e.target.value === "" ? "" : Number(e.target.value);
          edit(group ? {[group]:{...draft[group],[key]:next}} : {[key]:next});
        }} />
    </label>;
  }
  return <section className="md-settings">
    <button type="button" aria-expanded={open} onClick={() => {
      if (!open && !saved) request(false);
      setOpen(!open);
    }}>{open ? "Hide delivery settings" : "Delivery settings"} {dirty && "· Unsaved"}</button>
    {open && <>
      {draft && <form onSubmit={e => {e.preventDefault();request(true);}}>
        <fieldset disabled={busy}>
          <legend>Delivery fees by area · QAR</legend>
          <div className="md-fields">{Object.keys(draft.fees).map(area => number(area,area,"fees"))}</div>
          <h2>Order thresholds · QAR</h2>
          <p>Based on the subtotal after discounts, before delivery. Set either value to 0 to turn it off.</p>
          <div className="md-fields">
            {number("Minimum order","minimum")}
            {number("Free delivery from","freeAt")}
          </div>
          <h2>Daily capacity · Qatar time</h2>
          <p>Orders per window across all areas. Zero means unlimited. Unpaid orders reserve space. Cancellations release it.</p>
          <div className="md-fields">{Object.keys(draft.limits).map(time => number(time,time,"limits"))}</div>
          <h2>Blocked dates</h2>
          <p>These dates close all scheduled windows. Standard delivery remains available without a fixed date.</p>
          <div className="md-actions">
            <label>Qatar date<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
            <button type="button" disabled={!date || draft.holidays.includes(date)} onClick={() => {
              edit({holidays:[...draft.holidays,date].sort()});setDate("");
            }}>Block date</button>
          </div>
          <div className="md-actions">{draft.holidays.map(day =>
            <button type="button" key={day} onClick={() => edit({holidays:draft.holidays.filter(d => d !== day)})}>
              {day} · Remove
            </button>)}</div>
          <div className="md-actions">
            <button type="submit" disabled={!dirty || !!date}>Save settings</button>
            <button type="button" onClick={() => {
              if (!dirty || window.confirm("Discard unsaved settings and reload?")) request(false);
            }}>Reload</button>
            {date && <span>Block the date or clear the date field before saving.</span>}
          </div>
        </fieldset>
      </form>}
      {busy && <p role="status">Updating settings…</p>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </>}
  </section>;
}
