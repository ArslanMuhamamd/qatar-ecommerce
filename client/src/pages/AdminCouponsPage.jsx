
import { useEffect, useState } from "react";

import "./AdminCoupons.css";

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

function discountLabel(coupon) {
  return coupon.discountType === "percentage"
    ? `${Number(coupon.discountValue)}% off`
    : `${formatMoney(coupon.discountValue)} off`;
}

function couponState(coupon, now) {
  if (!coupon.isActive) return "Disabled";
  if (coupon.expiresAt && Date.parse(coupon.expiresAt) <= now) return "Expired";
  if (coupon.maxUses != null && Number(coupon.usedCount || 0) >= Number(coupon.maxUses)) return "Limit reached";
  if (coupon.startsAt && Date.parse(coupon.startsAt) > now) return "Scheduled";
  return "Active";
}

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

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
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
          setNow(Date.now());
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

  // Interpret the wall clock in Qatar (UTC+03:00) on every device.
  const convertDate = (value) =>
    value
      ? new Date(value + "+03:00").toISOString()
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
        ? `Enable coupon "${coupon.code}"? The start date, expiry and usage limits still apply.`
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

  const visible = coupons.filter(item =>
    (!status || couponState(item, now) === status) &&
    item.code.toLowerCase().includes(query.trim().toLowerCase())
  );
  const busy = submitting || Boolean(busyCouponId);
  const field = key => ({
    value: form[key],
    onChange: event => updateField(key, event.target.value),
  });

  return (
    <main className="ms-coupons">
      <small>MARSA SELECT / ADMIN</small>
      <h1>Coupons</h1>
      <p>All start and expiry times use Qatar time (UTC+3).</p>
      {successMessage && <p className="mc-success" role="status">{successMessage}</p>}
      <div className="mcp-layout">
        <form onSubmit={handleCreateCoupon}>
          <h2>Create a coupon</h2>
          <fieldset disabled={busy}>
            <label className="mcp-wide">Coupon code
              <input required minLength={3} maxLength={32} pattern="[A-Za-z0-9_\-]{3,32}"
                placeholder="WELCOME10" value={form.code} autoComplete="off"
                onChange={event => updateField("code", event.target.value.toUpperCase())} />
            </label>
            <label>Discount type
              <select {...field("discountType")}>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed amount</option>
              </select>
            </label>
            <label>Value ({form.discountType === "percentage" ? "%" : "QAR"})
              <input type="number" min="0.01" step="0.01" required
                max={form.discountType === "percentage" ? "100" : undefined}
                placeholder="10" {...field("discountValue")} />
            </label>
            <label>Min. subtotal (QAR)
              <input type="number" required min="0" step="0.01" {...field("minSubtotal")} />
            </label>
            <label>Maximum uses
              <input type="number" min="1" step="1" placeholder="Unlimited" {...field("maxUses")} />
            </label>
            <label className="mcp-wide">Starts (optional)
              <input type="datetime-local" {...field("startsAt")} />
            </label>
            <label className="mcp-wide">Expires (optional)
              <input type="datetime-local" {...field("expiresAt")} />
            </label>
            <div className="mcp-preview mcp-wide">
              <small>Coupon preview</small>
              <strong>{form.code || "Your code"}</strong>
              {Number(form.discountValue) > 0 ? discountLabel(form) : "Enter a discount value"}
              {Number(form.minSubtotal) > 0 && ` on orders of ${formatMoney(form.minSubtotal)} or more`}
            </div>
            <label className="mcp-wide mcp-enable">
              <input type="checkbox" checked={form.isActive}
                onChange={event => updateField("isActive", event.target.checked)} />
              Enable on creation
            </label>
            {formError && <p className="mcp-wide" role="alert">{formError}</p>}
            <button className="mcp-wide mcp-primary" type="submit" disabled={busy}>
              {submitting ? "Creating…" : form.isActive ? "Create enabled coupon" : "Create disabled coupon"}
            </button>
          </fieldset>
        </form>
        <section>
          <div className="mcp-line">
            <h2>Existing coupons</h2>
            <button type="button" disabled={busy || loading}
              onClick={() => setRefreshKey(current => current + 1)}>Refresh</button>
          </div>
          <div className="mcp-search">
            <label>Find a coupon
              <input type="search" placeholder="Search by code" value={query}
                onChange={event => setQuery(event.target.value)} />
            </label>
            <label>Status
              <select value={status} onChange={event => setStatus(event.target.value)}>
                <option value="">All statuses</option>
                {["Active","Scheduled","Disabled","Expired","Limit reached"].map(name =>
                  <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
          </div>
          {loading ? <p role="status">Loading coupons…</p> : loadError ?
            <p role="alert">{loadError}</p> : (
              <>
                <p role="status">{visible.length} of {coupons.length} coupons</p>
                {!visible.length && <div className="mcp-empty">
                  {coupons.length ? "No matches. Clear the search and select All statuses." :
                    "Your first coupon will appear here. Leave Enable on creation unchecked to save it for later."}
                </div>}
                {visible.map(item => {
                  const state = couponState(item, now);
                  return (
                    <article key={item._id}>
                      <div className="mcp-line">
                        <h3>{item.code}</h3>
                        <span className="mcp-badge" data-state={state}>{state}</span>
                      </div>
                      <strong>{discountLabel(item)}</strong>
                      <dl>
                        <div><dt>Minimum subtotal</dt><dd>{formatMoney(item.minSubtotal)}</dd></div>
                        <div><dt>Uses</dt><dd>{item.usedCount || 0} / {item.maxUses ?? "Unlimited"}</dd></div>
                        <div><dt>Starts</dt><dd>{formatDate(item.startsAt)}</dd></div>
                        <div><dt>Expires</dt><dd>{formatDate(item.expiresAt)}</dd></div>
                      </dl>
                      <button type="button" disabled={busy} onClick={() => handleToggleStatus(item)}>
                        {busyCouponId === item._id ? "Updating…" : item.isActive ? "Disable coupon" : "Enable coupon"}
                      </button>
                    </article>
                  );
                })}
              </>
            )}
        </section>
      </div>
    </main>
  );
}

export default AdminCouponsPage;
