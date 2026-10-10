
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const deliveryAreas = [
  { value: "Doha", key: "doha" },
  { value: "Al Rayyan", key: "alRayyan" },
  { value: "Lusail", key: "lusail" },
  { value: "Al Wakrah", key: "alWakrah" },
  { value: "Al Khor", key: "alKhor" },
  { value: "The Pearl", key: "thePearl" },
  { value: "West Bay", key: "westBay" },
  { value: "Other", key: "other" },
];

// Delivery fees always come from the backend.
async function fetchDeliveryQuote(area, signal) {
  const response = await fetch(
    `${API_URL}/api/orders/delivery-quote?area=${encodeURIComponent(area)}`,
    {
      cache: "no-store",
      signal,
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error("deliveryQuote");
  }

  const fee = Number(data?.deliveryFee);

  if (
    data?.area !== area ||
    data?.currency !== "QAR" ||
    !Number.isFinite(fee) ||
    fee < 0
  ) {
    throw new Error("invalidDeliveryQuote");
  }

  return {
    area,
    deliveryFee: fee,
  };
}

// Validate discounts using actual product prices
// from the backend, not prices stored in the browser.
async function fetchCouponPreview(code, items, signal) {
  const response = await fetch(
    `${API_URL}/api/coupons/validate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code,
        items: items.map((item) => ({
          product: item._id,
          quantity: Number(item.quantity),
        })),
      }),
      signal,
      cache: "no-store",
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message ||
        "Could not validate the discount code."
    );
  }

  return data;
}

function CheckoutPage() {
  const { t, i18n } = useTranslation();

  const isArabic = i18n.language?.startsWith("ar");

  const text = (english, arabic) =>
    isArabic ? arabic : english;

  const formatPrice = (amount) =>
    `${t("common.qar")} ${Number(amount).toFixed(2)}`;

  const {
    cartItems,
    clearCart,
    syncCartProducts,
  } = useCart();

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    area: "",
    address: "",
    notes: "",
    paymentMethod: "cod",
  });

  // Current product prices and stock.
  const [currentProducts, setCurrentProducts] =
    useState([]);

  const [checking, setChecking] = useState(true);
  const [checkError, setCheckError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Delivery quote from the backend.
  const [deliveryQuote, setDeliveryQuote] =
    useState(null);

  const [quoteLoading, setQuoteLoading] =
    useState(false);

  const [quoteError, setQuoteError] = useState("");

  // Order submission.
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Discount code state.
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] =
    useState(null);

  const [couponLoading, setCouponLoading] =
    useState(false);

  const [couponError, setCouponError] = useState("");

  const couponRequestRef = useRef(null);
  const cartSignatureRef = useRef("");

  // Refresh product prices and stock when checkout
  // opens, refreshes, or becomes visible again.
  useEffect(() => {
    if (cartItems.length === 0) {
      setChecking(false);
      return;
    }

    const controller = new AbortController();

    const loadProducts = async () => {
      setChecking(true);
      setCheckError("");

      try {
        const response = await fetch(
          `${API_URL}/api/products`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("checkProducts");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("invalidProductInfo");
        }

        if (!controller.signal.aborted) {
          setCurrentProducts(data);
          syncCartProducts(data);
        }
      } catch (error) {
        if (
          !controller.signal.aborted &&
          error.name !== "AbortError"
        ) {
          setCheckError(
            error.message || "checkProducts"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setChecking(false);
        }
      }
    };

    loadProducts();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setRefreshKey((value) => value + 1);
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      controller.abort();

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [
    cartItems.length,
    refreshKey,
    syncCartProducts,
  ]);

  // Load the delivery fee whenever the selected
  // delivery area changes or checkout refreshes.
  useEffect(() => {
    if (!formData.area) {
      setDeliveryQuote(null);
      setQuoteLoading(false);
      setQuoteError("");
      return;
    }

    const controller = new AbortController();

    const loadQuote = async () => {
      setQuoteLoading(true);
      setQuoteError("");
      setDeliveryQuote(null);

      try {
        const quote = await fetchDeliveryQuote(
          formData.area,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setDeliveryQuote(quote);
        }
      } catch (error) {
        if (
          !controller.signal.aborted &&
          error.name !== "AbortError"
        ) {
          setQuoteError(
            error.message || "deliveryQuote"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setQuoteLoading(false);
        }
      }
    };

    loadQuote();

    return () => controller.abort();
  }, [formData.area, refreshKey]);

  // Match saved cart items to current products.
  const productsById = new Map(
    currentProducts.map((product) => [
      product._id,
      product,
    ])
  );

  const checkoutItems = cartItems.map((item) => ({
    savedItem: item,
    currentProduct: productsById.get(item._id),
  }));

  const productsVerified =
    !checking && !checkError;

  const allProductsAvailable =
    productsVerified &&
    checkoutItems.every(({ currentProduct }) =>
      Boolean(currentProduct)
    );

  // Calculate subtotal using whole QAR cents.
  const currentSubtotalCents = checkoutItems.reduce(
    (total, { savedItem, currentProduct }) =>
      currentProduct
        ? total +
          Math.round(
            Number(currentProduct.price) * 100
          ) * Number(savedItem.quantity)
        : total,
    0
  );

  const currentSubtotal =
    currentSubtotalCents / 100;

  const cartQuantitiesValid =
    checkoutItems.length > 0 &&
    checkoutItems.every(
      ({ savedItem, currentProduct }) => {
        if (!currentProduct) {
          return false;
        }

        const quantity =
          Number(savedItem.quantity);

        return (
          Number.isInteger(quantity) &&
          quantity > 0 &&
          Number(currentProduct.stock) >= quantity
        );
      }
    );

  // Identify the exact cart used for a discount preview.
  // If items, quantities, or product prices change,
  // the previous coupon preview becomes invalid.
  const cartSignature = JSON.stringify(
    checkoutItems
      .map(({ savedItem, currentProduct }) => [
        savedItem._id,
        Number(savedItem.quantity),
        currentProduct
          ? Math.round(
              Number(currentProduct.price) * 100
            )
          : null,
      ])
      .sort((a, b) =>
        String(a[0]).localeCompare(String(b[0]))
      )
  );

  cartSignatureRef.current = cartSignature;

  useEffect(() => {
    couponRequestRef.current?.abort();
    couponRequestRef.current = null;

    setCouponLoading(false);
    setCouponError("");
    setAppliedCoupon(null);
  }, [cartSignature]);

  useEffect(() => {
    return () => {
      couponRequestRef.current?.abort();
    };
  }, []);

  const couponCode =
    couponInput.trim().toUpperCase();

  const validAppliedCoupon =
    appliedCoupon?.code === couponCode &&
    appliedCoupon?.cartSignature === cartSignature &&
    appliedCoupon?.subtotalCents ===
      currentSubtotalCents
      ? appliedCoupon
      : null;

  const needsCouponApply =
    couponCode.length > 0 && !validAppliedCoupon;

  const discountCents =
    validAppliedCoupon?.discountCents || 0;

  // Use a delivery quote only for the selected area.
  const quoteReady =
    !quoteLoading &&
    !quoteError &&
    deliveryQuote !== null &&
    deliveryQuote.area === formData.area;

  const deliveryFee = quoteReady
    ? deliveryQuote.deliveryFee
    : null;

  // Final displayed total:
  // Subtotal - Discount + Delivery Fee.
  const currentTotal =
    deliveryFee === null
      ? null
      : (
          currentSubtotalCents -
          discountCents +
          Math.round(deliveryFee * 100)
        ) / 100;

  const canPlaceOrder =
    productsVerified &&
    allProductsAvailable &&
    cartQuantitiesValid &&
    quoteReady &&
    formData.paymentMethod === "cod" &&
    !couponLoading &&
    !needsCouponApply;

  // Changing the code removes a previous application.
  const handleCouponInputChange = (event) => {
    couponRequestRef.current?.abort();
    couponRequestRef.current = null;

    setCouponLoading(false);
    setCouponInput(event.target.value);
    setAppliedCoupon(null);
    setCouponError("");
    setSubmitError("");
  };

  const removeCoupon = () => {
    couponRequestRef.current?.abort();
    couponRequestRef.current = null;

    setCouponInput("");
    setAppliedCoupon(null);
    setCouponLoading(false);
    setCouponError("");
    setSubmitError("");
  };

  // Apply coupon using the public validation API.
  const handleApplyCoupon = async () => {
    if (couponLoading || submitting) {
      return;
    }

    setCouponError("");
    setSubmitError("");

    if (!couponCode) {
      setCouponError(
        text(
          "Enter a discount code.",
          "يرجى إدخال رمز الخصم."
        )
      );
      return;
    }

    if (
      !allProductsAvailable ||
      !cartQuantitiesValid
    ) {
      setCouponError(
        text(
          "Please refresh your cart and check product availability first.",
          "يرجى تحديث السلة والتحقق من توفر المنتجات أولاً."
        )
      );
      return;
    }

    const signatureAtRequest = cartSignature;
    const controller = new AbortController();

    couponRequestRef.current?.abort();
    couponRequestRef.current = controller;

    setCouponLoading(true);
    setAppliedCoupon(null);

    try {
      const data = await fetchCouponPreview(
        couponCode,
        cartItems,
        controller.signal
      );

      if (
        controller.signal.aborted ||
        cartSignatureRef.current !== signatureAtRequest
      ) {
        return;
      }

      const subtotalCents = Math.round(
        Number(data?.subtotal) * 100
      );

      const discountCentsReturned = Math.round(
        Number(data?.discountAmount) * 100
      );

      if (
        data?.valid !== true ||
        data.couponCode !== couponCode ||
        !Number.isSafeInteger(subtotalCents) ||
        subtotalCents !== currentSubtotalCents ||
        !Number.isSafeInteger(
          discountCentsReturned
        ) ||
        discountCentsReturned < 0 ||
        discountCentsReturned > subtotalCents
      ) {
        throw new Error(
          "Please refresh your cart and reapply the discount code."
        );
      }

      setAppliedCoupon({
        code: data.couponCode,
        discountCents: discountCentsReturned,
        subtotalCents,
        cartSignature: signatureAtRequest,
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        setCouponError(
          isArabic
            ? "تعذر تطبيق رمز الخصم. يرجى التحقق من الرمز وشروط العرض."
            : error.message ||
                "Could not apply the discount code."
        );
      }
    } finally {
      if (couponRequestRef.current === controller) {
        couponRequestRef.current = null;
        setCouponLoading(false);
      }
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));

    setSubmitError("");

    if (name === "area") {
      setDeliveryQuote(null);
      setQuoteError("");
      setQuoteLoading(Boolean(value));
    }
  };

  const handleRefresh = () => {
    setSubmitError("");
    setRefreshKey((value) => value + 1);
  };

  // Verify everything before creating the order.
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    if (!canPlaceOrder) {
      setSubmitError("verifyBeforeOrder");
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      // Verify product prices and stock one more time.
      const productsResponse = await fetch(
        `${API_URL}/api/products`,
        {
          cache: "no-store",
        }
      );

      if (!productsResponse.ok) {
        throw new Error(
          "verifyProductAvailability"
        );
      }

      const latestProducts =
        await productsResponse.json();

      if (!Array.isArray(latestProducts)) {
        throw new Error("invalidProductInfo");
      }

      const latestById = new Map(
        latestProducts.map((product) => [
          product._id,
          product,
        ])
      );

      const invalidCart = cartItems.some((item) => {
        const product = latestById.get(item._id);
        const quantity = Number(item.quantity);

        return (
          !product ||
          !Number.isInteger(quantity) ||
          quantity <= 0 ||
          Number(product.stock) < quantity
        );
      });

      const priceChanged = cartItems.some((item) => {
        const displayed = productsById.get(
          item._id
        );

        const latest = latestById.get(item._id);

        return (
          displayed &&
          latest &&
          Number(displayed.price) !==
            Number(latest.price)
        );
      });

      setCurrentProducts(latestProducts);
      syncCartProducts(latestProducts);

      if (invalidCart) {
        setSubmitError("availabilityChanged");
        return;
      }

      if (priceChanged) {
        setSubmitError("pricesChanged");
        return;
      }

      // Verify the delivery fee again.
      const latestQuote = await fetchDeliveryQuote(
        formData.area
      );

      setDeliveryQuote(latestQuote);

      if (
        Math.round(
          latestQuote.deliveryFee * 100
        ) !==
        Math.round(deliveryFee * 100)
      ) {
        setSubmitError("deliveryFeeChanged");
        return;
      }

      // Revalidate an applied coupon before ordering.
      // The backend validates it again inside the
      // actual order transaction.
      if (validAppliedCoupon) {
        try {
          const latestDiscount =
            await fetchCouponPreview(
              validAppliedCoupon.code,
              cartItems
            );

          const newDiscountCents = Math.round(
            Number(
              latestDiscount.discountAmount
            ) * 100
          );

          const newSubtotalCents = Math.round(
            Number(
              latestDiscount.subtotal
            ) * 100
          );

          if (
            latestDiscount.couponCode !==
              validAppliedCoupon.code ||
            newSubtotalCents !==
              validAppliedCoupon.subtotalCents ||
            newDiscountCents !==
              validAppliedCoupon.discountCents
          ) {
            throw new Error(
              "The discount has changed. Please apply your code again."
            );
          }
        } catch (error) {
          setAppliedCoupon(null);

          setCouponError(
            isArabic
              ? "لم يعد رمز الخصم متاحاً أو تغيرت قيمته. يرجى تطبيقه مرة أخرى."
              : error.message ||
                  "Please reapply your discount code."
          );

          return;
        }
      }

      // Send only product IDs, quantities and coupon
      // code. The backend calculates all prices.
      const orderData = {
        customer: {
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
        },

        delivery: {
          area: formData.area,
          address: formData.address.trim(),
          notes: formData.notes.trim(),
        },

        items: cartItems.map((item) => ({
          product: item._id,
          quantity: item.quantity,
        })),

        paymentMethod: formData.paymentMethod,

        couponCode:
          validAppliedCoupon?.code || "",
      };

      const response = await fetch(
        `${API_URL}/api/orders`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(orderData),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        if (
          validAppliedCoupon &&
          response.status === 400 &&
          /coupon|discount code/i.test(
            data?.message || ""
          )
        ) {
          setAppliedCoupon(null);

          setCouponError(
            isArabic
              ? "لم يعد رمز الخصم متاحاً. يرجى تطبيقه مرة أخرى."
              : data.message
          );

          return;
        }

        throw new Error("failedPlaceOrder");
      }

      if (
        !data?.order?._id ||
        typeof data.confirmationToken !== "string"
      ) {
        throw new Error("failedPlaceOrder");
      }

      const orderId = data.order._id;

      // Preserve the private order-confirmation flow.
      sessionStorage.setItem(
        `orderConfirmationToken:${orderId}`,
        data.confirmationToken
      );

      clearCart();

      navigate(
        `/order-success/${orderId}`,
        {
          replace: true,
        }
      );
    } catch (error) {
      setSubmitError(
        error.message || "somethingWrong"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const checkErrorText = checkError
    ? t(`checkout.errors.${checkError}`, {
        defaultValue: t(
          "checkout.errors.checkProducts"
        ),
      })
    : "";

  const quoteErrorText = quoteError
    ? t(`checkout.errors.${quoteError}`, {
        defaultValue: t(
          "checkout.errors.deliveryQuote"
        ),
      })
    : "";

  const submitErrorText = submitError
    ? t(`checkout.errors.${submitError}`, {
        defaultValue: t(
          "checkout.errors.somethingWrong"
        ),
      })
    : "";

  if (cartItems.length === 0) {
    return (
      <main className="checkout-page">
        <div className="empty-cart">
          <h1>
            {t("checkout.emptyCartTitle")}
          </h1>

          <p>
            {t("checkout.emptyCartText")}
          </p>

          <Link
            to="/"
            className="continue-shopping-btn"
          >
            {t("common.continueShopping")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-heading">
        <p className="section-eyebrow">
          {t("checkout.eyebrow")}
        </p>

        <h1>
          {t("checkout.heading")}
        </h1>
      </div>

      <button
        type="button"
        className="cart-refresh-btn"
        disabled={
          checking ||
          quoteLoading ||
          submitting
        }
        onClick={handleRefresh}
      >
        {checking || quoteLoading
          ? t("checkout.checking")
          : t("checkout.refreshAvailability")}
      </button>

      {checking && (
        <p>
          {t("checkout.checkingPricesStock")}
        </p>
      )}

      {checkError && (
        <p
          className="checkout-error"
          role="alert"
        >
          {checkErrorText}{" "}
          {t("checkout.checkErrorRetry")}
        </p>
      )}

      {productsVerified &&
        !allProductsAvailable && (
          <p
            className="checkout-error"
            role="alert"
          >
            {t("checkout.unavailableCart")}
          </p>
        )}

      <form
        className="checkout-layout"
        onSubmit={handleSubmit}
      >
        <div className="checkout-form">
          {/* Contact Information */}
          <section className="checkout-section">
            <h2>
              {t("checkout.contactInformation")}
            </h2>

            <div className="checkout-fields">
              <div className="form-group">
                <label htmlFor="fullName">
                  {t("checkout.fullName")}
                </label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder={t(
                    "checkout.fullNamePlaceholder"
                  )}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">
                  {t("checkout.phoneNumber")}
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  dir="ltr"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+974 5555 5555"
                  required
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="email">
                  {t("checkout.email")}
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  dir="ltr"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                />
              </div>
            </div>
          </section>

          {/* Delivery Information */}
          <section className="checkout-section">
            <h2>
              {t("checkout.deliveryInformation")}
            </h2>

            <div className="checkout-fields">
              <div className="form-group form-group-full">
                <label htmlFor="area">
                  {t("checkout.deliveryArea")}
                </label>

                <select
                  id="area"
                  name="area"
                  value={formData.area}
                  onChange={handleChange}
                  disabled={submitting}
                  required
                >
                  <option value="">
                    {t(
                      "checkout.selectDeliveryArea"
                    )}
                  </option>

                  {deliveryAreas.map((area) => (
                    <option
                      key={area.value}
                      value={area.value}
                    >
                      {t(
                        `checkout.areas.${area.key}`
                      )}
                    </option>
                  ))}
                </select>

                {quoteLoading && (
                  <p>
                    {t(
                      "checkout.calculatingDeliveryFee"
                    )}
                  </p>
                )}

                {quoteError && (
                  <p
                    className="checkout-error"
                    role="alert"
                  >
                    {quoteErrorText}{" "}
                    {t("checkout.quoteRetry")}
                  </p>
                )}
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="address">
                  {t("checkout.deliveryAddress")}
                </label>

                <textarea
                  id="address"
                  name="address"
                  rows="4"
                  required
                  value={formData.address}
                  onChange={handleChange}
                  placeholder={t(
                    "checkout.addressPlaceholder"
                  )}
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="notes">
                  {t("checkout.deliveryNotes")}
                </label>

                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder={t(
                    "checkout.notesPlaceholder"
                  )}
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="checkout-section">
            <h2>
              {t("checkout.paymentMethod")}
            </h2>

            <label className="payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={
                  formData.paymentMethod === "cod"
                }
                onChange={handleChange}
              />

              <div>
                <strong>
                  {t("checkout.cashOnDelivery")}
                </strong>

                <p>
                  {t(
                    "checkout.cashOnDeliveryDescription"
                  )}
                </p>
              </div>
            </label>

            <label className="payment-option payment-option-disabled">
              <input
                type="radio"
                name="paymentMethod"
                value="online"
                disabled
              />

              <div>
                <strong>
                  {t(
                    "checkout.onlinePaymentComingSoon"
                  )}
                </strong>

                <p>
                  {t(
                    "checkout.onlinePaymentUnavailable"
                  )}
                </p>
              </div>
            </label>
          </section>
        </div>

        {/* Order Summary */}
        <aside className="checkout-summary">
          <h2>
            {t("checkout.orderSummary")}
          </h2>

          <div className="checkout-products">
            {checkoutItems.map(
              ({ savedItem, currentProduct }) => {
                const quantity = Number(
                  savedItem.quantity
                );

                const stock = currentProduct
                  ? Number(currentProduct.stock)
                  : 0;

                return (
                  <div
                    className="checkout-product"
                    key={savedItem._id}
                  >
                    <div>
                      <strong>
                        {currentProduct?.name ||
                          savedItem.name}
                      </strong>

                      <p>
                        {t(
                          "checkout.quantityShort"
                        )}
                        : {quantity}
                      </p>

                      {productsVerified &&
                        !currentProduct && (
                          <p className="checkout-error">
                            {t(
                              "common.unavailable"
                            )}
                          </p>
                        )}

                      {productsVerified &&
                        currentProduct &&
                        stock < quantity && (
                          <p className="checkout-error">
                            {t(
                              "checkout.onlyAvailable",
                              { stock }
                            )}
                          </p>
                        )}
                    </div>

                    <span>
                      {productsVerified &&
                      currentProduct
                        ? formatPrice(
                            Number(
                              currentProduct.price
                            ) * quantity
                          )
                        : "—"}
                    </span>
                  </div>
                );
              }
            )}
          </div>

          {/* Subtotal */}
          <div className="summary-row">
            <span>
              {t("checkout.subtotal")}
            </span>

            <strong>
              {allProductsAvailable
                ? formatPrice(currentSubtotal)
                : "—"}
            </strong>
          </div>

          {/* Discount Code */}
          <section
            style={{
              margin: "18px 0",
              padding: "16px",
              border: "1px solid #e5e7eb",
              borderRadius: "10px",
            }}
          >
            <label
              htmlFor="coupon-code"
              style={{
                display: "block",
                fontWeight: 600,
                marginBottom: "8px",
              }}
            >
              {text(
                "Discount Code",
                "رمز الخصم"
              )}
            </label>

            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <input
                id="coupon-code"
                type="text"
                autoComplete="off"
                maxLength={32}
                placeholder={text(
                  "Enter code",
                  "أدخل رمز الخصم"
                )}
                value={couponInput}
                onChange={handleCouponInputChange}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();

                    if (!validAppliedCoupon) {
                      handleApplyCoupon();
                    }
                  }
                }}
                disabled={submitting}
                style={{
                  flex: "1 1 135px",
                  minWidth: 0,
                  padding: "10px",
                  border: "1px solid #d1d5db",
                  borderRadius: "7px",
                }}
              />

              {validAppliedCoupon ? (
                <button
                  type="button"
                  onClick={removeCoupon}
                  disabled={submitting}
                >
                  {text("Remove", "إزالة")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={
                    couponLoading ||
                    submitting ||
                    !allProductsAvailable ||
                    !cartQuantitiesValid
                  }
                >
                  {couponLoading
                    ? text(
                        "Checking...",
                        "جارٍ التحقق..."
                      )
                    : text("Apply", "تطبيق")}
                </button>
              )}
            </div>

            {validAppliedCoupon && (
              <p
                role="status"
                style={{
                  color: "#047857",
                  marginBottom: 0,
                }}
              >
                {text(
                  "Coupon applied:",
                  "تم تطبيق الرمز:"
                )}{" "}
                <strong>
                  {validAppliedCoupon.code}
                </strong>
              </p>
            )}

            {couponError && (
              <p
                role="alert"
                style={{
                  color: "#b91c1c",
                  marginBottom: 0,
                }}
              >
                {couponError}
              </p>
            )}

            {needsCouponApply &&
              !couponLoading &&
              !couponError && (
                <p
                  style={{
                    color: "#92400e",
                    marginBottom: 0,
                  }}
                >
                  {text(
                    "Click Apply to use this code before checkout.",
                    "اضغط تطبيق لاستخدام الرمز قبل إتمام الطلب."
                  )}
                </p>
              )}
          </section>

          {/* Applied Discount */}
          {validAppliedCoupon && (
            <div className="summary-row">
              <span>
                {text("Discount", "الخصم")} (
                {validAppliedCoupon.code})
              </span>

              <strong
                style={{
                  color: "#047857",
                }}
              >
                −{formatPrice(discountCents / 100)}
              </strong>
            </div>
          )}

          {/* Delivery Fee */}
          <div className="summary-row">
            <span>
              {t("checkout.delivery")}
            </span>

            <span>
              {!formData.area
                ? t(
                    "checkout.selectDeliveryArea"
                  )
                : quoteLoading
                ? t("checkout.calculating")
                : quoteError
                ? t("common.unavailable")
                : quoteReady
                ? deliveryFee === 0
                  ? t(
                      "checkout.freeDelivery",
                      {
                        price: formatPrice(0),
                      }
                    )
                  : formatPrice(deliveryFee)
                : "—"}
            </span>
          </div>

          {/* Final Total */}
          <div className="summary-total">
            <span>
              {t("checkout.total")}
            </span>

            <strong>
              {allProductsAvailable &&
              currentTotal !== null
                ? formatPrice(currentTotal)
                : "—"}
            </strong>
          </div>

          {/* Order Error */}
          {submitError && (
            <p
              className="checkout-error"
              role="alert"
            >
              {submitErrorText}
            </p>
          )}

          {/* Place Order */}
          <button
            type="submit"
            className="place-order-btn"
            disabled={
              submitting || !canPlaceOrder
            }
          >
            {submitting
              ? t(
                  "checkout.verifyingAndPlacing"
                )
              : checking || quoteLoading
              ? t(
                  "checkout.checkingAvailability"
                )
              : t("checkout.placeOrder")}
          </button>

          <Link
            to="/cart"
            className="back-to-cart-link"
          >
            {t("checkout.backToCart")}
          </Link>
        </aside>
      </form>
    </main>
  );
}

export default CheckoutPage;
