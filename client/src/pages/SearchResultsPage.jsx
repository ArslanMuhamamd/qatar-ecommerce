import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Collection from "../components/MarsaProductGrid.jsx";
import { useProducts } from "../components/useProducts.js";

// Common category keywords in English and Arabic.
const CATEGORY_KEYWORDS = {
  perfumes: [
    "perfume",
    "perfumes",
    "fragrance",
    "scent",
    "عطر",
    "عطور",
  ],
  flowers: [
    "flower",
    "flowers",
    "rose",
    "roses",
    "bouquet",
    "ورد",
    "ورود",
    "زهور",
  ],
  beauty: [
    "beauty",
    "makeup",
    "cosmetics",
    "مكياج",
    "تجميل",
  ],
  gifts: [
    "gift",
    "gifts",
    "present",
    "هدية",
    "هدايا",
  ],
  toys: [
    "toy",
    "toys",
    "game",
    "games",
    "لعبة",
    "العاب",
  ],
  "mobile-accessories": [
    "mobile",
    "phone",
    "charger",
    "case",
    "accessories",
    "هاتف",
    "جوال",
    "شاحن",
    "اكسسوارات",
  ],
};

// Normalize English and Arabic text for searching.
function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Count character differences between two strings.
function getEditDistance(first, second) {
  if (first === second) {
    return 0;
  }

  const previous = Array.from(
    { length: second.length + 1 },
    (_, index) => index
  );

  for (let i = 1; i <= first.length; i += 1) {
    const current = [i];

    for (let j = 1; j <= second.length; j += 1) {
      const cost =
        first[i - 1] === second[j - 1] ? 0 : 1;

      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost
      );
    }

    for (
      let j = 0;
      j < current.length;
      j += 1
    ) {
      previous[j] = current[j];
    }
  }

  return previous[second.length];
}

// Allow a small number of spelling errors.
function isCloseMatch(query, candidate) {
  const search = normalizeSearchText(query);
  const value = normalizeSearchText(candidate);

  if (!search || !value || search.length < 3) {
    return false;
  }

  const allowedEdits =
    search.length >= 6 ? 2 : 1;

  const possibleWords = [
    value,
    ...value.split(/\s+/),
  ];

  return possibleWords.some((word) => {
    if (
      Math.abs(word.length - search.length) >
      allowedEdits
    ) {
      return false;
    }

    return (
      getEditDistance(search, word) <=
      allowedEdits
    );
  });
}

function SearchResultsPage() {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();

  const query = (
    searchParams.get("q") || ""
  ).trim();

  const {products, loading, error} = useProducts();
  const arabic = i18n.language?.startsWith("ar");
  const getSearchTerms = (product) => {
    const categoryEnglish = i18n.t(
      `categoryNames.${product.category}`,
      {
        lng: "en",
        defaultValue: product.category,
      }
    );

    const categoryArabic = i18n.t(
      `categoryNames.${product.category}`,
      {
        lng: "ar",
        defaultValue: product.category,
      }
    );

    return [
      product.name,
      product.nameAr,
      product.brand,
      product.category,
      categoryEnglish,
      categoryArabic,
      product.description,
      product.descriptionAr,
      ...(CATEGORY_KEYWORDS[product.category] || []),
    ].filter(Boolean);
  };

  const normalizedQuery =
    normalizeSearchText(query);

  // First try normal matching.
  const exactMatches = query
    ? products.filter((product) =>
        getSearchTerms(product).some((term) =>
          normalizeSearchText(term).includes(
            normalizedQuery
          )
        )
      )
    : [];

  // Only use spelling correction when there are
  // no normal search results.
  const closestMatches =
    query && exactMatches.length === 0
      ? products.filter((product) =>
          getSearchTerms(product).some((term) =>
            isCloseMatch(query, term)
          )
        )
      : [];

  const showingClosestMatches =
    exactMatches.length === 0 &&
    closestMatches.length > 0;

  const matchingProducts =
    exactMatches.length > 0
      ? exactMatches
      : closestMatches;

  return <Collection initialRequest={query} key={query} products={matchingProducts} loading={loading} error={error}
    title={query || t("search.heading")} eyebrow={t("search.heading")}
    empty={t(query ? "search.noMatches" : "search.enterSearch")}
    notice={showingClosestMatches ? (arabic
      ? "لم نجد تطابقاً تاماً. إليك أقرب النتائج."
      : "No exact matches. Here are the closest results.") : ""} />;
}

export default SearchResultsPage;
