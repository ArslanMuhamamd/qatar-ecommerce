
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./CheckoutPage.css";
import GiftFields from "./GiftFields";
import DeliveryProgress from "../components/DeliveryProgress";
import { useCart } from "../context/CartContext.jsx";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// Each size/color combination is a separate cart item.
const getCartItemKey = (item) =>
  item.variantId
    ? `${item._id}:${item.variantId}`
    : item._id;

// Determine availability for the exact selected variant.
// Products without variants continue using normal stock.
function getLineAvailability(item, product) {
  if (!product) {
    return {
      selectedVariant: null,
      variantValid: false,
      stock: 0,
    };
  }

  const variants = Array.isArray(product.variants)
    ? product.variants
    : [];

  const selectedVariant = item.variantId
    ? variants.find(
        (variant) =>
          String(variant._id) === String(item.variantId)
      )
    : null;

  const variantValid =
    variants.length > 0
      ? Boolean(selectedVariant)
      : !item.variantId;

  const value = variantValid
    ? Number(
        selectedVariant
          ? selectedVariant.stock
          : product.stock
      )
    : 0;

  return {
    selectedVariant,
    variantValid,
    stock:
      Number.isSafeInteger(value) && value > 0
        ? value
        : 0,
  };
}

// Validate both individual variant quantities
// and the combined stock of each product.
function cartInventoryValid(rows) {
  if (rows.length === 0) {
    return false;
  }

  const quantitiesByProduct = new Map();
  const quantitiesByVariant = new Map();

  for (const row of rows) {
    const {
      savedItem,
      currentProduct,
      variantValid,
      stock,
    } = row;

    const quantity = Number(savedItem.quantity);

    if (
      !currentProduct ||
      !variantValid ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > stock
    ) {
      return false;
    }

    const itemKey = getCartItemKey(savedItem);

    const variantTotal =
      (quantitiesByVariant.get(itemKey) || 0) +
      quantity;

    if (
      !Number.isSafeInteger(variantTotal) ||
      variantTotal > stock
    ) {
      return false;
    }

    quantitiesByVariant.set(
      itemKey,
      variantTotal
    );

    const productTotal =
      (quantitiesByProduct.get(savedItem._id) || 0) +
      quantity;

    const productStock = Number(
      currentProduct.stock
    );

    if (
      !Number.isSafeInteger(productTotal) ||
      !Number.isSafeInteger(productStock) ||
      productTotal > productStock
    ) {
      return false;
    }

    quantitiesByProduct.set(
      savedItem._id,
      productTotal
    );
  }

  return true;
}

// Coupon validation uses product totals.
// Combine quantities from different variants
// of the same product for the coupon preview.
function getCouponItems(items) {
  const quantities = new Map();

  for (const item of items) {
    quantities.set(
      item._id,
      (quantities.get(item._id) || 0) +
        Number(item.quantity)
    );
  }

  return [...quantities].map(
    ([product, quantity]) => ({
      product,
      quantity,
    })
  );
}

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
    minimum: data.minimum || 0,
    freeAt: data.freeAt || 0,
    days: Array.isArray(data.days) ? data.days : [],
    supportsGifts: data.supportsGifts === true,
    supportsGiftTransfer: data.supportsGiftTransfer === true,
  };
}

// Validate coupons against current product prices.
async function fetchCouponPreview(
  code,
  items,
  signal
) {
  const response = await fetch(
    `${API_URL}/api/coupons/validate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code,
        items: getCouponItems(items),
      }),
      signal,
      cache: "no-store",
    }
  );

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message ||
        "Could not validate the discount code."
    );
  }

  return data;
}
const PENDING_ORDER_TOKEN_KEY =
  "qatarstore:pendingOrderToken";

function getOrCreatePendingOrderToken() {
  const existingToken = sessionStorage.getItem(
    PENDING_ORDER_TOKEN_KEY
  );

  if (/^[a-f0-9]{64}$/.test(existingToken || "")) {
    return existingToken;
  }

  // Generate a cryptographically secure 32-byte token.
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);

  const token = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  // Preserve this token if the connection fails
  // and the customer needs to retry.
  sessionStorage.setItem(
    PENDING_ORDER_TOKEN_KEY,
    token
  );

  return token;
}

function CheckoutPage() {
  const { t, i18n } = useTranslation();

  const isArabic =
    i18n.language?.startsWith("ar");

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

  // Product prices and stock.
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

  // Delivery quote.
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

  // Order submission.
  const [submitting, setSubmitting] =
    useState(false);

  const [submitError, setSubmitError] =
    useState("");

  // Discount code.
  const [couponInput, setCouponInput] =
    useState("");

  const [
    appliedCoupon,
    setAppliedCoupon,
  ] = useState(null);

  const [couponLoading, setCouponLoading] =
    useState(false);

  const [couponError, setCouponError] =
    useState("");

  const [gift, setGift] = useState(null);
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const couponRequestRef = useRef(null);
  const cartSignatureRef = useRef("");

  // Refresh product prices and stock.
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
          throw new Error(
            "invalidProductInfo"
          );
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
      if (
        document.visibilityState === "visible"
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

  // Refresh the delivery quote.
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
        const quote =
          await fetchDeliveryQuote(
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

  // Match each cart item to its current product
  // and exact size/color variant.
  const productsById = new Map(
    currentProducts.map((product) => [
      product._id,
      product,
    ])
  );

  const checkoutItems = cartItems.map(
    (item) => {
      const currentProduct =
        productsById.get(item._id);

      return {
        savedItem: item,
        currentProduct,
        ...getLineAvailability(
          item,
          currentProduct
        ),
      };
    }
  );

  const productsVerified =
    !checking && !checkError;

  const allProductsAvailable =
    productsVerified &&
    checkoutItems.every(
      ({ currentProduct }) =>
        Boolean(currentProduct)
    );

  // Prices come from the current database data.
  const currentSubtotalCents =
    checkoutItems.reduce(
      (
        total,
        { savedItem, currentProduct }
      ) => {
        if (!currentProduct) {
          return total;
        }

        const priceCents = Math.round(
          Number(currentProduct.price) * 100
        );

        return (
          total +
          priceCents *
            Number(savedItem.quantity)
        );
      },
      0
    );

  const currentSubtotal =
    currentSubtotalCents / 100;

  const cartQuantitiesValid =
    cartInventoryValid(checkoutItems);

  // Coupon previews must be invalidated whenever
  // cart variants, quantities, prices, or stock change.
  const cartSignature = JSON.stringify(
    checkoutItems
      .map(
        ({
          savedItem,
          currentProduct,
          selectedVariant,
        }) => [
          getCartItemKey(savedItem),
          Number(savedItem.quantity),
          currentProduct
            ? Math.round(
                Number(currentProduct.price) *
                  100
              )
            : null,
          currentProduct
            ? Number(currentProduct.stock)
            : null,
          selectedVariant
            ? Number(selectedVariant.stock)
            : null,
        ]
      )
      .sort((a, b) =>
        String(a[0]).localeCompare(
          String(b[0])
        )
      )
  );

  cartSignatureRef.current =
    cartSignature;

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
    appliedCoupon?.cartSignature ===
      cartSignature &&
    appliedCoupon?.subtotalCents ===
      currentSubtotalCents
      ? appliedCoupon
      : null;

  const needsCouponApply =
    couponCode.length > 0 &&
    !validAppliedCoupon;

  const discountCents =
    validAppliedCoupon?.discountCents || 0;

  const quoteReady =
    !quoteLoading &&
    !quoteError &&
    deliveryQuote !== null &&
    deliveryQuote.area === formData.area;

  const netCents = currentSubtotalCents - discountCents;
  const feeFor = quote => quote.freeAt > 0 && netCents >= Math.round(quote.freeAt * 100)
    ? 0 : quote.deliveryFee;
  const belowMinimum = quoteReady && netCents < Math.round(deliveryQuote.minimum * 100);
  const deliveryFee = quoteReady
    ? feeFor(deliveryQuote)
    : null;

  const currentTotal =
    deliveryFee === null
      ? null
      : (
          currentSubtotalCents -
          discountCents +
          Math.round(deliveryFee * 100)
        ) / 100;

  const days = deliveryQuote?.days || [];
  const slots = days.find(item => item.date === day)?.slots || [];
  const requested = day && slots.includes(slot) ? day + " " + slot : "";
  const expired = text("That delivery time is no longer available. Please choose again.",
    "لم يعد موعد التوصيل متاحاً. يرجى اختيار موعد آخر.");
  const signature = gift?.signature?.trim();
  const cardMessage = [gift?.message?.trim(), signature && "— " + signature].filter(Boolean).join("\n\n");
  const transfer = gift?.transfer === true;
  const canPlaceOrder =
    productsVerified &&
    allProductsAvailable &&
    cartQuantitiesValid &&
    quoteReady &&
    cardMessage.length <= 250 &&
    !belowMinimum &&
    (!day || Boolean(requested)) &&
    (!gift || deliveryQuote.supportsGifts) &&
    (!transfer || (deliveryQuote.supportsGiftTransfer && currentTotal > 0)) &&
    !couponLoading &&
    !needsCouponApply;

  // Updating a coupon invalidates the old preview.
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

  // Apply a coupon using the backend.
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

    const signatureAtRequest =
      cartSignature;

    const controller =
      new AbortController();

    couponRequestRef.current?.abort();
    couponRequestRef.current = controller;

    setCouponLoading(true);
    setAppliedCoupon(null);

    try {
      const data =
        await fetchCouponPreview(
          couponCode,
          cartItems,
          controller.signal
        );

      if (
        controller.signal.aborted ||
        cartSignatureRef.current !==
          signatureAtRequest
      ) {
        return;
      }

      const subtotalCents = Math.round(
        Number(data?.subtotal) * 100
      );

      const returnedDiscountCents =
        Math.round(
          Number(data?.discountAmount) *
            100
        );

      if (
        data?.valid !== true ||
        data.couponCode !== couponCode ||
        !Number.isSafeInteger(
          subtotalCents
        ) ||
        subtotalCents !==
          currentSubtotalCents ||
        !Number.isSafeInteger(
          returnedDiscountCents
        ) ||
        returnedDiscountCents < 0 ||
        returnedDiscountCents >
          subtotalCents
      ) {
        throw new Error(
          "Please refresh your cart and reapply the discount code."
        );
      }

      setAppliedCoupon({
        code: data.couponCode,
        discountCents:
          returnedDiscountCents,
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
      if (
        couponRequestRef.current ===
        controller
      ) {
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
    setRefreshKey(
      (value) => value + 1
    );
  };

  // Final verification before creating an order.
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
      // Refresh product prices and variant stock.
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
        throw new Error(
          "invalidProductInfo"
        );
      }

      const latestById = new Map(
        latestProducts.map((product) => [
          product._id,
          product,
        ])
      );

      const latestRows = cartItems.map(
        (item) => {
          const currentProduct =
            latestById.get(item._id);

          return {
            savedItem: item,
            currentProduct,
            ...getLineAvailability(
              item,
              currentProduct
            ),
          };
        }
      );

      const invalidCart =
        !cartInventoryValid(latestRows);

      const priceChanged =
        cartItems.some((item) => {
          const displayed =
            productsById.get(item._id);

          const latest =
            latestById.get(item._id);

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
        setSubmitError(
          "availabilityChanged"
        );
        return;
      }

      if (priceChanged) {
        setSubmitError("pricesChanged");
        return;
      }

      // Delivery fees are rechecked on submission.
      const latestQuote =
        await fetchDeliveryQuote(
          formData.area
        );

      setDeliveryQuote(latestQuote);
      if (netCents < Math.round(latestQuote.minimum * 100)) return;
      if (day && !latestQuote.days.some(item => item.date === day && item.slots.includes(slot))) {
        setSlot("");
        setSubmitError("server:" + expired);
        return;
      }
      if (gift && !latestQuote.supportsGifts) return;
      if (transfer && !latestQuote.supportsGiftTransfer) {
        setSubmitError(text("Bank transfer is unavailable. Refresh checkout.", "التحويل غير متاح. حدّث الصفحة."));
        return;
      }

      if (
        Math.round(
          feeFor(latestQuote) * 100
        ) !==
        Math.round(deliveryFee * 100)
      ) {
        setSubmitError(
          "deliveryFeeChanged"
        );
        return;
      }

      // Revalidate the applied coupon.
      if (validAppliedCoupon) {
        try {
          const latestDiscount =
            await fetchCouponPreview(
              validAppliedCoupon.code,
              cartItems
            );

          const newDiscountCents =
            Math.round(
              Number(
                latestDiscount.discountAmount
              ) * 100
            );

          const newSubtotalCents =
            Math.round(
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

      // Prices are calculated on the server.
      // Each variant product sends its selected ID.
      const orderData = {
        checkoutToken: getOrCreatePendingOrderToken(),
        ...(gift ? { gift: { ...gift, message: cardMessage, signature: undefined } } : {}),
        customer: {
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
        },
        delivery: {
          expectedFee: deliveryFee,
          ...(requested ? { requestedWindow: requested } : {}),
          area: formData.area,
          address: formData.address.trim(),
          notes: formData.notes.trim(),
        },
        items: cartItems.map((item) => ({
          product: item._id,
          ...(item.variantId
            ? { variantId: item.variantId }
            : {}),
          quantity: Number(item.quantity),
        })),
        paymentMethod: transfer ? "bank_transfer" : "cod",
        couponCode:
          validAppliedCoupon?.code || "",
      };

      const response = await fetch(
        `${API_URL}/api/orders${gift ? "/gift" : ""}`,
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
        if (data?.code === "DELIVERY_CHANGED") {
          const updated = await fetchDeliveryQuote(formData.area);
          setDeliveryQuote(updated);
          if (day && !updated.days.some(item => item.date === day && item.slots.includes(slot))) setSlot("");
          setSubmitError("server:" + text("Delivery options changed. Review the fee and time before placing your order.",
            "تغيّرت خيارات التوصيل. راجع الرسوم والموعد قبل تأكيد الطلب."));
          return;
        }
        if (data?.code === "WINDOW_UNAVAILABLE") {
          setSlot("");
          setSubmitError("server:" + expired);
          setDeliveryQuote(await fetchDeliveryQuote(formData.area));
          return;
        }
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

        if (
          response.status === 400 &&
          typeof data?.message === "string"
        ) {
          throw new Error(
            `server:${data.message}`
          );
        }

        throw new Error(
          "failedPlaceOrder"
        );
      }

      if (
        !data?.order?._id ||
        typeof data.confirmationToken !==
          "string"
      ) {
        throw new Error(
          "failedPlaceOrder"
        );
      }

      const orderId = data.order._id;

      // Preserve the private confirmation token.
      sessionStorage.setItem(
        `orderConfirmationToken:${orderId}`,
        data.confirmationToken
      );
      // The order succeeded. A future checkout
// must receive a different token.
sessionStorage.removeItem(PENDING_ORDER_TOKEN_KEY);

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
    ? submitError.startsWith("server:")
      ? submitError.slice(7)
      : t(`checkout.errors.${submitError}`, {
          defaultValue: t(
            "checkout.errors.somethingWrong"
          ),
        })
    : "";

  // Informational only. Product markdowns are already reflected in currentSubtotalCents.
  const includedSavings = allProductsAvailable && cartQuantitiesValid
    ? checkoutItems.reduce((sum, { savedItem, currentProduct }) => {
        const before = Math.round(Number(currentProduct.compareAtPrice) * 100);
        const now = Math.round(Number(currentProduct.price) * 100);
        return Number.isSafeInteger(before) && before > now
          ? sum + (before - now) * Number(savedItem.quantity)
          : sum;
      }, 0)
    : 0;

  // Empty cart.
  if (cartItems.length === 0) {
    return (
      <main className="checkout-page ms-pay">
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
    <main className="checkout-page ms-pay">
      <div className="checkout-heading">
        <div>
          <p className="section-eyebrow">
            {t("checkout.eyebrow")}
          </p>
          <h1>{t("checkout.heading")}</h1>
        </div>
        {/* Refresh availability */}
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
      </div>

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

      {productsVerified &&
        allProductsAvailable &&
        !cartQuantitiesValid && (
          <p
            className="checkout-error"
            role="alert"
          >
            {text(
              "A product or selected size/color is unavailable, or its stock has changed. Please return to your cart.",
              "أحد المنتجات أو خيارات المقاس واللون غير متوفر، أو تغير المخزون. يرجى العودة إلى السلة."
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
              {t("checkout.contactInformation")}
            </h2>

            <div className="checkout-fields">
              <div className="form-group">
                <label htmlFor="fullName">
                  {t("checkout.fullName")}
                </label>

                <input
                  id="fullName"
                  autoComplete="name"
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
                  autoComplete="tel"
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
                  {t("checkout.email")} <small>{text("(optional)", "(اختياري)")}</small>
                </label>

                <input
                  id="email"
                  autoComplete="email"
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

                <p className="ms-quote" role="status">
                  {!formData.area
                    ? text("Choose an area to see the delivery fee.", "اختر المنطقة لمعرفة رسوم التوصيل.")
                    : quoteReady
                      ? [t("checkout.delivery"), formatPrice(deliveryFee)].join(" · ")
                      : null}
                </p>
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

              {(gift || (quoteReady && deliveryQuote.supportsGifts)) && (
                <GiftFields cardMessage={cardMessage} gift={gift} setGift={setGift} text={text} disabled={submitting} />
              )}
              {gift && quoteReady && !deliveryQuote.supportsGifts && (
                <p role="alert">{text("Gifts are unavailable. Clear the gift option to place a regular order.",
                  "خيار الهدية غير متاح. ألغِ الخيار لإتمام طلب عادي.")}</p>
              )}
              <div className="form-group form-group-full">
                <label htmlFor="address">
                  {gift ? text("Recipient delivery address", "عنوان توصيل المستلم") : t("checkout.deliveryAddress")}
                </label>

                <textarea
                  id="address"
                  autoComplete={gift ? "off" : "street-address"}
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

              {quoteReady && (days.length > 0 || day) && (
                <fieldset className="form-group-full ms-window" disabled={submitting}>
                  <legend>{text("Preferred delivery", "موعد التوصيل المفضل")}</legend>
                  <label htmlFor="deliveryDay">{text("Date · Qatar time", "التاريخ · بتوقيت قطر")}</label>
                  <select id="deliveryDay" value={day} onChange={event => {
                    setDay(event.target.value);
                    setSlot("");
                    setSubmitError("");
                  }}>
                    <option value="">{text("Standard delivery · No preference", "توصيل عادي · بدون موعد محدد")}</option>
                    {day && !days.some(item => item.date === day) &&
                      <option value={day} disabled>{text("Choose another date", "اختر تاريخاً آخر")}</option>}
                    {days.map(({ date, slots: times }, index) => {
                      const label = new Date(date + "T12:00:00Z").toLocaleDateString(isArabic ? "ar-QA" : "en-GB",
                        { timeZone: "Asia/Qatar", weekday: "short", day: "numeric", month: "short", year: "numeric" });
                      const prefix = index === 0 ? text("Today · ", "اليوم · ") :
                        index === 1 ? text("Tomorrow · ", "غداً · ") : "";
                      return <option key={date} value={date} disabled={!times.length}>
                        {prefix + label + (times.length ? "" : text(" · Closed", " · غير متاح"))}
                      </option>;
                    })}
                  </select>
                  {day && <>
                    <p>{slots.length ? text("Choose a time window", "اختر فترة التوصيل") : expired}</p>
                    <div className="ms-slots">
                      {slots.map(time => <label key={time}>
                        <input type="radio" name="deliveryWindow" required checked={slot === time}
                          onChange={() => { setSlot(time); setSubmitError(""); }} />
                        <bdi dir="ltr">{time}</bdi>
                      </label>)}
                    </div>
                    <p>{text("We’ll confirm your requested time separately.", "سنؤكد الموعد المطلوب معك لاحقاً.")}</p>
                  </>}
                </fieldset>
              )}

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

            {transfer && quoteReady && (!deliveryQuote.supportsGiftTransfer || currentTotal === 0) &&
              <p role="alert">{text("Transfer unavailable for this order. Choose cash on delivery.", "التحويل غير متاح لهذا الطلب. اختر الدفع عند التوصيل.")}</p>}
            {gift && (transfer || (deliveryQuote?.supportsGiftTransfer && currentTotal > 0)) && (
              <label className="payment-option">
                <input type="radio" name="paymentMethod" checked={transfer} disabled={submitting}
                  onChange={() => setGift(prev => ({ ...prev, transfer: true, acceptCOD: false }))} />
                <div>
                  <strong>{text("Bank transfer before delivery", "تحويل بنكي قبل التوصيل")}</strong>
                  <p>{text("We’ll contact you privately with bank details. We prepare the gift after confirming full payment. The recipient pays nothing.",
                    "سنتواصل معك لإرسال بيانات الحساب. نجهز الهدية بعد تأكيد استلام المبلغ كاملاً. لن يدفع المستلم شيئاً.")}</p>
                </div>
              </label>
            )}
            <label className="payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={!transfer}
                disabled={submitting}
                onChange={() => gift && setGift(prev => ({ ...prev, transfer: false, acceptCOD: false }))}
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

            {gift && !transfer && (
              <label className="gift-choice">
                <input type="checkbox" required checked={gift.acceptCOD} disabled={submitting}
                  onChange={event => setGift({ ...gift, acceptCOD: event.target.checked })} />
                {text("I understand the recipient may need to pay and see the amount at delivery.",
                  "أفهم أن المستلم قد يحتاج إلى معرفة المبلغ ودفعه عند التوصيل.")}
              </label>
            )}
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
              ({
                savedItem,
                currentProduct,
                selectedVariant,
                variantValid,
                stock,
              }) => {
                const quantity = Number(
                  savedItem.quantity
                );

                const size =
                  selectedVariant?.size ||
                  savedItem.variantSize ||
                  "";

                const color =
                  selectedVariant?.color ||
                  savedItem.variantColor ||
                  "";

                const photo = (currentProduct || savedItem).images?.[0];
                const title = (isArabic && currentProduct?.nameAr?.trim()) ||
                  currentProduct?.name || (isArabic && savedItem.nameAr?.trim()) || savedItem.name;
                const variantLabel = [
                  size
                    ? `${text(
                        "Size",
                        "المقاس"
                      )}: ${size}`
                    : "",
                  color
                    ? `${text(
                        "Color",
                        "اللون"
                      )}: ${color}`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" — ");

                return (
                  <div
                    className="checkout-product"
                    key={getCartItemKey(
                      savedItem
                    )}
                  >
                    {photo ? (
                      <img className="ms-thumb" src={photo} alt="" width="64" height="64" />
                    ) : (
                      <span className="ms-thumb" aria-hidden="true">—</span>
                    )}
                    <div>
                      <strong>{title}</strong>

                      {variantLabel && (
                        <p
                          style={{
                            color: "#374151",
                            fontWeight: 600,
                          }}
                        >
                          {variantLabel}
                        </p>
                      )}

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
                        !variantValid && (
                          <p className="checkout-error">
                            {text(
                              "Please choose an available size/color option from the product page.",
                              "يرجى اختيار مقاس أو لون متوفر من صفحة المنتج."
                            )}
                          </p>
                        )}

                      {productsVerified &&
                        currentProduct &&
                        variantValid &&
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

          {includedSavings > 0 && (
            <p className="ms-included">
              {text(
                `Subtotal includes ${formatPrice(includedSavings / 100)} in product savings.`,
                `يشمل المجموع الفرعي خصومات المنتجات بقيمة ${formatPrice(includedSavings / 100)}.`
              )}
            </p>
          )}

          {/* Discount Code */}
          <section className="ms-code">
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
                onChange={
                  handleCouponInputChange
                }
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter"
                  ) {
                    event.preventDefault();

                    if (
                      !validAppliedCoupon
                    ) {
                      handleApplyCoupon();
                    }
                  }
                }}
                disabled={submitting}
                style={{
                  flex: "1 1 135px",
                  minWidth: 0,
                  padding: "10px",
                  border:
                    "1px solid #d1d5db",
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
                    : text(
                        "Apply",
                        "تطبيق"
                      )}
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
                {text(
                  "Discount",
                  "الخصم"
                )}{" "}
                ({validAppliedCoupon.code})
              </span>

              <strong
                style={{
                  color: "#047857",
                }}
              >
                −{formatPrice(
                  discountCents / 100
                )}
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
                ? t(
                    "checkout.calculating"
                  )
                : quoteError
                ? t(
                    "common.unavailable"
                  )
                : quoteReady
                ? deliveryFee === 0
                  ? t(
                      "checkout.freeDelivery",
                      {
                        price: formatPrice(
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

          {quoteReady && productsVerified && allProductsAvailable && cartQuantitiesValid &&
            !couponLoading && !needsCouponApply && (
              <DeliveryProgress quote={deliveryQuote} cents={netCents} arabic={isArabic} />
            )}

          {/* Final Total */}
          <div className="summary-total" aria-live="polite" aria-atomic="true">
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

          {requested && quoteReady && <p className="gift-summary">
            {text("Requested delivery (Qatar)", "موعد التوصيل المطلوب بتوقيت قطر")} · <bdi dir="ltr">{requested}</bdi>
          </p>}
          {gift && <p className="gift-summary">{transfer ? text("Bank transfer · No payment from the recipient", "تحويل بنكي · لا يدفع المستلم شيئاً") : text("Gift receipt without prices · Cash due at delivery",
            "إيصال هدية بدون أسعار · الدفع عند التوصيل")}</p>}

          {belowMinimum && <p role="alert">
            {text("Minimum order after discounts: ", "الحد الأدنى للطلب بعد الخصومات: ")}
            {formatPrice(deliveryQuote.minimum)}
          </p>}
          {/* Order Error */}
          {submitError && (
            <p
              className="checkout-error"
              role="alert"
            >
              {submitErrorText}
            </p>
          )}

          {!formData.area && allProductsAvailable && cartQuantitiesValid && (
            <a href="#area" className="ms-area-link">
              {text("Select a delivery area to calculate your total", "اختر منطقة التوصيل لحساب الإجمالي")}
            </a>
          )}

          {/* Place Order */}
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
            {t("checkout.backToCart")}
          </Link>
        </aside>
      </form>
    </main>
  );
}

export default CheckoutPage;
