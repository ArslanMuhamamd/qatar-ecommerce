
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function ProductRatingSummary({ productId }) {
  const { i18n } = useTranslation();
  const isArabic = i18n.language?.startsWith("ar");

  const [rating, setRating] = useState(null);

  useEffect(() => {
    if (!productId) {
      setRating(null);
      return;
    }

    const controller = new AbortController();

    const fetchRating = async () => {
      setRating(null);

      try {
        const response = await fetch(
          `${API_URL}/api/reviews/product/${encodeURIComponent(
            productId
          )}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        const count = Number(data.reviewCount);
        const average = Number(data.averageRating);

        if (
          !controller.signal.aborted &&
          Number.isFinite(count) &&
          count > 0 &&
          Number.isFinite(average) &&
          average >= 0 &&
          average <= 5
        ) {
          setRating({
            average,
            count,
          });
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.warn(
            "Could not load product rating:",
            error.message
          );
        }
      }
    };

    fetchRating();

    return () => controller.abort();
  }, [productId]);

  // Don't show empty stars when there are no approved reviews.
  if (!rating) {
    return null;
  }

  const filledStars = Math.round(rating.average);

  return (
    <div
      aria-label={
        isArabic
          ? `التقييم ${rating.average.toFixed(1)} من 5، عدد المراجعات ${rating.count}`
          : `Rated ${rating.average.toFixed(1)} out of 5 from ${rating.count} reviews`
      }
      style={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "6px",
        margin: "6px 0 10px",
        fontSize: "13px",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          color: "#f59e0b",
          letterSpacing: "1px",
          whiteSpace: "nowrap",
        }}
      >
        {"★".repeat(filledStars)}
        <span style={{ color: "#d1d5db" }}>
          {"★".repeat(5 - filledStars)}
        </span>
      </span>

      <strong>{rating.average.toFixed(1)}</strong>

      <span style={{ color: "#6b7280" }}>
        ({rating.count}{" "}
        {isArabic
          ? "مراجعة"
          : rating.count === 1
          ? "review"
          : "reviews"})
      </span>
    </div>
  );
}

export default ProductRatingSummary;
