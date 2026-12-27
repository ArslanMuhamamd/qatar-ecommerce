import { useTranslation } from "react-i18next";
import "./OfferInvite.css";

// Keep the vendor SDK outside the storefront and confirmation page.
function useOfferLanguage() {
  return useTranslation().i18n.language?.startsWith("ar") ? "ar" : "en";
}
export function OfferLink() {
  const lang = useOfferLanguage();
  return <a referrerPolicy="no-referrer" href={`/alerts/index.html?lang=${lang}`}>
    {lang === "ar" ? "إدارة تنبيهات العروض" : "Manage offer alerts"}
  </a>;
}
export function OfferInvite() {
  const lang = useOfferLanguage();
  const ar = lang === "ar";
  return (
    <section className="ms-invite">
      <div>
        <h2>{ar ? "عروض مرسى سيليكت" : "Offers from MARSA SELECT"}</h2>
        <p>{ar ? "اختر تلقي تنبيهات المتصفح عن التخفيضات وعروض رمضان والعيد. يمكنك إيقافها في أي وقت."
          : "Get optional browser alerts for special offers, Ramadan and Eid. Turn them off anytime."}</p>
      </div>
      <a referrerPolicy="no-referrer" href={`/alerts/index.html?lang=${lang}`}>
        {ar ? "خيارات التنبيهات" : "Choose alerts"}
      </a>
    </section>
  );
}
export function OfferNotice() {
  const ar = useOfferLanguage() === "ar";
  return <section style={{marginBlock:24}}>
    <h2>{ar ? "تنبيهات العروض" : "Promotional notifications"}</h2>
    <p>{ar ? "تنبيهات المتصفح اختيارية ولا ترتبط بالشراء. عند الموافقة، نستخدم OneSignal لمعالجة معرّف اشتراك المتصفح وبيانات الجهاز واللغة وتفضيلات التنبيهات لإرسال العروض. يمكنك إلغاء الاشتراك من هذا المتصفح أو التواصل معنا لطلب المساعدة أو حذف البيانات."
      : "Browser promotions are optional and separate from purchases. With your permission, we use OneSignal to process a browser subscription identifier, device data, language and notification preferences to deliver offers. Unsubscribe on this browser or contact us for help or deletion requests."}</p>
    <OfferLink /> · <a href="/contact">{ar ? "تواصل معنا" : "Contact us"}</a>
  </section>;
}
