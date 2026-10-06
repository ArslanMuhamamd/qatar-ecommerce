import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

// Use the API address from client/.env.local.
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

function OrderSuccessPage() {
  const { t } = useTranslation();
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const formatPrice = (amount) =>
    `${t("common.qar")} ${Number(amount).toFixed(2)}`;

  // Retrieve the order using its private confirmation token.
  useEffect(() => {
    const controller = new AbortController();

    const fetchOrder = async () => {
      setLoading(true);
      setError("");
      setOrder(null);

      try {
        const confirmationToken =
          sessionStorage.getItem(
            `orderConfirmationToken:${orderId}`
          );

        if (!confirmationToken) {
          throw new Error("tokenMissing");
        }

        const response = await fetch(
          `${API_URL}/api/orders/${encodeURIComponent(
            orderId
          )}/confirmation`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              confirmationToken,
            }),
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error("fetchFailed");
        }

        if (!controller.signal.aborted) {
          setOrder(data);
        }
      } catch (fetchError) {
        if (
          !controller.signal.aborted &&
          fetchError.name !== "AbortError"
        ) {
          setError(
            fetchError.message || "loadFailed"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchOrder();

    return () => {
      controller.abort();
    };
  }, [orderId]);

  const getErrorText = () => {
    if (!error) {
      return t(
        "orderSuccess.unavailableMessage"
      );
    }

    return t(
      `orderSuccess.errors.${error}`,
      {
        defaultValue: t(
          "orderSuccess.unavailableMessage"
        ),
      }
    );
  };

  if (loading) {
    return (
      <main className="order-success-page">
        <div className="order-success-card">
          <p>
            {t("orderSuccess.loading")}
          </p>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="order-success-page">
        <div className="order-success-card">
          <h1>
            {t(
              "orderSuccess.unavailableTitle"
            )}
          </h1>

          <p className="order-success-message">
            {getErrorText()}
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
    <main className="order-success-page">
      <div className="order-success-card">
        {/* Confirmation heading */}
        <div className="success-icon">
          ✓
        </div>

        <p className="section-eyebrow">
          {t(
            "orderSuccess.confirmedEyebrow"
          )}
        </p>

        <h1>
          {t("orderSuccess.thankYou")}
        </h1>

        <p className="order-success-message">
          {t(
            "orderSuccess.successMessage",
            {
              name:
                order.customer.fullName,
            }
          )}
        </p>

        {/* Order number */}
        <div className="order-number">
          <span>
            {t("orderSuccess.orderId")}
          </span>

          <strong>
            {order._id}
          </strong>
        </div>

        {/* Order details */}
        <div className="order-success-details">
          <div className="summary-row">
            <span>
              {t(
                "orderSuccess.orderStatus"
              )}
            </span>

            <strong>
              {order.orderStatus}
            </strong>
          </div>

          <div className="summary-row">
            <span>
              {t(
                "orderSuccess.paymentMethod"
              )}
            </span>

            <strong>
              {order.paymentMethod === "cod"
                ? t(
                    "orderSuccess.cashOnDelivery"
                  )
                : t(
                    "orderSuccess.onlinePayment"
                  )}
            </strong>
          </div>

          <div className="summary-row">
            <span>
              {t(
                "orderSuccess.deliveryArea"
              )}
            </span>

            <strong>
              {order.delivery.area}
            </strong>
          </div>
        </div>

        {/* Ordered products */}
        <div className="order-success-items">
          <h2>
            {t(
              "orderSuccess.orderItems"
            )}
          </h2>

          {order.items.map(
            (item, index) => (
              <div
                className="checkout-product"
                key={`${item.product}-${index}`}
              >
                <div>
                  <strong>
                    {item.name}
                  </strong>

                  <p>
                    {t(
                      "orderSuccess.quantityShort"
                    )}
                    : {item.quantity}
                  </p>
                </div>

                <span>
                  {formatPrice(
                    Number(item.price) *
                      Number(
                        item.quantity
                      )
                  )}
                </span>
              </div>
            )
          )}
        </div>

        {/* Order totals */}
        <div className="summary-row">
          <span>
            {t(
              "orderSuccess.subtotal"
            )}
          </span>

          <strong>
            {formatPrice(
              order.subtotal
            )}
          </strong>
        </div>

        <div className="summary-row">
          <span>
            {t(
              "orderSuccess.delivery"
            )}
          </span>

          <strong>
            {Number(
              order.deliveryFee
            ) === 0
              ? t(
                  "orderSuccess.freeDelivery",
                  {
                    price:
                      formatPrice(0),
                  }
                )
              : formatPrice(
                  order.deliveryFee
                )}
          </strong>
        </div>

        <div className="summary-total">
          <span>
            {t("orderSuccess.total")}
          </span>

          <strong>
            {formatPrice(order.total)}
          </strong>
        </div>

        <p className="order-success-note">
          {t(
            "orderSuccess.referenceNote"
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

export default OrderSuccessPage;