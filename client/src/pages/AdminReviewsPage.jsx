
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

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
  }, [statusFilter]);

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

  const buttonStyle = (background, disabled) => ({
    padding: "10px 16px",
    border: "none",
    borderRadius: "8px",
    color: "#ffffff",
    background: disabled ? "#9ca3af" : background,
    fontSize: "13px",
    fontWeight: "600",
    cursor: disabled ? "wait" : "pointer",
  });

  return (
    <main className="admin-orders-page">
      {/* Page heading */}
      <div className="admin-orders-heading">
        <p className="section-eyebrow">
          ADMIN
        </p>

        <h1>Customer Reviews</h1>

        <p>
          Review and moderate verified customer feedback.
        </p>
      </div>

      {/* Review status filters */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          marginBottom: "24px",
        }}
      >
        {REVIEW_STATUSES.map((filter) => {
          const active =
            statusFilter === filter.value;

          return (
            <button
              key={filter.value}
              type="button"
              onClick={() =>
                setStatusFilter(filter.value)
              }
              disabled={Boolean(updatingId)}
              aria-pressed={active}
              style={{
                padding: "11px 18px",
                borderRadius: "8px",
                border: active
                  ? "1px solid #0f766e"
                  : "1px solid #d1d5db",
                background: active
                  ? "#0f766e"
                  : "#ffffff",
                color: active
                  ? "#ffffff"
                  : "#374151",
                fontWeight: "600",
                cursor: updatingId
                  ? "wait"
                  : "pointer",
              }}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Feedback messages */}
      {actionError && (
        <p
          role="alert"
          style={{
            color: "#b91c1c",
            marginBottom: "18px",
          }}
        >
          {actionError}
        </p>
      )}

      {successMessage && (
        <p
          role="status"
          style={{
            color: "#047857",
            marginBottom: "18px",
          }}
        >
          ✅ {successMessage}
        </p>
      )}

      {/* Loading */}
      {loading ? (
        <p>Loading {statusFilter} reviews...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <p
            style={{
              marginBottom: "20px",
              color: "#6b7280",
            }}
          >
            {reviews.length} {statusFilter}{" "}
            {reviews.length === 1
              ? "review"
              : "reviews"}{" "}
            found
          </p>

          {reviews.length === 0 ? (
            <div
              style={{
                padding: "24px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                background: "#ffffff",
              }}
            >
              <p style={{ margin: 0 }}>
                No {statusFilter} reviews found.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              {reviews.map((review) => {
                const isUpdating =
                  updatingId === review._id;

                const productName =
                  review.product?.name ||
                  "Deleted Product";

                const productSlug =
                  review.product?.slug;

                return (
                  <article
                    key={review._id}
                    style={{
                      padding: "22px",
                      border: "1px solid #e5e7eb",
                      borderRadius: "12px",
                      background: "#ffffff",
                    }}
                  >
                    {/* Product name */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        gap: "12px",
                      }}
                    >
                      <div>
                        <h2
                          style={{
                            fontSize: "19px",
                            margin: "0 0 8px",
                          }}
                        >
                          {productSlug ? (
                            <Link
                              to={`/products/${productSlug}`}
                            >
                              {productName}
                            </Link>
                          ) : (
                            productName
                          )}
                        </h2>

                        <span
                          style={{
                            fontSize: "12px",
                            color: "#047857",
                            fontWeight: "600",
                          }}
                        >
                          ✓ Verified Purchase
                        </span>
                      </div>

                      <span
                        style={{
                          padding: "6px 12px",
                          borderRadius: "999px",
                          background: "#f3f4f6",
                          fontSize: "12px",
                          textTransform: "capitalize",
                        }}
                      >
                        {review.status}
                      </span>
                    </div>

                    {/* Rating */}
                    <div
                      aria-label={`${review.rating} out of 5 stars`}
                      style={{
                        color: "#f59e0b",
                        fontSize: "26px",
                        marginTop: "18px",
                      }}
                    >
                      {"★".repeat(review.rating)}
                      <span
                        style={{ color: "#d1d5db" }}
                      >
                        {"★".repeat(5 - review.rating)}
                      </span>
                    </div>

                    <p
                      style={{
                        fontSize: "13px",
                        color: "#6b7280",
                        marginTop: "4px",
                      }}
                    >
                      {review.rating} / 5
                    </p>

                    {/* Review comment */}
                    <p
                      dir={
                        review.language === "ar"
                          ? "rtl"
                          : "ltr"
                      }
                      style={{
                        lineHeight: 1.8,
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        marginTop: "16px",
                        marginBottom: "16px",
                      }}
                    >
                      {review.comment}
                    </p>

                    {/* Review details */}
                    <p
                      style={{
                        fontSize: "12px",
                        color: "#6b7280",
                        marginBottom: "18px",
                      }}
                    >
                      {formatReviewDate(
                        review.createdAt
                      )}{" "}
                      ·{" "}
                      {review.language === "ar"
                        ? "Arabic"
                        : "English"}
                    </p>

                    {/* Moderation buttons */}
                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        flexWrap: "wrap",
                      }}
                    >
                      {review.status !== "approved" && (
                        <button
                          type="button"
                          disabled={Boolean(updatingId)}
                          onClick={() =>
                            updateReviewStatus(
                              review._id,
                              "approved"
                            )
                          }
                          style={buttonStyle(
                            "#047857",
                            Boolean(updatingId)
                          )}
                        >
                          {isUpdating
                            ? "Saving..."
                            : "✓ Approve"}
                        </button>
                      )}

                      {review.status !== "rejected" && (
                        <button
                          type="button"
                          disabled={Boolean(updatingId)}
                          onClick={() =>
                            updateReviewStatus(
                              review._id,
                              "rejected"
                            )
                          }
                          style={buttonStyle(
                            "#b91c1c",
                            Boolean(updatingId)
                          )}
                        >
                          {isUpdating
                            ? "Saving..."
                            : "✕ Reject"}
                        </button>
                      )}

                      {review.status !== "pending" && (
                        <button
                          type="button"
                          disabled={Boolean(updatingId)}
                          onClick={() =>
                            updateReviewStatus(
                              review._id,
                              "pending"
                            )
                          }
                          style={buttonStyle(
                            "#4b5563",
                            Boolean(updatingId)
                          )}
                        >
                          {isUpdating
                            ? "Saving..."
                            : "Return to Pending"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default AdminReviewsPage;
