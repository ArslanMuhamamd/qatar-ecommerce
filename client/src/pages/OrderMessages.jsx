import { useState } from "react";
import { contactNumber, templates, whatsappUrl } from "./orderMessages.mjs";
import "./OrderMessages.css";

export default function OrderMessages({ order, busy }) {
  const [recipient, setRecipient] = useState(false);
  const [arabic, setArabic] = useState(false);
  const [choice, setChoice] = useState("");
  const [edit, setEdit] = useState(null);
  const [notice, setNotice] = useState("");
  const target = recipient ? order.gift : order.customer;
  const phone = contactNumber(target?.phone);
  const reviewLink = window.location.protocol === "https:" && !import.meta.env.DEV
    ? window.location.origin + "/track-order#reviews" : "";
  const options = templates(order, recipient, arabic, reviewLink);
  const current = options.find(item => item.id === choice) || options[0];
  const body = edit ?? current?.body ?? "";
  const url = whatsappUrl(phone, body);
  function change(action) {
    if (edit !== null && edit !== current?.body && !window.confirm("Discard your draft edits?")) return;
    action();
    setEdit(null);
    setNotice("");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setNotice("Copied. Review the contact before pasting.");
    } catch {
      setNotice("Select the message and copy it manually.");
    }
  }
  return <details id="order-messages" className="od-box ms-message">
    <summary>WhatsApp drafts <span>{recipient ? "Gift recipient" : "Buyer"} · {current?.label || "Unavailable"}</span></summary>
    <div className="wm-fields">
      <label>Send to
        <select disabled={busy || !order.gift} value={recipient ? "gift" : "buyer"}
          onChange={e => change(() => {setRecipient(e.target.value === "gift"); setChoice("");})}>
          <option value="buyer">Buyer</option>
          {order.gift && <option value="gift">Gift recipient</option>}
        </select>
      </label>
      <label>Message
        <select disabled={busy || !current} value={current?.id || ""}
          onChange={e => change(() => setChoice(e.target.value))}>
          {!current && <option value="">Unavailable</option>}
          {options.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <label>Language
        <select disabled={busy} value={arabic ? "ar" : "en"}
          onChange={e => change(() => setArabic(e.target.value === "ar"))}>
          <option value="en">English</option><option value="ar">العربية</option>
        </select>
      </label>
    </div>
    <p><strong>{recipient ? "Gift recipient" : "Buyer"}</strong> · <bdi>{recipient ? target?.recipient : target?.fullName}</bdi>
      {phone && <bdi dir="ltr"> · +{phone}</bdi>}</p>
    {!current ? <p>No matching message for this contact at the current order and payment status.</p> : <>
      <textarea aria-label="Edit WhatsApp message" lang={arabic ? "ar" : "en"} dir={arabic ? "rtl" : "ltr"}
        value={body} disabled={busy} rows={Math.min(16, Math.max(5, body.split("\n").length + 2))} maxLength={1000}
        onChange={e => {setEdit(e.target.value);setNotice("");}} />
      {recipient && <p>Keep prices, buyer details and gift contents private.</p>}
      {current.id === "transfer" && <p><strong>Add your bank details directly in the buyer’s WhatsApp chat.</strong> Keep them out of this draft and its link.</p>}
      {current.id === "review" && !reviewLink && <p>Local preview omits the review link.</p>}
      {!phone && <p role="alert">Check the Qatar phone number. WhatsApp is unavailable.</p>}
      <div className="od-links">
        {!busy && url && <a href={url} target="_blank" rel="noopener noreferrer">Open WhatsApp ↗</a>}
        <button type="button" disabled={busy || !body.trim()} onClick={copy}>Copy message</button>
        <button type="button" disabled={busy || edit === null} onClick={() => change(() => {})}>Reset</button>
      </div>
      <p role="status">{notice || "Review the draft and press Send in WhatsApp. Edits clear when the order status or payment changes."}</p>
    </>}
  </details>;
}
