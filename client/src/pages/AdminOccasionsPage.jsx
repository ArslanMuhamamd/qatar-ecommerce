import { useEffect, useState } from "react";
import { occasions } from "../occasions.mjs";
import { occasionRequest } from "../useOccasions.js";
import "../components/OccasionShelf.css";
import "./AdminOccasions.css";

const blank = {id:"",en:"",ar:"",enabled:false,start:"",end:"",color:"cream",icon:"just-because"};
const members = (products,id) => products.filter(p => p.occasions?.includes(id)).map(p=>p._id);
function urlFromName(name) {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-/,"").slice(0,50).replace(/-$/,"");
}
function stateFor(row,day,active) {
  if (!row.enabled) return "Hidden";
  if (row.end && row.end < day) return "Ended";
  if (row.start && row.start > day) return "Scheduled";
  return active ? "Visible" : "No active products";
}
export default function AdminOccasionsPage() {
  const [data,setData] = useState(null);
  const [row,setRow] = useState(blank);
  const [create,setCreate] = useState(false);
  const [customUrl,setCustomUrl] = useState(false);
  const [position,setPosition] = useState(1);
  const [selected,setSelected] = useState([]);
  const [query,setQuery] = useState("");
  const [busy,setBusy] = useState(true);
  const [dirty,setDirty] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [arabic,setArabic] = useState(false);
  function choose(source,item) {
    setCreate(!item);
    setCustomUrl(false);
    setRow(item || blank);
    setPosition(item ? source.rows.indexOf(item)+1 : source.rows.length+1);
    setSelected(item ? members(source.products,item.id) : []);
    setQuery(""); setDirty(false); setNotice(""); setError("");
  }
  async function load(signal) {
    setBusy(true);
    try {
      const source = await occasionRequest(true,signal);
      if (!signal?.aborted) {setData(source);choose(source,source.rows[0]);}
    } catch (e) { if (!signal?.aborted) setError(e.message); }
    finally { if (!signal?.aborted) setBusy(false); }
  }
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  },[]);
  function discard() {return !dirty || window.confirm("Discard your unsaved changes?");}
  function edit(update) {
    setDirty(true); setNotice(""); setError("");
    setRow({...row,...update});
  }
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);setError("");setNotice("");
    try {
      const previous = create ? [] : members(data.products,row.id);
      await occasionRequest(true,undefined,{row,position,create,previous,selected,version:data.version});
      setDirty(false);
      try {
        const source = await occasionRequest(true);
        setData(source);choose(source,source.rows.find(r=>r.id===row.id));
        setNotice("Saved. Refresh the storefront to check your changes.");
      } catch { setData(null); setError("Saved, but the list could not refresh. Reload to continue."); }
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  const icon = occasions.find(o=>o[0]===row.icon);
  const visible = data?.products.filter(p=>[p.name,p.nameAr].some(v=>String(v||"").toLowerCase().includes(query.trim().toLowerCase())));
  const active = data?.products.filter(p=>p.isActive && selected.includes(p._id)).length;
  return <main className="moc">
    <header>
      <div><small>MARSA SELECT / ADMIN</small><h1>Occasions</h1></div>
      <button disabled={busy} onClick={()=>discard() && load()}>Reload</button>
      <button className="moc-save" disabled={busy || !data} onClick={()=>discard() && choose(data,null)}>+ Add occasion</button>
    </header>
    {busy && <p role="status">Updating occasions…</p>}
    {!data && error && <p role="alert">{error}</p>}
    {data && <div className="moc-layout">
      <aside>
        <h2>Gift guide · {data.rows.length}</h2>
        <p>Display order · Qatar time</p>
        <select aria-label="Choose occasion" disabled={busy} value={create ? "" : row.id}
          onChange={e=>discard() && choose(data,data.rows.find(r=>r.id===e.target.value))}>
          {create && <option value="">New occasion</option>}
          {data.rows.map(r=><option key={r.id} value={r.id}>{r.en}</option>)}
        </select>
        <div className="moc-list">{data.rows.map((r,i)=>
          <button key={r.id} disabled={busy} aria-pressed={!create && r.id===row.id}
            onClick={()=>discard() && choose(data,r)}>
            <span>{i+1}. {r.en}</span>
            <small>{stateFor(r,data.day,data.products.some(p=>p.isActive && p.occasions?.includes(r.id)))}</small>
          </button>)}</div>
      </aside>
      <form onSubmit={save}><fieldset disabled={busy}>
        <div className="moc-head">
          <h2>{create ? "New occasion" : "Edit occasion"}</h2>
          <label className="moc-check"><input type="checkbox" checked={row.enabled}
            onChange={e=>edit({enabled:e.target.checked})}/>Enabled</label>
        </div>
        <div className="moc-fields">
          <label>English name<input required maxLength={60} value={row.en} onChange={e=>{
            const en = e.target.value;
            edit(create && !customUrl ? {en,id:urlFromName(en)} : {en});
          }}/></label>
          <label>Arabic name<input lang="ar" dir="rtl" required maxLength={60} value={row.ar} onChange={e=>edit({ar:e.target.value})}/></label>
          <label>URL name<input placeholder="qatar-national-day" required disabled={!create} maxLength={50}
            pattern="[a-z0-9]+(-[a-z0-9]+)*" value={row.id} onChange={e=>{
              setCustomUrl(true);
              edit({id:e.target.value.toLowerCase()});
            }}/></label>
          <label>Display position<select value={position} onChange={e=>{edit({});setPosition(Number(e.target.value));}}>
            {Array.from({length:data.rows.length+Number(create)},(_,i)=><option key={i}>{i+1}</option>)}
          </select></label>
          <label>Icon<select value={row.icon} onChange={e=>edit({icon:e.target.value})}>
            {occasions.map(([id,en])=><option key={id} value={id}>{en}</option>)}</select></label>
          <label>Colour<select value={row.color} onChange={e=>edit({color:e.target.value})}>
            {["Cream","Rose","Sage","Gold","Plum"].map(c=><option key={c} value={c.toLowerCase()}>{c}</option>)}</select></label>
          <label>Starts · optional<input type="date" value={row.start} onChange={e=>edit({start:e.target.value})}/></label>
          <label>Ends · optional<input type="date" min={row.start || undefined} value={row.end} onChange={e=>edit({end:e.target.value})}/></label>
        </div>
        <p>Both dates are included in Qatar time. Leave dates empty for year-round display.</p>
        <div className="moc-head"><h2>Storefront preview</h2>
          <button type="button" onClick={()=>setArabic(!arabic)}>{arabic?"English":"العربية"}</button></div>
        <div className="ms-occasions" dir={arabic?"rtl":"ltr"}><div className="mo-grid">
          <a data-color={row.color}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon?.[3]}/></svg>
          <span>{arabic ? row.ar || "المناسبة" : row.en || "Occasion"}</span></a>
        </div></div>
        <p>{stateFor(row,data.day,active)} · {active} active products · /occasion/{row.id}</p>
        <h2>Products · {selected.length} selected</h2>
        <input type="search" aria-label="Find products" placeholder="Find a product" value={query} onChange={e=>setQuery(e.target.value)}/>
        <div className="moc-items">{visible.map(p=><label key={p._id} className="moc-check">
          <input type="checkbox" checked={selected.includes(p._id)} onChange={e=>{
            edit({});setSelected(e.target.checked ? [...selected,p._id] : selected.filter(id=>id!==p._id));
          }}/>{p.name}{!p.isActive && " · Inactive"}</label>)}
          {!visible.length && <p>No matching products.</p>}</div>
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <button className="moc-save" disabled={!dirty}>{busy?"Saving…":"Save occasion"}</button>
      </fieldset></form>
    </div>}
  </main>;
}
