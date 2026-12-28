import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import printCss from "./OrderPrint.css?inline";

const formats = {
  invoice: "A4 invoice",
  thermal: "80 mm receipt",
  packing: "Packing slip",
  gift: "Gift receipt",
  greeting: "Greeting card · A4",
  mini: "Greeting card · 80 mm",
};
const money = value => `QAR ${Number(value ?? 0).toFixed(2)}`;
const isCard = kind => kind === "greeting" || kind === "mini";
const priced = kind => ["invoice","thermal","screen"].includes(kind);

function GreetingCard({ recipient, message, mini }) {
  const arabic = /[ء-ي]/.test(message || recipient);
  return <div className={mini ? "paper roll keepsake" : "paper keepsake"} lang={arabic ? "ar" : "en"}>
    <div className="keepsake-border">
      <svg width="118" height="38" viewBox="0 0 118 38" aria-hidden="true" fill="none"
        stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
        <path d="M2 26h32Q53 26 59 9Q65 26 84 26h32M56 20Q29 -3 34 13Q37 22 56 20ZM62 20Q89 -3 84 13Q81 22 62 20ZM59 21Q56 27 48 34M59 21Q62 27 70 34"/>
        <circle cx="59" cy="20" r="3"/>
      </svg>
      <h1 dir="auto">{recipient}</h1>
      <div className="keepsake-message">{(message || (arabic ? "هدية لك" : "A gift for you")).split(/\r?\n/).map((line,i) =>
        <div key={i} dir="auto">{line || "\u00a0"}</div>)}</div>
      <div className="keepsake-mark">MARSA <span>SELECT</span></div>
    </div>
  </div>;
}

export function OrderLines({ order, kind }) {
  return (
    <div className="od-lines">
      {order.items.map((item, index) => (
        <div className="od-item" key={index}>
          {kind === "screen" && item.image && (
            <img src={item.image} alt="" onError={event => { event.currentTarget.hidden = true; }} />
          )}
          {kind === "packing" && <span className="od-check" />}
          <div className="od-description">
            <strong dir="auto">{item.name}</strong>
            {(item.variantSize || item.variantColor) && (
              <div dir="auto">{[item.variantSize, item.variantColor].filter(Boolean).join(" · ")}</div>
            )}
            <div>Qty {item.quantity}{priced(kind) && ` × ${money(item.price)}`}</div>
          </div>
          {priced(kind) && <strong>{money(Number(item.price) * Number(item.quantity))}</strong>}
        </div>
      ))}
    </div>
  );
}

export function OrderTotals({ order }) {
  const collect = order.paymentMethod === "cod" && order.paymentStatus === "pending" &&
    order.orderStatus !== "cancelled";
  return (
    <div className="od-totals">
      <div><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
      {Number(order.discountAmount) > 0 && (
        <div><span>Discount {order.couponCode}</span><span>−{money(order.discountAmount)}</span></div>
      )}
      <div><span>Delivery</span><span>{money(order.deliveryFee)}</span></div>
      <div className="od-total"><span>Total</span><strong>{money(order.total)}</strong></div>
      {collect && <div><span>Collect on delivery</span><strong>{money(order.total)}</strong></div>}
    </div>
  );
}

function DocumentBody({ order, kind, date, status }) {
  if (isCard(kind)) return order.gift ? <GreetingCard recipient={order.gift.recipient}
    message={order.gift.message} mini={kind === "mini"} /> : null;
  const number = String(order.orderNumber ?? "");
  const publicNumber = /^[1-9][0-9]{5}$/.test(number);
  const units = order.items.reduce((sum, item) => sum + Number(item.quantity), 0);
  const packing = kind === "packing";
  const gift = kind === "gift";
  const thermal = kind === "thermal" || gift;
  const tracking = publicNumber && priced(kind) && window.location.protocol === "https:" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)
    ? window.location.origin + "/track-order#order=" + number : "";
  return (
    <div className={thermal ? "paper roll" : "paper sheet"}>
      <div className="brand">
        {!thermal && <img alt="" src="/marsa.webp" />}
        <div>MARSA <span>SELECT</span></div>
      </div>
      <h1>{{invoice:"Invoice", thermal:"Receipt", packing:"Packing slip", gift:"Gift receipt"}[kind]}</h1>
      {publicNumber && <strong>Order #{number}</strong>}
      {!publicNumber && <strong>Legacy order</strong>}
      <div>{date} · Qatar time</div>
      {order.orderStatus === "cancelled" && <h2>CANCELLED</h2>}
      {!gift && (
        <div className="facts">
          {kind === "invoice" || packing ? (
            <div>
              {packing && order.delivery?.requestedWindow &&
                <p><strong>Requested delivery · {order.delivery.requestedWindow} (Qatar)</strong></p>}
              {packing && order.paymentMethod === "bank_transfer" && <p><strong>
                {order.orderStatus === "cancelled" || order.paymentStatus !== "paid"
                  ? "HOLD · Do not dispatch or collect cash"
                  : "PREPAID · Do not collect payment"}
              </strong></p>}
              {packing && order.gift && <strong>GIFT · Include the price-free gift receipt</strong>}
              <div dir="auto">{packing && order.gift ? order.gift.recipient : order.customer?.fullName}</div>
              {packing && <div dir="ltr">{order.gift?.phone || order.customer?.phone}</div>}
              <div dir="auto">{order.delivery?.area}</div>
              <div dir="auto">{order.delivery?.address}</div>
              {packing && order.delivery?.notes && <div dir="auto">{order.delivery.notes}</div>}
            </div>
          ) : null}
          {priced(kind) && <div>
            <div>{status}</div>
            <div>{order.paymentMethod === "cod" ? "Cash on delivery" : order.paymentMethod === "bank_transfer" ? "Bank transfer" : "Online payment"}</div>
            <strong className="payment">Payment · {order.paymentStatus}</strong>
          </div>}
        </div>
      )}
      {gift && order.gift && <div className="gift-note">
        <strong dir="auto">{order.gift.recipient}</strong>
        {order.gift.message && <div dir="auto">{order.gift.message}</div>}
      </div>}
      <OrderLines order={order} kind={kind} />
      {priced(kind) && <OrderTotals order={order} />}
      {packing ? (
        <div className="end">
          <strong>{units} {units === 1 ? "unit" : "units"}</strong>
          <p>Packed by ____________________　 Checked by ____________________</p>
        </div>
      ) : (
        <div className="end">
          {tracking && <div className="qr">
            <QRCodeSVG value={tracking} size={108} level="M" marginSize={4} />
            <div>Scan to track your order</div>
          </div>}
          <strong>{gift ? "A gift for you" : "Thank you for shopping with MARSA SELECT"}</strong>
          <div>Customer support · +974 71437270</div>
        </div>
      )}
    </div>
  );
}

function Preview({ kind, onClose, ...props }) {
  const modal = useRef(null);
  const frame = useRef(null);
  const [body, setBody] = useState(null);
  const [error, setError] = useState("");
  const thermal = kind === "thermal" || kind === "gift" || kind === "mini";
  useEffect(() => {
    const dialog = modal.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const print = () => {
    try {
      frame.current.contentWindow.focus();
      frame.current.contentWindow.print();
    } catch {
      setError("Printing was blocked. Check your browser print settings.");
    }
  };
  // Print only this frame. Admin navigation, actions and private credentials
  // never enter the print document. The thermal driver sets the roll length.
  const page = thermal ? "size:auto;margin:0" : "size:A4 portrait;margin:15mm";
  const source = `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <title>MARSA SELECT - ${formats[kind]}</title>
    <style>${printCss} @page { ${page} }</style></head><body></body></html>`;
  return (
    <dialog ref={modal} aria-labelledby="od-title" className="od-modal"
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <div className="od-heading">
        <h2 id="od-title">{formats[kind]}</h2>
        <div className="od-actions">
          <button type="button" onClick={onClose}>Close</button>
          <button type="button" className="od-print" onClick={print} disabled={!body}>Print / Save PDF</button>
        </div>
      </div>
      <p>{thermal ? "Select 80 mm roll paper in the printer driver, no margins and 100% scale."
        : kind === "greeting" ? "Choose A4 portrait at 100% scale. Trim along the outer border."
        : "Choose A4 portrait and your printer or Save as PDF."} Turn off browser headers and footers.</p>
      {error && <p role="alert">{error}</p>}
      <iframe ref={frame} title={formats[kind]} srcDoc={source}
        onLoad={event => setBody(event.currentTarget.contentDocument.body)} />
      {body && createPortal(<DocumentBody kind={kind} {...props} />, body)}
    </dialog>
  );
}

export default function OrderDocuments({ busy, ...props }) {
  const [kind, setKind] = useState("");
  return (
    <div className="od-actions" role="group" aria-label="Order documents">
      {Object.entries(formats).filter(([key]) => !isCard(key) || (props.order.gift && props.order.orderStatus !== "cancelled")).map(([key, label]) => (
        <button type="button" key={key} disabled={busy}
          onClick={() => setKind(key)}>{props.order.gift && priced(key) ? label + " · Buyer" : label}</button>
      ))}
      {kind && <Preview kind={kind} {...props} onClose={() => setKind("")} />}
    </div>
  );
}
