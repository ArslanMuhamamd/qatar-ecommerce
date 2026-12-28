import { useState } from "react";
import { qatarDate, quoteDraft } from "./quoteDraft.mjs";
import "./CustomRequest.css";

export default function CustomRequest({ar, initial = ""}) {
  const [error, setError] = useState("");
  const t = (en, arabic) => ar ? arabic : en;
  function openDraft(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const draft = quoteDraft(fields, ar);
    setError(draft.error || "");
    if (draft.error) {
      event.currentTarget.elements.namedItem(draft.error)?.focus();
      return;
    }
    window.open(draft.url, "_blank", "noopener,noreferrer");
  }

  return <details className="mq-box">
    <summary>
      <span>
        <strong>{t("Can’t find what you’re looking for?", "لم تجد ما تبحث عنه؟")}</strong>
        <span>{t("Tell us about an item or a custom gift. We’ll check availability, price and delivery.",
          "أخبرنا عن المنتج أو الهدية التي تريدها. سنتحقق من التوفر والسعر وموعد التوصيل.")}</span>
      </span>
      <span className="mq-action">{t("Request a quote", "اطلب عرض سعر")}</span>
    </summary>
    <form onSubmit={openDraft}>
      <label className="mq-wide">{t("What would you like?", "ماذا تريد؟")}
        <textarea required name="description" rows={3} maxLength={350}
          defaultValue={initial.length <= 350 ? initial : ""}
          dir="auto" placeholder={t("For example, a pink rose box with a personalised mug and chocolates",
            "مثلاً، علبة ورد وردي مع كوب يحمل اسماً وشوكولاتة")}/>
      </label>
      <label>{t("Quantity", "الكمية")}
        <input type="number" name="quantity" required min="1" step="1" defaultValue="1" />
      </label>
      <label>{t("Total budget in QAR (optional)", "الميزانية الإجمالية بالريال (اختياري)")}
        <input name="budget" type="number" min="0.01" step="0.01" inputMode="decimal" />
      </label>
      <label>{t("Delivery area (optional)", "منطقة التوصيل (اختياري)")}
        <input name="area" maxLength={60} dir="auto" placeholder={t("Doha", "الدوحة")} />
      </label>
      <label>{t("Preferred date in Qatar (optional)", "التاريخ المفضل في قطر (اختياري)")}
        <input name="date" type="date" min={qatarDate()} />
      </label>
      <div className="mq-wide">
        {error && <p role="alert">{error === "date"
          ? t("Choose today or a future date.", "اختر اليوم أو تاريخاً لاحقاً.")
          : t("Please describe the item.", "يرجى وصف المنتج.")}</p>}
        <p>{t("Review the draft in WhatsApp, attach a reference photo if you like, then press Send. This only requests a quote. No order or payment is made.",
          "راجع الرسالة في واتساب وأرفق صورة إن أردت، ثم اضغط على إرسال. هذا طلب عرض سعر فقط. لن يتم تسجيل طلب شراء أو تحصيل أي مبلغ.")}</p>
        <button type="submit">{t("Open WhatsApp draft", "افتح مسودة واتساب")} ↗</button>
      </div>
    </form>
  </details>;
}
