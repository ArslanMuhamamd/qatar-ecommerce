import { useEffect, useState } from "react";
import { occasions } from "./occasions.mjs";

const root = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");
export async function occasionRequest(admin, signal, payload) {
  const token = admin && localStorage.getItem("adminToken");
  if (admin && !token) throw Error("Please sign in again.");
  const res = await fetch(root + "/api/products/occasions" + (admin ? "/admin" : ""), {
    cache:"no-store", signal, method:payload ? "PUT" : "GET",
    headers: { ...(admin ? {Authorization:"Bearer " + token} : {}),
      ...(payload ? {"Content-Type":"application/json"} : {}) },
    body:payload ? JSON.stringify(payload) : undefined,
  });
  // Older test servers have only the original eleven occasions.
  if (res.status === 404 && !admin) return occasions.map(([id,en,ar]) => ({id,en,ar,icon:id}));
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw Error(data?.message || "Could not load occasions. Check the server and try again.");
  return data;
}

export function useOccasions(admin=false, enabled=true) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    async function load() {
      try {
        const data = await occasionRequest(admin,controller.signal);
        if (!controller.signal.aborted) setRows((admin ? data.rows : data).map(row => [
          row.id,row.en,row.ar,occasions.find(item => item[0] === row.icon)?.[3],row.color,
        ]));
      } catch {
        if (!controller.signal.aborted) setRows(admin ? occasions : []);
      }
    }
    load();
    if (!admin) window.addEventListener("focus",load);
    const timer = !admin && setInterval(load,60000);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener("focus",load); };
  },[admin,enabled]);
  return rows;
}
