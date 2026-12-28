import { occasionIds } from "./occasions.js";

const original = [
  ["birthday","Birthday","عيد ميلاد"],
  ["anniversary","Anniversary","ذكرى الزواج"],
  ["wedding","Wedding","زفاف"],
  ["newborn","Newborn","مولود جديد"],
  ["graduation","Graduation","تخرّج"],
  ["love","Love & Romance","حب ورومانسية"],
  ["congratulations","Congratulations","تهنئة"],
  ["ramadan-eid","Ramadan & Eid","رمضان والعيد"],
  ["christmas","Christmas","عيد الميلاد المجيد"],
  ["diwali","Diwali","ديوالي"],
  ["just-because","Just Because","بدون مناسبة"],
];
const colors = ["cream","rose","sage","gold","plum"];
export function initialCatalog() {
  return original.map(([id,en,ar],i) => ({
    id,en,ar,icon:id,color:colors[i%3],enabled:true,start:"",end:"",
  }));
}
const qatar = new Intl.DateTimeFormat("sv-SE", {
  timeZone:"Asia/Qatar",year:"numeric",month:"2-digit",day:"2-digit",
});
export const today = () => qatar.format(new Date());
export function published(rows, day = today()) {
  return rows.filter(r => r.enabled && (!r.start || r.start <= day) && (!r.end || r.end >= day));
}
function validDate(value) {
  return value === "" || (typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value);
}
export function updateCatalog(rows, input, create, position) {
  if (!input || typeof create !== "boolean") throw Error("Invalid request.");
  const {id,en,ar,icon,color,start,end,enabled} = input;
  if (typeof id !== "string" || id.length > 50 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
    throw Error("Use lowercase letters, numbers and single hyphens for the URL.");
  if (create === rows.some(r => r.id === id)) throw Error("Check the occasion URL. It must be unique.");
  if (![en,ar].every(s => typeof s === "string" && s.trim() && s.length <= 60))
    throw Error("Enter both names, up to 60 characters each.");
  if (!occasionIds.includes(icon) || !colors.includes(color) || typeof enabled !== "boolean")
    throw Error("Choose a supported icon and colour.");
  if (!validDate(start) || !validDate(end) || (start && end && start > end))
    throw Error("Check the start and end dates.");
  const next = rows.filter(r => r.id !== id);
  if (!Number.isInteger(position) || position < 1 || position > next.length + 1)
    throw Error("Choose a valid display position.");
  next.splice(position-1,0,{id,en:en.trim(),ar:ar.trim(),icon,color,enabled,start,end});
  return next;
}
