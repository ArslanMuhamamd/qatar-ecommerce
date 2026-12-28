import {useEffect,useState} from "react";
import {names, SocialPreview, socialRequest} from "../components/FollowUs.jsx";

export default function AdminSocialPage() {
  const [data,setData] = useState(null);
  const [busy,setBusy] = useState(true);
  const [note,setNote] = useState("");
  const [error,setError] = useState("");
  useEffect(()=>{
    const ctrl = new AbortController();
    socialRequest(true,ctrl.signal).then(setData)
      .catch(e=>{if (!ctrl.signal.aborted) setError(e.message);})
      .finally(()=>{if (!ctrl.signal.aborted) setBusy(false);});
    return ()=>ctrl.abort();
  },[]);
  function change(i,fields,offset=0) {
    const rows = [...data.rows];
    rows[i] = {...rows[i],...fields};
    if (offset) [rows[i],rows[i+offset]] = [rows[i+offset],rows[i]];
    setData({...data,rows});
    setError(""); setNote("");
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(""); setNote("");
    try {
      setData(await socialRequest(true,undefined,data));
      setNote("Saved. Refresh the storefront to see the updated links.");
    } catch(err) { setError(err.message); }
    finally {setBusy(false);}
  }
  return <main className="ms-settings">
    <h1>Social media</h1>
    <p>Paste full profile URLs. Blank and unchecked profiles stay hidden. The arrows change the display order.</p>
    {data && <form onSubmit={save}>
      <fieldset disabled={busy}>
        {data.rows.map(({platform,url,enabled},i)=>{
          const name=names[platform];
          return <div key={platform}>
            <label><input type="checkbox" checked={enabled}
              onChange={e=>change(i,{enabled:e.target.checked})}/> {name}</label>
            <input aria-label={name+" profile"} type="url" value={url} readOnly={platform==="whatsapp"}
              maxLength={500} placeholder={"https://www."+platform+".com/"+(platform==="snapchat"?"add/":platform==="tiktok"?"@":"")+"username"}
              onChange={e=>change(i,{url:e.target.value})}/>
            <button type="button" disabled={!i} aria-label={"Move "+name+" up"} onClick={()=>change(i,{},-1)}>↑</button>
            <button type="button" disabled={i===data.rows.length-1} aria-label={"Move "+name+" down"} onClick={()=>change(i,{},1)}>↓</button>
          </div>;
        })}
        <button type="submit">{busy?"Saving…":"Save changes"}</button>
      </fieldset>
    </form>}
    {error && <p role="alert">{error}</p>}
    <p role="status">{!data && busy?"Loading…":note}</p>
    {data && <><h2>Storefront preview</h2>
      {data.rows.some(r=>r.enabled && r.url.trim()) ? <SocialPreview rows={data.rows}/> : <p>No profiles visible.</p>}
    </>}
  </main>;
}
