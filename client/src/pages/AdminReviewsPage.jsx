
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import "./AdminReviews.css";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const REVIEW_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function AdminReviewsPage() {
  const [statusFilter, setStatusFilter] =
    useState("pending");

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [updatingId, setUpdatingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] =
    useState("");

  const [query, setQuery] = useState("");
  const [stars, setStars] = useState("");
  const [language, setLanguage] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Load reviews from the protected Admin API.
  useEffect(() => {
    const controller = new AbortController();

    const fetchReviews = async () => {
      setLoading(true);
      setError("");
      setReviews([]);
      setActionError("");
      setSuccessMessage("");

      try {
        const token = localStorage.getItem("adminToken");

        if (!token) {
          throw new Error(
            "Admin session not found. Please sign in again."
          );
        }

        const response = await fetch(
          `${API_URL}/api/reviews/admin?status=${statusFilter}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load reviews."
          );
        }

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid review information received."
          );
        }

        if (!controller.signal.aborted) {
          setReviews(data);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setError(
            fetchError.message ||
              "Could not load customer reviews."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchReviews();

    return () => {
      controller.abort();
    };
  }, [statusFilter, refresh]);

  // Approve, reject, or return a review to pending.
  const updateReviewStatus = async (
    reviewId,
    newStatus
  ) => {
    if (updatingId) return;

    setUpdatingId(reviewId);
    setActionError("");
    setSuccessMessage("");

    try {
      const token = localStorage.getItem("adminToken");

      if (!token) {
        throw new Error(
          "Admin session not found. Please sign in again."
        );
      }

      const response = await fetch(
        `${API_URL}/api/reviews/admin/${encodeURIComponent(
          reviewId
        )}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Could not update review status."
        );
      }

      // Remove the review from its previous status list.
      setReviews((previous) =>
        previous.filter(
          (review) => review._id !== reviewId
        )
      );

      const actionLabels = {
        approved: "approved",
        rejected: "rejected",
        pending: "returned to pending",
      };

      setSuccessMessage(
        `Review ${actionLabels[newStatus]} successfully.`
      );
    } catch (updateError) {
      setActionError(
        updateError.message ||
          "Could not update review status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const formatReviewDate = (dateValue) => {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "Unknown date";
    }

    return date.toLocaleString("en-GB", {
      timeZone: "Asia/Qatar",
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const term = query.trim().toLowerCase();
  const results = reviews.filter(review =>
    (!stars || Number(review.rating) === Number(stars)) &&
    (!language || review.language === language) &&
    [review.product?.name, review.product?.nameAr, review.comment].some(value =>
      String(value || "").toLowerCase().includes(term)
    )
  );
  const actions = {
    approved: "Approve",
    rejected: "Reject",
    pending: "Return to pending",
  };
  const busy = Boolean(updatingId);
  return (
    <main className="ms-reviews">
      <div className="mr-heading">
        <div>
          <small>MARSA SELECT / ADMIN</small>
          <h1>Customer reviews</h1>
        </div>
        <button type="button" disabled={busy || loading} onClick={() => setRefresh(n => n + 1)}>
          Refresh reviews
        </button>
      </div>
      <div className="mr-tools">
        <div className="mr-tabs" role="group" aria-label="Review status">
          {REVIEW_STATUSES.map(({ value, label }) => (
            <button type="button" key={value} aria-pressed={statusFilter === value}
              disabled={busy} onClick={() => setStatusFilter(value)}>{label}</button>
          ))}
        </div>
        <label>Find a review
          <input type="search" value={query} placeholder="Product name or review text"
            onChange={event => setQuery(event.target.value)} />
        </label>
        <label>Rating
          <select value={stars} onChange={event => setStars(event.target.value)}>
            <option value="">All ratings</option>
            {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} {n === 1 ? "star" : "stars"}</option>)}
          </select>
        </label>
        <label>Language
          <select value={language} onChange={event => setLanguage(event.target.value)}>
            <option value="">All languages</option>
            <option value="en">English</option>
            <option value="ar">Arabic</option>
          </select>
        </label>
        <button type="button" disabled={!query && !stars && !language}
          onClick={() => { setQuery(""); setStars(""); setLanguage(""); }}>Reset</button>
      </div>
      {actionError && <p role="alert">{actionError}</p>}
      {successMessage && <p role="status" className="mr-success">{successMessage}</p>}
      {loading ? <p role="status">Loading {statusFilter} reviews…</p> :
        error ? <p role="alert">{error}</p> : (
          <>
            <p aria-live="polite">{results.length} of {reviews.length} {statusFilter} {reviews.length === 1 ? "review" : "reviews"} · Qatar time</p>
            {!results.length && (
              <div className="mr-empty">
                {reviews.length ? "No matches. Reset the filters or try another search."
                  : statusFilter === "pending" ? "No reviews awaiting approval. Check Approved to see published reviews."
                    : `No ${statusFilter} reviews yet.`}
              </div>
            )}
            {results.map(review => {
              const name = review.product?.name || "Deleted product";
              const slug = review.product?.slug;
              const rating = Math.max(0, Math.min(5, Math.trunc(Number(review.rating) || 0)));
              return (
                <article key={review._id} aria-busy={updatingId === review._id}>
                  <header>
                    <div>
                      <h2>{slug ? <Link to={`/products/${slug}`}>{name}</Link> : name}</h2>
                      <span className="mr-verified">✓ Verified purchase</span>
                    </div>
                    <span className="mr-badge" data-state={review.status}>{review.status}</span>
                  </header>
                  <div className="mr-rating">
                    <span aria-hidden="true">{"★".repeat(rating)}{"☆".repeat(5 - rating)}</span>
                    <strong>{rating} / 5</strong>
                  </div>
                  <blockquote lang={review.language === "ar" ? "ar" : "en"} dir="auto">
                    {review.comment}
                  </blockquote>
                  <div className="mr-bottom">
                    <span>{formatReviewDate(review.createdAt)} · {review.language === "ar" ? "Arabic" : "English"}</span>
                    <div className="mr-actions">
                      {updatingId === review._id && <span role="status">Saving…</span>}
                      {Object.entries(actions).map(([next, title]) => next !== review.status && (
                        <button key={next} type="button" data-action={next} disabled={busy}
                          onClick={() => updateReviewStatus(review._id, next)}>{title}</button>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </>
        )}
    </main>
  );
}

export default AdminReviewsPage;
