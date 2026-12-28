import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import "./SocialLinks.css";

export const names = {whatsapp:"WhatsApp", instagram:"Instagram", facebook:"Facebook", tiktok:"TikTok", snapchat:"Snapchat"};
const api = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "") + "/api/social";
export async function socialRequest(admin, signal, data) {
  const headers = {};
  if (admin) {
    const token = localStorage.getItem("adminToken");
    if (!token) throw Error("Please sign in again.");
    headers.Authorization = "Bearer " + token;
  }
  if (data) headers["Content-Type"] = "application/json";
  const response = await fetch(api + (admin ? "/admin" : ""), {
    headers, signal, cache:"no-store", method:data ? "PUT" : "GET", body:JSON.stringify(data)
  });
  const result = await response.json().catch(()=>null);
  if (!response.ok || !result) throw Error(result?.message || "Could not load social settings. Check the API.");
  return result;
}

function SocialIcon({ platform }) {
  if (platform === "instagram") {
    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="20" height="20" rx="6" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (platform === "facebook") {
    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M13.6 22v-9h3l.45-3.5H13.6V7.3c0-1 .3-1.7 1.8-1.7h1.9V2.5c-.3-.05-1.4-.15-2.7-.15-2.8 0-4.7 1.7-4.7 4.8V9.5H7V13h2.9v9h3.7Z" />
      </svg>
    );
  }
    if (platform === "snapchat") {
    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3c-3.5 0-5.5 2.5-5.5 6v3c-.7.7-1.5 1-2.5 1.2.9 1 2 1.6 3.3 1.8-.3 1.4-1.3 2.5-2.6 3 1.7.2 2.6.6 3.6 1.6 2.6-.8 5-.8 7.6 0 1-1 1.9-1.4 3.6-1.6-1.3-.5-2.3-1.6-2.6-3 1.3-.2 2.4-.8 3.3-1.8-1-.2-1.8-.5-2.5-1.2V9c0-3.5-2-6-5.5-6Z" />
      </svg>
    );
  }

  if (platform === "whatsapp") {
    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3 21l1.8-5A8.5 8.5 0 1 1 20.5 11.5Z" />
        <path d="M8 8.5c.3-.5.7-.5 1-.3l1.5 1.6-.7 1.2c.8 1.5 1.9 2.6 3.4 3.4l1.2-.7 1.6 1.5c.2.3.2.7-.3 1-.7.4-1.5.6-2.3.3a10 10 0 0 1-6-6c-.3-.8-.1-1.6.6-2Z" />
      </svg>
    );
  }

  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M16.8 2c.3 2.4 1.8 3.9 4.2 4.1v3.6c-1.7 0-3.4-.5-4.8-1.5v6.8c0 4-3.2 7.2-7.2 7.2S1.8 19 1.8 15s3.2-7.2 7.2-7.2c.4 0 .8 0 1.2.1v3.8c-.4-.1-.8-.2-1.2-.2-1.9 0-3.5 1.6-3.5 3.5s1.6 3.5 3.5 3.5 3.5-1.6 3.5-3.5V2h4.3Z" />
    </svg>
  );
}

export function SocialPreview({rows,ar}) {
  const links = rows.filter(row=>row.enabled && row.url.trim());
  if (!links.length) return null;
  const chat = links.length === 1 && links[0].platform === "whatsapp";
  return <section className="ms-connect" dir={ar?"rtl":"ltr"}>
    <div>
      <small>MARSA SELECT</small>
      <h2>{chat ? (ar?"هل تحتاج مساعدة في اختيار هدية؟":"Need help choosing a gift?")
        : (ar?"تواصل معنا":"Stay connected")}</h2>
    </div>
    <div className="ms-networks">
      {links.map(({platform,url}) => <a key={platform} data-platform={platform}
        href={url.trim().startsWith("https://") ? url.trim() : undefined} target="_blank" rel="noopener noreferrer"
        aria-label={names[platform]} title={names[platform]}>
        <SocialIcon platform={platform}/>
        {chat && <span>{ar?"راسلنا عبر واتساب":"Chat on WhatsApp"}</span>}
      </a>)}
    </div>
  </section>;
}

export default function FollowUs() {
  const {i18n} = useTranslation();
  const [rows,setRows] = useState([]);
  useEffect(()=>{
    let controller;
    function load() {
      controller?.abort();
      controller = new AbortController();
      const {signal} = controller;
      socialRequest(false,signal).then(data=>{
        if (!signal.aborted && Array.isArray(data)) setRows(data);
      }).catch(()=>{ /* Keep the last successful list on connection loss. */ });
    }
    load();
    window.addEventListener("focus",load);
    return ()=>{controller.abort();window.removeEventListener("focus",load);};
  },[]);
  return <SocialPreview rows={rows} ar={i18n.language?.startsWith("ar")}/>;
}
