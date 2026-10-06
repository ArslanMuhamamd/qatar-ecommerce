import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import ar from "./locales/ar.json";

const savedLanguage =
  localStorage.getItem("qatarstore-language");

const initialLanguage =
  savedLanguage === "ar" ? "ar" : "en";

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: en,
      },
      ar: {
        translation: ar,
      },
    },

    lng: initialLanguage,
    fallbackLng: "en",

    interpolation: {
      escapeValue: false,
    },
  });

const updateDocumentLanguage = (language) => {
  const isArabic = language === "ar";

  document.documentElement.lang =
    isArabic ? "ar" : "en";

  document.documentElement.dir =
    isArabic ? "rtl" : "ltr";

  localStorage.setItem(
    "qatarstore-language",
    isArabic ? "ar" : "en"
  );
};

updateDocumentLanguage(i18n.language);

i18n.on(
  "languageChanged",
  updateDocumentLanguage
);

export default i18n;