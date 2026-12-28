export default function GiftFields({ gift, setGift, text, disabled, cardMessage = gift?.message || "" }) {
  function field(key, value) {
    setGift(previous => ({ ...previous, [key]: value }));
  }
  return (
    <fieldset className="gift-fields" disabled={disabled}>
      <legend>{text("Gift options", "خيارات الهدية")}</legend>
      <label className="gift-choice">
        <input type="checkbox" checked={Boolean(gift)}
          onChange={event => setGift(event.target.checked
            ? { recipient: "", phone: "", message: "", acceptCOD: false } : null)} />
        {text("Send as a gift", "إرسال كهدية")}
      </label>
      {gift && <>
        <p>{text("Use your own contact details above. Enter the recipient’s address in the delivery section below.",
          "استخدم بيانات الاتصال الخاصة بك أعلاه، وأدخل عنوان المستلم في قسم التوصيل أدناه.")}</p>
        <div className="checkout-fields">
          <div className="form-group">
            <label htmlFor="gift-name">{text("Recipient name", "اسم المستلم")}</label>
            <input id="gift-name" autoComplete="off" required maxLength={100} dir="auto"
              pattern=".*\S.*" value={gift.recipient} onChange={event => field("recipient", event.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="gift-phone">{text("Recipient phone (Qatar)", "هاتف المستلم (قطر)")}</label>
            <input id="gift-phone" type="tel" dir="ltr" autoComplete="off" required maxLength={20}
              placeholder="+974 5555 5555" value={gift.phone}
              onChange={event => field("phone", event.target.value)} />
          </div>
          <div className="form-group form-group-full">
            <label htmlFor="gift-card">{text("Gift message (optional)", "رسالة الهدية (اختياري)")}</label>
            <textarea id="gift-card" rows={3} maxLength={250} dir="auto" value={gift.message}
              placeholder={text("Write a personal message.", "اكتب رسالتك هنا.")}
              onChange={event => field("message", event.target.value)} />
          </div>
          <div className="form-group form-group-full">
            <label htmlFor="gift-signature">{text("Sign the card (optional)", "توقيع البطاقة (اختياري)")}</label>
            <input id="gift-signature" autoComplete="off" maxLength={60} dir="auto"
              placeholder={text("Leave blank for no signature", "اتركه فارغاً لبطاقة بدون توقيع")}
              value={gift.signature || ""} onChange={event => field("signature", event.target.value)} />
            <small>{text("Message and signature", "الرسالة والتوقيع")} · {cardMessage.length} / 250</small>
            {cardMessage.length > 250 && <p role="alert">{text("Shorten the message or signature to place your order.",
              "يرجى تقصير الرسالة أو التوقيع لإتمام الطلب.")}</p>}
          </div>
        </div>
        <div className="gift-paper">
          <strong>{text("Gift card · No prices", "بطاقة الهدية · بدون أسعار")}</strong>
          <p dir="auto">{gift.recipient.trim()}</p>
          <p dir="auto" style={{ whiteSpace: "pre-wrap" }}>{cardMessage || text("A gift for you", "هدية لك")}</p>
        </div>
      </>}
    </fieldset>
  );
}
