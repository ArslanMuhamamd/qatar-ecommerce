import "./DeliveryProgress.css";

export default function DeliveryProgress({ quote, cents, arabic, cart = false }) {
  if (!Number.isSafeInteger(cents) || cents < 0 ||
      !Number.isFinite(quote?.freeAt) || quote.freeAt <= 0 ||
      (!cart && !(quote.deliveryFee > 0))) return null;

  const target = Math.round(Math.max(quote.freeAt, quote.minimum ?? 0) * 100);
  if (!Number.isSafeInteger(target) || target <= 0) return null;
  const remaining = Math.max(0, target - cents);
  const done = remaining === 0;
  const percent = done ? 100 : Math.min(99, Math.round(100 * cents / target));
  const money = value => new Intl.NumberFormat(arabic ? "ar-QA" : "en-GB", {
    style: "currency", currency: "QAR", currencyDisplay: arabic ? "symbol" : "code",
    minimumFractionDigits: value % 100 ? 2 : 0,
  }).format(value / 100);
  const message = done
    ? (arabic ? "أصبح التوصيل مجانياً!" : "You’ve unlocked free delivery!")
    : arabic ? "أضف " + money(remaining) + " لتحصل على توصيل مجاني" :
      "Add " + money(remaining) + " for free delivery";
  return (
    <div className="marsa-progress" data-complete={done} dir={arabic ? "rtl" : "ltr"}>
      <div className="mp-heading">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {done ? <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></> :
            <path d="M2 17V5h12v12H8m6-9h4l4 5v4h-2m-6 0h2M4 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0m12 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0"/>}
        </svg>
        <strong role="status" aria-atomic="true">{message}</strong>
        <span aria-hidden="true">{percent}%</span>
      </div>
      <progress max={target} value={Math.min(cents,target)}
        aria-label={arabic ? "التقدم نحو التوصيل المجاني" : "Free delivery progress"}
        aria-valuetext={message} />
      <div className="mp-caption">
        {arabic ? "توصيل مجاني للطلبات من " : "Free from "}<bdi>{money(target)}</bdi>
        {arabic ? " بعد الخصومات." : " after discounts."}
        {cart && !done && (arabic ? " قد يكون التوصيل مجانياً في منطقتك." :
          " Some areas may already qualify.")}
      </div>
    </div>
  );
}
