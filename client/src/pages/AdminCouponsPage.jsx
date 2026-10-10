
import { useEffect, useState } from "react";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const initialForm = {
  code: "",
  discountType: "percentage",
  discountValue: "",
  minSubtotal: "0",
  startsAt: "",
  expiresAt: "",
  maxUses: "",
  isActive: false,
};

const fieldStyle = {
  width: "100%",
  padding: "10px 12px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  font: "inherit",
  boxSizing: "border-box",
};

const labelStyle = {
  display: "flex",
  flexDirection: "column",
  gap: "7px",
  fontWeight: 600,
  fontSize: "14px",
};

const buttonStyle = {
  padding: "10px 16px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 600,
};

function formatMoney(value) {
  return `QAR ${Number(value || 0).toFixed(2)}`;
}

function formatDate(value) {
  if (!value) {
    return "Not set";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleString("en-GB", {
    timeZone: "Asia/Qatar",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] =
    useState("");

  const [busyCouponId, setBusyCouponId] =
    useState(null);

  const [refreshKey, setRefreshKey] = useState(0);

  // Load coupons using the existing admin login.
  useEffect(() => {
    const controller = new AbortController();

    const fetchCoupons = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const token =
          localStorage.getItem("adminToken");

        if (!token) {
          throw new Error(
            "Admin login is required."
          );
        }

        const response = await fetch(
          `${API_URL}/api/coupons/admin`,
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
            data.message ||
              "Could not load discount codes."
          );
        }

        if (!Array.isArray(data.coupons)) {
          throw new Error(
            "Invalid discount code information."
          );
        }

        if (!controller.signal.aborted) {
          setCoupons(data.coupons);
        }
      } catch (error) {
        if (
          !controller.signal.aborted &&
          error.name !== "AbortError"
        ) {
          setLoadError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCoupons();

    return () => {
      controller.abort();
    };
  }, [refreshKey]);

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFormError("");
    setSuccessMessage("");
  };

  // Convert a local date/time input to UTC for MongoDB.
  const convertDate = (value) =>
    value
      ? new Date(value).toISOString()
      : null;

  const handleCreateCoupon = async (event) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setFormError("");
    setSuccessMessage("");

    const discountValue =
      Number(form.discountValue);

    const minSubtotal =
      Number(form.minSubtotal);

    const maxUses =
      form.maxUses.trim() === ""
        ? null
        : Number(form.maxUses);

    if (
      !form.code.trim() ||
      !Number.isFinite(discountValue) ||
      discountValue <= 0
    ) {
      setFormError(
        "Enter a valid code and discount value."
      );
      return;
    }

    if (
      form.discountType === "percentage" &&
      discountValue > 100
    ) {
      setFormError(
        "Percentage discounts cannot exceed 100%."
      );
      return;
    }

    if (
      !Number.isFinite(minSubtotal) ||
      minSubtotal < 0
    ) {
      setFormError(
        "Minimum subtotal cannot be negative."
      );
      return;
    }

    if (
      maxUses !== null &&
      (!Number.isSafeInteger(maxUses) ||
        maxUses < 1)
    ) {
      setFormError(
        "Usage limit must be a positive whole number."
      );
      return;
    }

    if (
      form.startsAt &&
      form.expiresAt &&
      new Date(form.expiresAt) <=
        new Date(form.startsAt)
    ) {
      setFormError(
        "Expiration must be after the start date."
      );
      return;
    }

    setSubmitting(true);

    try {
      const token =
        localStorage.getItem("adminToken");

      if (!token) {
        throw new Error(
          "Admin login is required."
        );
      }

      const response = await fetch(
        `${API_URL}/api/coupons/admin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            code: form.code.trim().toUpperCase(),
            discountType: form.discountType,
            discountValue,
            minSubtotal,
            startsAt: convertDate(form.startsAt),
            expiresAt: convertDate(form.expiresAt),
            maxUses,
            isActive: form.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Could not create discount code."
        );
      }

      setForm(initialForm);

      setSuccessMessage(
        "Discount code created successfully."
      );

      setRefreshKey((current) => current + 1);
    } catch (error) {
      setFormError(
        error.message ||
          "Could not create discount code."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (coupon) => {
    const nextStatus = !coupon.isActive;

    const confirmed = window.confirm(
      nextStatus
        ? `Enable coupon "${coupon.code}"? Customers will be able to use it once checkout discounts are connected.`
        : `Disable coupon "${coupon.code}"?`
    );

    if (!confirmed) {
      return;
    }

    setLoadError("");
    setSuccessMessage("");
    setBusyCouponId(coupon._id);

    try {
      const token =
        localStorage.getItem("adminToken");

      if (!token) {
        throw new Error(
          "Admin login is required."
        );
      }

      const response = await fetch(
        `${API_URL}/api/coupons/admin/${coupon._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: nextStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Could not update discount code."
        );
      }

      setSuccessMessage(
        data.message ||
          "Discount code updated."
      );

      setRefreshKey((current) => current + 1);
    } catch (error) {
      setLoadError(
        error.message ||
          "Could not update discount code."
      );
    } finally {
      setBusyCouponId(null);
    }
  };

  return (
    <main
      className="admin-orders-page"
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "24px",
      }}
    >
      <h1>🎟️ Discount Codes</h1>

      <p style={{ color: "#6b7280" }}>
        Create and manage QatarStore promotions.
      </p>

      {/* Coupon creation form */}
      <section
        style={{
          marginTop: "24px",
          padding: "24px",
          backgroundColor: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
        }}
      >
        <h2 style={{ marginTop: 0 }}>
          Create Discount Code
        </h2>

        <p
          style={{
            color: "#6b7280",
            fontSize: "14px",
          }}
        >
          New coupons are disabled by default.
          Enable them only when you are ready.
        </p>

        <form onSubmit={handleCreateCoupon}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "18px",
            }}
          >
            <label style={labelStyle}>
              Coupon Code
              <input
                type="text"
                value={form.code}
                onChange={(event) =>
                  updateField(
                    "code",
                    event.target.value.toUpperCase()
                  )
                }
                placeholder="WELCOME10"
                minLength={3}
                maxLength={32}
                pattern="[A-Za-z0-9_-]{3,32}"
                required
                style={fieldStyle}
              />
            </label>

            <label style={labelStyle}>
              Discount Type
              <select
                value={form.discountType}
                onChange={(event) =>
                  updateField(
                    "discountType",
                    event.target.value
                  )
                }
                style={fieldStyle}
              >
                <option value="percentage">
                  Percentage (%)
                </option>

                <option value="fixed">
                  Fixed Amount (QAR)
                </option>
              </select>
            </label>

            <label style={labelStyle}>
              Discount Value
              <input
                type="number"
                min="0.01"
                max={
                  form.discountType === "percentage"
                    ? "100"
                    : undefined
                }
                step="0.01"
                value={form.discountValue}
                onChange={(event) =>
                  updateField(
                    "discountValue",
                    event.target.value
                  )
                }
                placeholder={
                  form.discountType === "percentage"
                    ? "10"
                    : "25"
                }
                required
                style={fieldStyle}
              />
            </label>

            <label style={labelStyle}>
              Minimum Subtotal (QAR)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.minSubtotal}
                onChange={(event) =>
                  updateField(
                    "minSubtotal",
                    event.target.value
                  )
                }
                required
                style={fieldStyle}
              />
            </label>

            <label style={labelStyle}>
              Start Date (Optional)
              <input
                type="datetime-local"
                value={form.startsAt}
                onChange={(event) =>
                  updateField(
                    "startsAt",
                    event.target.value
                  )
                }
                style={fieldStyle}
              />
            </label>

            <label style={labelStyle}>
              Expiration Date (Optional)
              <input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(event) =>
                  updateField(
                    "expiresAt",
                    event.target.value
                  )
                }
                style={fieldStyle}
              />
            </label>

            <label style={labelStyle}>
              Maximum Uses (Optional)
              <input
                type="number"
                min="1"
                step="1"
                value={form.maxUses}
                onChange={(event) =>
                  updateField(
                    "maxUses",
                    event.target.value
                  )
                }
                placeholder="Unlimited"
                style={fieldStyle}
              />
            </label>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginTop: "22px",
              fontWeight: 600,
            }}
          >
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) =>
                updateField(
                  "isActive",
                  event.target.checked
                )
              }
            />

            Enable this coupon immediately
          </label>

          {formError && (
            <p
              role="alert"
              style={{
                color: "#b91c1c",
                marginTop: "16px",
              }}
            >
              {formError}
            </p>
          )}

          {successMessage && (
            <p
              role="status"
              style={{
                color: "#047857",
                marginTop: "16px",
              }}
            >
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{
              ...buttonStyle,
              marginTop: "20px",
              backgroundColor: "#0f766e",
              color: "#ffffff",
              opacity: submitting ? 0.6 : 1,
            }}
          >
            {submitting
              ? "Creating..."
              : "Create Discount Code"}
          </button>
        </form>
      </section>

      {/* Existing coupons */}
      <section
        style={{
          marginTop: "28px",
          padding: "24px",
          backgroundColor: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <h2 style={{ margin: 0 }}>
            Existing Discount Codes
          </h2>

          <button
            type="button"
            onClick={() =>
              setRefreshKey((current) => current + 1)
            }
            style={{
              ...buttonStyle,
              backgroundColor: "#e5e7eb",
            }}
          >
            Refresh
          </button>
        </div>

        {loading && (
          <p>Loading discount codes...</p>
        )}

        {loadError && (
          <p
            role="alert"
            style={{ color: "#b91c1c" }}
          >
            {loadError}
          </p>
        )}

        {!loading &&
          !loadError &&
          coupons.length === 0 && (
            <p style={{ color: "#6b7280" }}>
              No discount codes created yet.
            </p>
          )}

        {!loading && coupons.length > 0 && (
          <div
            style={{
              display: "grid",
              gap: "14px",
              marginTop: "20px",
            }}
          >
            {coupons.map((coupon) => (
              <article
                key={coupon._id}
                style={{
                  padding: "18px",
                  border: "1px solid #e5e7eb",
                  borderRadius: "10px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div>
                    <h3
                      style={{
                        margin: "0 0 8px",
                        fontSize: "20px",
                      }}
                    >
                      {coupon.code}
                    </h3>

                    <strong>
                      {coupon.discountType === "percentage"
                        ? `${coupon.discountValue}% OFF`
                        : `${formatMoney(coupon.discountValue)} OFF`}
                    </strong>
                  </div>

                  <span
                    style={{
                      padding: "6px 12px",
                      borderRadius: "999px",
                      backgroundColor: coupon.isActive
                        ? "#dcfce7"
                        : "#f3f4f6",
                      color: coupon.isActive
                        ? "#166534"
                        : "#4b5563",
                      fontWeight: 600,
                    }}
                  >
                    {coupon.isActive
                      ? "Enabled"
                      : "Disabled"}
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "12px",
                    marginTop: "18px",
                    color: "#4b5563",
                    fontSize: "14px",
                  }}
                >
                  <div>
                    <strong>Minimum Subtotal</strong>
                    <p>
                      {formatMoney(coupon.minSubtotal)}
                    </p>
                  </div>

                  <div>
                    <strong>Usage</strong>
                    <p>
                      {coupon.usedCount || 0} /{" "}
                      {coupon.maxUses ?? "Unlimited"}
                    </p>
                  </div>

                  <div>
                    <strong>Starts</strong>
                    <p>
                      {formatDate(coupon.startsAt)}
                    </p>
                  </div>

                  <div>
                    <strong>Expires</strong>
                    <p>
                      {formatDate(coupon.expiresAt)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    busyCouponId === coupon._id
                  }
                  onClick={() =>
                    handleToggleStatus(coupon)
                  }
                  style={{
                    ...buttonStyle,
                    marginTop: "10px",
                    backgroundColor: coupon.isActive
                      ? "#fee2e2"
                      : "#dcfce7",
                    color: coupon.isActive
                      ? "#991b1b"
                      : "#166534",
                  }}
                >
                  {busyCouponId === coupon._id
                    ? "Updating..."
                    : coupon.isActive
                    ? "Disable Coupon"
                    : "Enable Coupon"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminCouponsPage;
