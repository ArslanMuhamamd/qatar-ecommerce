import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useCart } from "../context/CartContext.jsx";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

// Get the current delivery fee from the backend.
async function fetchDeliveryQuote(area, signal) {
  const response = await fetch(
    `${API_URL}/api/orders/delivery-quote?area=${encodeURIComponent(
      area
    )}`,
    {
      cache: "no-store",
      signal,
    }
  );

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new Error("deliveryQuote");
  }

  const deliveryFee =
    Number(data?.deliveryFee);

  if (
    data?.area !== area ||
    data?.currency !== "QAR" ||
    !Number.isFinite(deliveryFee) ||
    deliveryFee < 0
  ) {
    throw new Error(
      "invalidDeliveryQuote"
    );
  }

  return {
    area,
    deliveryFee,
  };
}

const deliveryAreas = [
  {
    value: "Doha",
    key: "doha",
  },
  {
    value: "Al Rayyan",
    key: "alRayyan",
  },
  {
    value: "Lusail",
    key: "lusail",
  },
  {
    value: "Al Wakrah",
    key: "alWakrah",
  },
  {
    value: "Al Khor",
    key: "alKhor",
  },
  {
    value: "The Pearl",
    key: "thePearl",
  },
  {
    value: "West Bay",
    key: "westBay",
  },
  {
    value: "Other",
    key: "other",
  },
];

function CheckoutPage() {
  const { t } = useTranslation();

  const {
    cartItems,
    clearCart,
    syncCartProducts,
  } = useCart();

  const navigate = useNavigate();

  const formatPrice = (amount) =>
    `${t("common.qar")} ${Number(
      amount
    ).toFixed(2)}`;

  const [formData, setFormData] =
    useState({
      fullName: "",
      phone: "",
      email: "",
      area: "",
      address: "",
      notes: "",
      paymentMethod: "cod",
    });

  // Current product prices and availability
  const [
    currentProducts,
    setCurrentProducts,
  ] = useState([]);

  const [checking, setChecking] =
    useState(true);

  const [checkError, setCheckError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  // Delivery fee returned by the backend
  const [
    deliveryQuote,
    setDeliveryQuote,
  ] = useState(null);

  const [
    quoteLoading,
    setQuoteLoading,
  ] = useState(false);

  const [quoteError, setQuoteError] =
    useState("");

  // Order submission
  const [submitting, setSubmitting] =
    useState(false);

  const [
    submitError,
    setSubmitError,
  ] = useState("");

  // Refresh products when Checkout opens,
  // when the customer clicks Refresh,
  // or when they return to this browser tab.
  useEffect(() => {
    if (cartItems.length === 0) {
      setChecking(false);
      return;
    }

    const controller =
      new AbortController();

    const fetchCurrentProducts =
      async () => {
        setChecking(true);
        setCheckError("");

        try {
          const response = await fetch(
            `${API_URL}/api/products`,
            {
              signal:
                controller.signal,
              cache: "no-store",
            }
          );

          if (!response.ok) {
            throw new Error(
              "checkProducts"
            );
          }

          const data =
            await response.json();

          if (!Array.isArray(data)) {
            throw new Error(
              "invalidProductInfo"
            );
          }

          if (
            !controller.signal.aborted
          ) {
            setCurrentProducts(data);
            syncCartProducts(data);
          }
        } catch (error) {
          if (
            !controller.signal.aborted &&
            error.name !== "AbortError"
          ) {
            setCheckError(
              error.message ||
                "checkProducts"
            );
          }
        } finally {
          if (
            !controller.signal.aborted
          ) {
            setChecking(false);
          }
        }
      };

    fetchCurrentProducts();

    const handleVisibilityChange =
      () => {
        if (
          document.visibilityState ===
          "visible"
        ) {
          setRefreshKey(
            (value) => value + 1
          );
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

  // Automatically request a delivery quote whenever
  // the selected area changes or Checkout refreshes.
  useEffect(() => {
    if (!formData.area) {
      setDeliveryQuote(null);
      setQuoteLoading(false);
      setQuoteError("");
      return;
    }

    const controller =
      new AbortController();

    const loadDeliveryQuote =
      async () => {
        setQuoteLoading(true);
        setQuoteError("");
        setDeliveryQuote(null);

        try {
          const quote =
            await fetchDeliveryQuote(
              formData.area,
              controller.signal
            );

          if (
            !controller.signal.aborted
          ) {
            setDeliveryQuote(quote);
          }
        } catch (error) {
          if (
            !controller.signal.aborted &&
            error.name !== "AbortError"
          ) {
            setQuoteError(
              error.message ||
                "deliveryQuote"
            );
          }
        } finally {
          if (
            !controller.signal.aborted
          ) {
            setQuoteLoading(false);
          }
        }
      };

    loadDeliveryQuote();

    return () =>
      controller.abort();
  }, [formData.area, refreshKey]);

  // Match saved cart items to current active products.
  const productsById = new Map(
    currentProducts.map((product) => [
      product._id,
      product,
    ])
  );

  const checkoutItems =
    cartItems.map((item) => ({
      savedItem: item,
      currentProduct:
        productsById.get(item._id),
    }));

  const productsVerified =
    !checking && !checkError;

  const allProductsAvailable =
    productsVerified &&
    checkoutItems.every(
      ({ currentProduct }) =>
        Boolean(currentProduct)
    );

  const currentSubtotal =
    checkoutItems.reduce(
      (
        total,
        {
          savedItem,
          currentProduct,
        }
      ) => {
        if (!currentProduct) {
          return total;
        }

        return (
          total +
          Number(
            currentProduct.price
          ) *
            Number(
              savedItem.quantity
            )
        );
      },
      0
    );

  // Only use a delivery quote for the currently selected area.
  const quoteReady =
    !quoteLoading &&
    !quoteError &&
    deliveryQuote !== null &&
    deliveryQuote.area ===
      formData.area;

  const deliveryFee =
    quoteReady
      ? deliveryQuote.deliveryFee
      : null;

  const currentTotal =
    deliveryFee === null
      ? null
      : currentSubtotal +
        deliveryFee;

  const canPlaceOrder =
    productsVerified &&
    quoteReady &&
    formData.paymentMethod ===
      "cod" &&
    checkoutItems.length > 0 &&
    checkoutItems.every(
      ({
        savedItem,
        currentProduct,
      }) => {
        if (!currentProduct) {
          return false;
        }

        const quantity =
          Number(
            savedItem.quantity
          );

        const stock =
          Number(
            currentProduct.stock
          );

        return (
          Number.isInteger(
            quantity
          ) &&
          quantity > 0 &&
          stock >= quantity
        );
      }
    );

  const handleChange = (event) => {
    const { name, value } =
      event.target;

    setFormData(
      (currentData) => ({
        ...currentData,
        [name]: value,
      })
    );

    setSubmitError("");

    if (name === "area") {
      // Remove the previous area's quote immediately.
      setDeliveryQuote(null);
      setQuoteError("");
      setQuoteLoading(
        Boolean(value)
      );
    }
  };

  const handleRefresh = () => {
    setSubmitError("");

    setRefreshKey(
      (value) => value + 1
    );
  };

  const handleSubmit =
    async (event) => {
      event.preventDefault();

      if (submitting) {
        return;
      }

      if (!canPlaceOrder) {
        setSubmitError(
          "verifyBeforeOrder"
        );

        return;
      }

      try {
        setSubmitting(true);
        setSubmitError("");

        // Verify products again immediately before
        // submitting the order.
        const productsResponse =
          await fetch(
            `${API_URL}/api/products`,
            {
              cache: "no-store",
            }
          );

        if (
          !productsResponse.ok
        ) {
          throw new Error(
            "verifyProductAvailability"
          );
        }

        const latestProducts =
          await productsResponse.json();

        if (
          !Array.isArray(
            latestProducts
          )
        ) {
          throw new Error(
            "invalidProductInfo"
          );
        }

        const latestById =
          new Map(
            latestProducts.map(
              (product) => [
                product._id,
                product,
              ]
            )
          );

        // Detect unavailable products or insufficient stock.
        const invalidCart =
          cartItems.some(
            (item) => {
              const product =
                latestById.get(
                  item._id
                );

              const quantity =
                Number(
                  item.quantity
                );

              return (
                !product ||
                !Number.isInteger(
                  quantity
                ) ||
                quantity <= 0 ||
                Number(
                  product.stock
                ) < quantity
              );
            }
          );

        // Detect prices that changed since the customer
        // last reviewed the Checkout summary.
        const priceChanged =
          cartItems.some(
            (item) => {
              const displayedProduct =
                productsById.get(
                  item._id
                );

              const latestProduct =
                latestById.get(
                  item._id
                );

              return (
                displayedProduct &&
                latestProduct &&
                Number(
                  displayedProduct.price
                ) !==
                  Number(
                    latestProduct.price
                  )
              );
            }
          );

        setCurrentProducts(
          latestProducts
        );

        syncCartProducts(
          latestProducts
        );

        if (invalidCart) {
          setSubmitError(
            "availabilityChanged"
          );

          return;
        }

        if (priceChanged) {
          setSubmitError(
            "pricesChanged"
          );

          return;
        }

        // Verify the delivery fee one more time.
        const latestQuote =
          await fetchDeliveryQuote(
            formData.area
          );

        setDeliveryQuote(
          latestQuote
        );

        const deliveryFeeChanged =
          Math.round(
            latestQuote.deliveryFee *
              100
          ) !==
          Math.round(
            deliveryFee * 100
          );

        if (
          deliveryFeeChanged
        ) {
          setSubmitError(
            "deliveryFeeChanged"
          );

          return;
        }

        // The backend independently calculates
        // product prices and the delivery fee.
        const orderData = {
          customer: {
            fullName:
              formData.fullName.trim(),
            phone:
              formData.phone.trim(),
            email:
              formData.email.trim(),
          },

          delivery: {
            area:
              formData.area,
            address:
              formData.address.trim(),
            notes:
              formData.notes.trim(),
          },

          items:
            cartItems.map(
              (item) => ({
                product: item._id,
                quantity:
                  item.quantity,
              })
            ),

          paymentMethod:
            formData.paymentMethod,
        };

        const response =
          await fetch(
            `${API_URL}/api/orders`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body:
                JSON.stringify(
                  orderData
                ),
            }
          );

        const data =
          await response.json();

        if (!response.ok) {
          throw new Error(
            "failedPlaceOrder"
          );
        }

        const orderId =
          data.order._id;

        // Preserve the secure order-confirmation flow.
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
          error.message ||
            "somethingWrong"
        );
      } finally {
        setSubmitting(false);
      }
    };

  const checkErrorText =
    checkError
      ? t(
          `checkout.errors.${checkError}`,
          {
            defaultValue: t(
              "checkout.errors.checkProducts"
            ),
          }
        )
      : "";

  const quoteErrorText =
    quoteError
      ? t(
          `checkout.errors.${quoteError}`,
          {
            defaultValue: t(
              "checkout.errors.deliveryQuote"
            ),
          }
        )
      : "";

  const submitErrorText =
    submitError
      ? t(
          `checkout.errors.${submitError}`,
          {
            defaultValue: t(
              "checkout.errors.somethingWrong"
            ),
          }
        )
      : "";

  if (cartItems.length === 0) {
    return (
      <main className="checkout-page">
        <div className="empty-cart">
          <h1>
            {t(
              "checkout.emptyCartTitle"
            )}
          </h1>

          <p>
            {t(
              "checkout.emptyCartText"
            )}
          </p>

          <Link
            to="/"
            className="continue-shopping-btn"
          >
            {t(
              "common.continueShopping"
            )}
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
          ? t(
              "checkout.checking"
            )
          : t(
              "checkout.refreshAvailability"
            )}
      </button>

      {checking && (
        <p>
          {t(
            "checkout.checkingPricesStock"
          )}
        </p>
      )}

      {checkError && (
        <p
          className="checkout-error"
          role="alert"
        >
          {checkErrorText}{" "}
          {t(
            "checkout.checkErrorRetry"
          )}
        </p>
      )}

      {productsVerified &&
        !allProductsAvailable && (
          <p
            className="checkout-error"
            role="alert"
          >
            {t(
              "checkout.unavailableCart"
            )}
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
              {t(
                "checkout.contactInformation"
              )}
            </h2>

            <div className="checkout-fields">
              <div className="form-group">
                <label htmlFor="fullName">
                  {t(
                    "checkout.fullName"
                  )}
                </label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={
                    formData.fullName
                  }
                  onChange={
                    handleChange
                  }
                  placeholder={t(
                    "checkout.fullNamePlaceholder"
                  )}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">
                  {t(
                    "checkout.phoneNumber"
                  )}
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  dir="ltr"
                  value={
                    formData.phone
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="+974 5555 5555"
                  required
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="email">
                  {t(
                    "checkout.email"
                  )}
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  dir="ltr"
                  value={
                    formData.email
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="you@example.com"
                />
              </div>
            </div>
          </section>

          {/* Delivery Information */}
          <section className="checkout-section">
            <h2>
              {t(
                "checkout.deliveryInformation"
              )}
            </h2>

            <div className="checkout-fields">
              <div className="form-group form-group-full">
                <label htmlFor="area">
                  {t(
                    "checkout.deliveryArea"
                  )}
                </label>

                <select
                  id="area"
                  name="area"
                  value={
                    formData.area
                  }
                  onChange={
                    handleChange
                  }
                  disabled={
                    submitting
                  }
                  required
                >
                  <option value="">
                    {t(
                      "checkout.selectDeliveryArea"
                    )}
                  </option>

                  {deliveryAreas.map(
                    (area) => (
                      <option
                        key={
                          area.value
                        }
                        value={
                          area.value
                        }
                      >
                        {t(
                          `checkout.areas.${area.key}`
                        )}
                      </option>
                    )
                  )}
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
                    {
                      quoteErrorText
                    }{" "}
                    {t(
                      "checkout.quoteRetry"
                    )}
                  </p>
                )}
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="address">
                  {t(
                    "checkout.deliveryAddress"
                  )}
                </label>

                <textarea
                  id="address"
                  name="address"
                  value={
                    formData.address
                  }
                  onChange={
                    handleChange
                  }
                  placeholder={t(
                    "checkout.addressPlaceholder"
                  )}
                  rows="4"
                  required
                />
              </div>

              <div className="form-group form-group-full">
                <label htmlFor="notes">
                  {t(
                    "checkout.deliveryNotes"
                  )}
                </label>

                <textarea
                  id="notes"
                  name="notes"
                  value={
                    formData.notes
                  }
                  onChange={
                    handleChange
                  }
                  placeholder={t(
                    "checkout.notesPlaceholder"
                  )}
                  rows="3"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="checkout-section">
            <h2>
              {t(
                "checkout.paymentMethod"
              )}
            </h2>

            <label className="payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={
                  formData.paymentMethod ===
                  "cod"
                }
                onChange={
                  handleChange
                }
              />

              <div>
                <strong>
                  {t(
                    "checkout.cashOnDelivery"
                  )}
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
            {t(
              "checkout.orderSummary"
            )}
          </h2>

          <div className="checkout-products">
            {checkoutItems.map(
              ({
                savedItem,
                currentProduct,
              }) => {
                const quantity =
                  Number(
                    savedItem.quantity
                  );

                const stock =
                  currentProduct
                    ? Number(
                        currentProduct.stock
                      )
                    : 0;

                return (
                  <div
                    className="checkout-product"
                    key={
                      savedItem._id
                    }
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
                        stock <
                          quantity && (
                          <p className="checkout-error">
                            {t(
                              "checkout.onlyAvailable",
                              {
                                stock,
                              }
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
                            ) *
                              quantity
                          )
                        : "—"}
                    </span>
                  </div>
                );
              }
            )}
          </div>

          <div className="summary-row">
            <span>
              {t(
                "checkout.subtotal"
              )}
            </span>

            <strong>
              {allProductsAvailable
                ? formatPrice(
                    currentSubtotal
                  )
                : "—"}
            </strong>
          </div>

          <div className="summary-row">
            <span>
              {t(
                "checkout.delivery"
              )}
            </span>

            <span>
              {!formData.area
                ? t(
                    "checkout.selectDeliveryArea"
                  )
                : quoteLoading
                  ? t(
                      "checkout.calculating"
                    )
                  : quoteError
                    ? t(
                        "common.unavailable"
                      )
                    : quoteReady
                      ? deliveryFee ===
                        0
                        ? t(
                            "checkout.freeDelivery",
                            {
                              price:
                                formatPrice(
                                  0
                                ),
                            }
                          )
                        : formatPrice(
                            deliveryFee
                          )
                      : "—"}
            </span>
          </div>

          <div className="summary-total">
            <span>
              {t("checkout.total")}
            </span>

            <strong>
              {allProductsAvailable &&
              currentTotal !== null
                ? formatPrice(
                    currentTotal
                  )
                : "—"}
            </strong>
          </div>

          {submitError && (
            <p
              className="checkout-error"
              role="alert"
            >
              {submitErrorText}
            </p>
          )}

          <button
            type="submit"
            className="place-order-btn"
            disabled={
              submitting ||
              !canPlaceOrder
            }
          >
            {submitting
              ? t(
                  "checkout.verifyingAndPlacing"
                )
              : checking ||
                  quoteLoading
                ? t(
                    "checkout.checkingAvailability"
                  )
                : t(
                    "checkout.placeOrder"
                  )}
          </button>

          <Link
            to="/cart"
            className="back-to-cart-link"
          >
            {t(
              "checkout.backToCart"
            )}
          </Link>
        </aside>
      </form>
    </main>
  );
}

export default CheckoutPage;