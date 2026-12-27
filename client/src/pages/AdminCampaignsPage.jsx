import { useState } from "react";
import "./AdminOrders.css";
import "./AdminCampaigns.css";

const storageKey = "marsa:admin:campaigns:v1";
const templates = {
  "Special offers": ["Offers from MARSA SELECT", "Explore our latest offers and find a gift for someone special.", "عروض مرسى سيليكت", "اكتشف أحدث عروضنا واختر هدية لشخص عزيز."],
  Ramadan: ["Ramadan Kareem", "Explore Ramadan gifts for your next family gathering.", "رمضان كريم", "اكتشف هدايا رمضان لجَمعتك العائلية القادمة."],
  Eid: ["Eid Mubarak", "Celebrate Eid with flowers, fragrances and thoughtful gifts.", "عيد مبارك", "احتفل بالعيد مع تشكيلة من الزهور والعطور والهدايا المميزة."],
  "New arrivals": ["New at MARSA SELECT", "Discover the latest additions to our collection.", "جديد مرسى سيليكت", "اكتشف أحدث الإضافات إلى مجموعتنا."],
};
const destinations = { "/products": "All products", "/": "Home page" };
function createDraft(name) {
  const [title, body, titleAr, bodyAr] = templates[name];
  return { name, title, body, titleAr, bodyAr, path: "/products" };
}
function readDrafts() {
  try {
    const rows = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(rows) && rows.every(row => row &&
      Object.keys(createDraft("Eid")).every(key => typeof row[key] === "string") &&
      Object.hasOwn(destinations, row.path))) return rows;
  } catch { /* Keep previews available when local storage is blocked. */ }
  return null;
}

export default function AdminCampaignsPage() {
  const [draft, setDraft] = useState(() => createDraft("Special offers"));
  const [saved, setSaved] = useState(readDrafts);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState("");
  const edit = (key, value) => {
    setDraft(previous => ({ ...previous, [key]: value }));
    setDirty(true);
    setNotice("");
  };
  const load = next => {
    if (dirty && !window.confirm("Discard the unsaved edits in the composer?")) return;
    setDraft(next);
    setDirty(false);
    setNotice("");
  };
  function persist(rows, message) {
    try {
      if (JSON.stringify(readDrafts()) !== JSON.stringify(saved)) {
        setNotice("Drafts changed in another tab. Copy your edits before reloading.");
        return false;
      }
      localStorage.setItem(storageKey, JSON.stringify(rows));
      setSaved(rows);
      setNotice(message);
      return true;
    } catch {
      setNotice("Could not save in this browser. Copy your text before leaving.");
      return false;
    }
  }
  function save(event) {
    event.preventDefault();
    if (!saved) return;
    if (Object.values(draft).some(value => !value.trim())) {
      setNotice("Complete all fields in both languages.");
      return;
    }
    if (persist([draft, ...saved], "Saved a new draft in this browser.")) setDirty(false);
  }
  async function copy(title, body, language) {
    try {
      await navigator.clipboard.writeText([title.trim(), body.trim(), draft.path].join("\n"));
      setNotice(language + " text and storefront path copied. Nothing was sent.");
    } catch {
      setNotice("Clipboard unavailable. Select the preview text and copy it manually.");
    }
  }
  return (
    <main className="ms-orders ms-campaigns">
      <div className="mao-title">
        <div><small>MARSA SELECT / ADMIN</small><h1>Campaigns</h1></div>
        <a href="/alerts/index.html" target="_blank" rel="noreferrer">View alert preferences ↗</a>
      </div>
      <p className="mp-note"><strong>Drafts only</strong> · Prepare browser alerts here. Send or schedule in OneSignal only for people who opted in to promotional alerts.</p>
      <div className="mp-grid">
        <form onSubmit={save}>
          <h2>Campaign details</h2>
          <div className="mp-templates" role="group" aria-label="Start from a template">
            {Object.keys(templates).map(name => (
              <button key={name} type="button" onClick={() => load(createDraft(name))}>{name}</button>
            ))}
          </div>
          <label>Draft name
            <input required maxLength={80} value={draft.name} onChange={e => edit("name", e.target.value)} />
          </label>
          <label>Destination
            <select value={draft.path} onChange={e => edit("path", e.target.value)}>
              {Object.entries(destinations).map(([path, name]) => <option key={path} value={path}>{name}</option>)}
            </select>
          </label>
          {["English", "Arabic"].map((language, i) => {
            const title = i ? "titleAr" : "title";
            const body = i ? "bodyAr" : "body";
            const attrs = { dir: i ? "rtl" : "ltr", lang: i ? "ar" : "en", required: true };
            return (
              <fieldset key={language}>
                <legend>{language}</legend>
                <label>Title
                  <input {...attrs} maxLength={80} value={draft[title]} onChange={e => edit(title, e.target.value)} />
                </label>
                <label>Message
                  <textarea {...attrs} rows={3} maxLength={240} value={draft[body]} onChange={e => edit(body, e.target.value)} />
                </label>
              </fieldset>
            );
          })}
          <button className="mp-save" disabled={!saved} type="submit">Save new draft</button>
          <p>Drafts stay in this browser profile. Anyone using this profile may access them. Keep customer details out of drafts.</p>
        </form>
        <aside>
          <h2>Notification preview</h2>
          <p>Approximate appearance. Devices may shorten the text.</p>
          {["English", "Arabic"].map((language, i) => {
            const title = i ? draft.titleAr : draft.title;
            const body = i ? draft.bodyAr : draft.body;
            return (
              <div key={language} className="mp-preview">
                <small>MARSA SELECT · {language}</small>
                <div lang={i ? "ar" : "en"} dir={i ? "rtl" : "ltr"}>
                  <strong>{title}</strong>
                  <div>{body}</div>
                </div>
                <button type="button" disabled={!title.trim() || !body.trim()} onClick={() => copy(title, body, language)}>Copy {language}</button>
              </div>
            );
          })}
          <a href={draft.path} target="_blank" rel="noreferrer">Preview destination ↗</a>
          <p>Use the full live storefront URL when setting up the notification.</p>
          <p role="status">{notice}</p>
          <h2>Saved drafts</h2>
          {saved === null && <p role="alert">Browser storage unavailable or draft format invalid. Saving is disabled.</p>}
          {saved?.length === 0 && <p>Your first saved campaign will appear here.</p>}
          {saved?.map((row, index) => (
            <div className="mp-row" key={index}>
              <div><strong>{row.name}</strong><div>{row.title}</div></div>
              <button type="button" onClick={() => load(row)}>Open</button>
              <button type="button" onClick={() => {
                if (window.confirm("Delete this saved draft from this browser?")) {
                  persist(saved.filter((_, n) => n !== index), "Draft deleted.");
                }
              }}>Delete</button>
            </div>
          ))}
        </aside>
      </div>
      <div role="status" className="mp-mobile-status">{notice}</div>
    </main>
  );
}
