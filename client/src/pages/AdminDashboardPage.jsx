
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const REFRESH_INTERVAL = 30000;

const SALES_DATE_FILTERS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "all", label: "All Time" },
];

const qatarDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Qatar",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function getQatarDateKey(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const parts = Object.fromEntries(
    qatarDateFormatter
      .formatToParts(date)
      .map(({ type, value }) => [type, value])
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

function getOrderAmount(order) {
  const amount = Number(order.total);

  return Number.isFinite(amount) && amount >= 0
    ? amount
    : 0;
}

function formatQAR(amount) {
  return `QAR ${Number(amount).toFixed(2)}`;
}

// Properly quote CSV fields and protect spreadsheet software
// against formulas entered into customer text fields.
function escapeCsvCell(value) {
  const raw = String(value ?? "");

  const unsafeFormula = /^\s*[=+\-@]/.test(raw);
  const longNumber = /^\d{16,}$/.test(raw);

  const safe =
    unsafeFormula || longNumber ? `'${raw}` : raw;

  return `"${safe.replace(/"/g, '""')}"`;
}

function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const [salesDateFilter, setSalesDateFilter] =
    useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");

  const [newArrivalIds, setNewArrivalIds] =
    useState([]);

  // Load orders and products using protected Admin APIs.
  useEffect(() => {
    const controller = new AbortController();

    let requestInProgress = false;
    let seenOrderIds = null;

    const fetchDashboardData = async (
      initialLoad = false
    ) => {
      if (requestInProgress) return;

      requestInProgress = true;

      if (initialLoad) {
        setLoading(true);
        setError("");
      } else {
        setRefreshError("");
      }

      try {
        const token = localStorage.getItem("adminToken");

        if (!token) {
          throw new Error(
            "Admin session not found. Please sign in again."
          );
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const ordersRequest = fetch(
          `${API_URL}/api/orders`,
          {
            headers,
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const productsRequest = initialLoad
          ? fetch(
              `${API_URL}/api/products/admin/all`,
              {
                headers,
                signal: controller.signal,
                cache: "no-store",
              }
            )
          : Promise.resolve(null);

        const [
          ordersResponse,
          productsResponse,
        ] = await Promise.all([
          ordersRequest,
          productsRequest,
        ]);

        const ordersData = await ordersResponse.json();

        const productsData = initialLoad
          ? await productsResponse.json()
          : null;

        if (!ordersResponse.ok) {
          throw new Error(
            ordersData.message || "Failed to fetch orders"
          );
        }

        if (initialLoad && !productsResponse.ok) {
          throw new Error(
            productsData.message ||
              "Failed to fetch products"
          );
        }

        if (
          !Array.isArray(ordersData) ||
          (initialLoad && !Array.isArray(productsData))
        ) {
          throw new Error(
            "Invalid dashboard information received."
          );
        }

        if (controller.signal.aborted) return;

        // Detect new orders arriving while the page is open.
        if (seenOrderIds !== null) {
          const newlyArrived = ordersData
            .filter(
              (order) =>
                order.orderStatus === "pending" &&
                !seenOrderIds.has(String(order._id))
            )
            .map((order) => String(order._id));

          if (newlyArrived.length > 0) {
            setNewArrivalIds((previous) => [
              ...new Set([...previous, ...newlyArrived]),
            ]);
          }
        }

        seenOrderIds = new Set(
          ordersData.map((order) => String(order._id))
        );

        setOrders(ordersData);

        if (initialLoad) {
          setProducts(productsData);
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          const message =
            fetchError.message ||
            "Could not load the dashboard.";

          if (initialLoad) {
            setError(message);
          } else {
            setRefreshError(message);
          }
        }
      } finally {
        requestInProgress = false;

        if (initialLoad && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData(true);

    const intervalId = setInterval(() => {
      fetchDashboardData(false);
    }, REFRESH_INTERVAL);

    return () => {
      clearInterval(intervalId);
      controller.abort();
    };
  }, []);

  if (loading) {
    return (
      <main className="admin-dashboard-page">
        <p>Loading dashboard...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="admin-dashboard-page">
        <h1>Dashboard</h1>
        <p role="alert">{error}</p>
      </main>
    );
  }

  // Pending order notifications.
  const pendingOrderList = orders
    .filter((order) => order.orderStatus === "pending")
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

  const pendingOrders = pendingOrderList.length;

  const newPendingArrivals = pendingOrderList.filter(
    (order) =>
      newArrivalIds.includes(String(order._id))
  ).length;

  // Filter orders by placement date in Qatar.
  const todayKey = getQatarDateKey(new Date());

  const daysToInclude =
    salesDateFilter === "today"
      ? 1
      : salesDateFilter === "7d"
      ? 7
      : salesDateFilter === "30d"
      ? 30
      : null;

  let firstDateKey = "";

  if (daysToInclude !== null) {
    const startDate = new Date(
      `${todayKey}T00:00:00Z`
    );

    startDate.setUTCDate(
      startDate.getUTCDate() - (daysToInclude - 1)
    );

    firstDateKey = startDate.toISOString().slice(0, 10);
  }

  const salesFilteredOrders = orders.filter((order) => {
    if (salesDateFilter === "all") {
      return true;
    }

    const orderDateKey = getQatarDateKey(
      order.createdAt
    );

    return (
      orderDateKey >= firstDateKey &&
      orderDateKey <= todayKey
    );
  });

  // Export CSV for the selected date range.
  // Include all order/payment statuses for reconciliation.
  const handleExportSalesReport = () => {
    if (salesFilteredOrders.length === 0) return;

    const headers = [
      "Order Date (Qatar)",
      "Order ID",
      "Customer",
      "Subtotal (QAR)",
      "Delivery Fee (QAR)",
      "Order Total (QAR)",
      "Payment Method",
      "Payment Status",
      "Order Status",
    ];

    const rows = [...salesFilteredOrders]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      )
      .map((order) => [
        getQatarDateKey(order.createdAt),
        String(order._id || ""),
        order.customer?.fullName || "",
        getOrderAmount({
          total: order.subtotal,
        }).toFixed(2),
        getOrderAmount({
          total: order.deliveryFee,
        }).toFixed(2),
        getOrderAmount(order).toFixed(2),
        order.paymentMethod === "cod"
          ? "Cash on Delivery"
          : order.paymentMethod || "",
        order.paymentStatus || "",
        order.orderStatus || "",
      ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map(escapeCsvCell).join(",")
      )
      .join("\r\n");

    // UTF-8 BOM helps Excel display Arabic text correctly.
    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download =
      `qatarstore-sales-${salesDateFilter}-${todayKey}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  };

  // Sales calculations.
  // Count only paid, non-cancelled orders as revenue.
  const paidOrders = salesFilteredOrders.filter(
    (order) =>
      order.paymentStatus === "paid" &&
      order.orderStatus !== "cancelled"
  );

  const collectedRevenue = paidOrders.reduce(
    (sum, order) =>
      sum + getOrderAmount(order),
    0
  );

  const awaitingPaymentOrders =
    salesFilteredOrders.filter(
      (order) =>
        order.paymentStatus === "pending" &&
        order.orderStatus !== "cancelled"
    );

  const awaitingPaymentValue =
    awaitingPaymentOrders.reduce(
      (sum, order) =>
        sum + getOrderAmount(order),
      0
    );

  const deliveredOrders = salesFilteredOrders.filter(
    (order) =>
      order.orderStatus === "delivered"
  ).length;

  
  // Top 5 selling products from paid, non-cancelled orders.
  // Uses the currently selected sales date filter.
  const topSellingProducts = (() => {
    const productSales = new Map();

    paidOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const productId = String(
          item.product || item.slug || item.name
        );

        const quantity = Number(item.quantity);
        const price = Number(item.price);

        if (
          !Number.isFinite(quantity) ||
          quantity <= 0
        ) {
          return;
        }

        const existing = productSales.get(productId) || {
          productId,
          name: item.name || "Unknown Product",
          unitsSold: 0,
          revenue: 0,
        };

        existing.unitsSold += quantity;

        if (Number.isFinite(price) && price >= 0) {
          existing.revenue += price * quantity;
        }

        productSales.set(productId, existing);
      });
    });

    return [...productSales.values()]
      .sort(
        (a, b) =>
          b.unitsSold - a.unitsSold ||
          b.revenue - a.revenue
      )
      .slice(0, 5);
  })();


  // Build chart data using the selected period.
  const salesChartData = (() => {
    // All Time: group paid orders by month.
    if (salesDateFilter === "all") {
      const monthlySales = new Map();

      paidOrders.forEach((order) => {
        const monthKey = getQatarDateKey(
          order.createdAt
        ).slice(0, 7);

        if (!/^\d{4}-\d{2}$/.test(monthKey)) {
          return;
        }

        monthlySales.set(
          monthKey,
          (monthlySales.get(monthKey) || 0) +
            getOrderAmount(order)
        );
      });

      return [...monthlySales.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, total]) => ({
          key,
          label: new Date(
            `${key}-01T00:00:00Z`
          ).toLocaleDateString("en-GB", {
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          }),
          total,
        }));
    }

    // Today, 7 Days, or 30 Days: daily sales.
    const numberOfDays =
      salesDateFilter === "today"
        ? 1
        : salesDateFilter === "30d"
        ? 30
        : 7;

    const [year, month, day] = todayKey
      .split("-")
      .map(Number);

    const days = Array.from(
      { length: numberOfDays },
      (_, index) => {
        const date = new Date(
          Date.UTC(
            year,
            month - 1,
            day - (numberOfDays - 1 - index)
          )
        );

        return {
          key: date.toISOString().slice(0, 10),
          label: date.toLocaleDateString(
            "en-GB",
            {
              day: "numeric",
              month: "short",
              timeZone: "UTC",
            }
          ),
          total: 0,
        };
      }
    );

    const daysByKey = new Map(
      days.map((entry) => [
        entry.key,
        entry,
      ])
    );

    paidOrders.forEach((order) => {
      const dateKey = getQatarDateKey(
        order.createdAt
      );

      const chartDay = daysByKey.get(dateKey);

      if (chartDay) {
        chartDay.total += getOrderAmount(order);
      }
    });

    return days;
  })();

  const maximumDailySales = Math.max(
    1,
    ...salesChartData.map((day) => day.total)
  );

  // Existing product statistics.
  const activeProducts = products.filter(
    (product) => product.isActive
  ).length;

  const lowStockProducts = products
    .filter(
      (product) =>
        product.isActive &&
        Number(product.stock) <= 5
    )
    .sort(
      (a, b) =>
        Number(a.stock) - Number(b.stock)
    );

  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  const salesCards = [
    {
      label: "Collected Revenue",
      value: formatQAR(collectedRevenue),
    },
    {
      label: "Paid Orders",
      value: paidOrders.length,
    },
    {
      label: "Awaiting Payment",
      value: formatQAR(awaitingPaymentValue),
    },
    {
      label: "Delivered Orders",
      value: deliveredOrders,
    },
  ];

  return (
    <main className="admin-dashboard-page">
      {/* Dashboard heading */}
      <div className="admin-dashboard-heading">
        <p className="section-eyebrow">
          ADMIN
        </p>

        <h1>Dashboard</h1>
        <p>Overview of your store.</p>
      </div>

      {/* New order notifications */}
      {pendingOrders > 0 && (
        <section
          aria-label="New order notifications"
          className="admin-recent-orders"
          style={{
            marginBottom: "24px",
            padding: "20px",
            background: "#fffbeb",
            border: "1px solid #fcd34d",
            borderRadius: "12px",
          }}
        >
          <div className="admin-recent-orders-heading">
            <h2 style={{ color: "#92400e" }}>
              🔔 New Orders ({pendingOrders})
            </h2>

            <Link to="/admin/orders?status=pending">
              Review Orders →
            </Link>
          </div>

          <p
            role="status"
            aria-live="polite"
            style={{
              color: "#92400e",
              marginTop: "12px",
              marginBottom: "16px",
            }}
          >
            {newPendingArrivals > 0
              ? `🔔 ${newPendingArrivals} new ${
                  newPendingArrivals === 1
                    ? "order has"
                    : "orders have"
                } arrived!`
              : `You have ${pendingOrders} ${
                  pendingOrders === 1
                    ? "order"
                    : "orders"
                } awaiting confirmation.`}
          </p>

          <div className="admin-recent-orders-list">
            {pendingOrderList.slice(0, 3).map(
              (order) => {
                const justArrived =
                  newArrivalIds.includes(
                    String(order._id)
                  );

                return (
                  <Link
                    key={order._id}
                    to={`/admin/orders/${order._id}`}
                    className="admin-recent-order"
                  >
                    <div>
                      <strong>
                        {justArrived
                          ? "🔔 New order received!"
                          : "Order awaiting confirmation"}
                      </strong>

                      <span>
                        {order.customer?.fullName ||
                          "Customer"}
                      </span>

                      <span>
                        {new Date(
                          order.createdAt
                        ).toLocaleString("en-GB")}
                      </span>
                    </div>

                    <div>
                      <strong>
                        {formatQAR(
                          getOrderAmount(order)
                        )}
                      </strong>

                      <span>
                        Pending · View Order →
                      </span>
                    </div>
                  </Link>
                );
              }
            )}
          </div>

          {pendingOrders > 3 && (
            <p style={{ marginTop: "12px" }}>
              <Link to="/admin/orders?status=pending">
                View all {pendingOrders} pending orders →
              </Link>
            </p>
          )}

          <p
            style={{
              fontSize: "13px",
              color: "#92400e",
              marginTop: "12px",
            }}
          >
            Automatically checks for new orders
            every 30 seconds.
          </p>
        </section>
      )}

      {refreshError && (
        <p
          role="alert"
          style={{ color: "#b91c1c" }}
        >
          Unable to refresh dashboard data:{" "}
          {refreshError}
        </p>
      )}

      {/* Sales Overview */}
      <section
        aria-label="Sales Overview"
        style={{ marginBottom: "28px" }}
      >
        <div
          className="admin-recent-orders-heading"
          style={{ marginBottom: "16px" }}
        >
          <h2>Sales Overview</h2>
        </div>

        {/* Sales date filters */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "20px",
          }}
        >
          {SALES_DATE_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() =>
                setSalesDateFilter(filter.value)
              }
              aria-pressed={
                salesDateFilter === filter.value
              }
              style={{
                padding: "10px 16px",
                borderRadius: "8px",
                border:
                  salesDateFilter === filter.value
                    ? "1px solid #0f766e"
                    : "1px solid #d1d5db",
                background:
                  salesDateFilter === filter.value
                    ? "#0f766e"
                    : "#ffffff",
                color:
                  salesDateFilter === filter.value
                    ? "#ffffff"
                    : "#374151",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "13px",
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Export Sales Report button */}
        <div style={{ marginBottom: "20px" }}>
          <button
            type="button"
            onClick={handleExportSalesReport}
            disabled={salesFilteredOrders.length === 0}
            style={{
              padding: "11px 18px",
              borderRadius: "8px",
              border: "1px solid #0f766e",
              background:
                salesFilteredOrders.length === 0
                  ? "#d1d5db"
                  : "#0f766e",
              color: "#ffffff",
              fontWeight: "600",
              cursor:
                salesFilteredOrders.length === 0
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            ↓ Export Sales Report (CSV)
          </button>

          <p
            style={{
              marginTop: "8px",
              color: "#6b7280",
              fontSize: "13px",
            }}
          >
            {salesFilteredOrders.length} orders in
            this date range. Includes all payment and
            delivery statuses.
          </p>
        </div>

        {/* Sales statistics */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "14px",
          }}
        >
          {salesCards.map((card) => (
            <div
              key={card.label}
              style={{
                padding: "20px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                background: "#ffffff",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <span
                style={{
                  color: "#4b5563",
                  fontSize: "14px",
                }}
              >
                {card.label}
              </span>

              <strong
                style={{
                  color: "#111827",
                  fontSize: "24px",
                  overflowWrap: "anywhere",
                }}
              >
                {card.value}
              </strong>
            </div>
          ))}
        </div>

        {/* Sales chart */}
        <div
          style={{
            marginTop: "18px",
            padding: "20px",
            border: "1px solid #e5e7eb",
            borderRadius: "12px",
            background: "#ffffff",
          }}
        >
          <h3
            style={{
              color: "#111827",
              marginTop: 0,
              marginBottom: "6px",
            }}
          >
            Paid Order Value —{" "}
            {
              SALES_DATE_FILTERS.find(
                (filter) =>
                  filter.value === salesDateFilter
              )?.label
            }
          </h3>

          <p
            style={{
              fontSize: "13px",
              color: "#6b7280",
              marginBottom: "20px",
            }}
          >
            Based on order placement dates in
            Qatar time.
          </p>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            {salesChartData.map((day) => (
              <div
                key={day.key}
                aria-label={`${day.label}: ${formatQAR(
                  day.total
                )}`}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginBottom: "6px",
                    fontSize: "13px",
                  }}
                >
                  <span
                    style={{ color: "#374151" }}
                  >
                    {day.label}
                  </span>

                  <strong
                    style={{ color: "#111827" }}
                  >
                    {formatQAR(day.total)}
                  </strong>
                </div>

                <div
                  style={{
                    width: "100%",
                    height: "14px",
                    background: "#e5e7eb",
                    borderRadius: "999px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${
                        (day.total / maximumDailySales) *
                        100
                      }%`,
                      height: "100%",
                      background: "#0f766e",
                      borderRadius: "999px",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p
            style={{
              marginTop: "20px",
              fontSize: "12px",
              color: "#6b7280",
            }}
          >
            Sales are grouped by the date the order
            was placed, not the date payment was
            collected.
          </p>
        </div>

        <p
          style={{
            marginTop: "12px",
            fontSize: "13px",
            color: "#6b7280",
          }}
        >
          Collected revenue includes delivery fees
          and only orders recorded as paid.
          Cancelled, refunded, and unpaid orders
          are not included.
        </p>
      </section>
          
      {/* Top-Selling Products */}
      <section
        aria-label="Top-Selling Products"
        style={{
          marginBottom: "28px",
          padding: "20px",
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: "12px",
        }}
      >
        <h2
          style={{
            marginTop: 0,
            marginBottom: "8px",
            color: "#111827",
          }}
        >
          🏆 Top-Selling Products
        </h2>

        <p
          style={{
            fontSize: "13px",
            color: "#6b7280",
            marginBottom: "20px",
          }}
        >
          Top 5 products by units sold —{" "}
          {
            SALES_DATE_FILTERS.find(
              (filter) =>
                filter.value === salesDateFilter
            )?.label
          }
        </p>

        {topSellingProducts.length === 0 ? (
          <p style={{ color: "#6b7280" }}>
            No paid product sales for this period.
          </p>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            {topSellingProducts.map(
              (product, index) => (
                <div key={product.productId}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                      marginBottom: "8px",
                    }}
                  >
                    <div>
                      <strong
                        style={{ color: "#111827" }}
                      >
                        {index + 1}. {product.name}
                      </strong>

                      <div
                        style={{
                          fontSize: "12px",
                          color: "#6b7280",
                          marginTop: "4px",
                        }}
                      >
                        {formatQAR(product.revenue)}{" "}
                        product revenue
                      </div>
                    </div>

                    <strong
                      style={{
                        color: "#0f766e",
                        fontSize: "14px",
                      }}
                    >
                      {product.unitsSold}{" "}
                      {product.unitsSold === 1
                        ? "unit"
                        : "units"}{" "}
                      sold
                    </strong>
                  </div>

                  <div
                    style={{
                      width: "100%",
                      height: "10px",
                      background: "#e5e7eb",
                      borderRadius: "999px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${
                          (product.unitsSold /
                            topSellingProducts[0]
                              .unitsSold) *
                          100
                        }%`,
                        height: "100%",
                        background: "#0f766e",
                        borderRadius: "999px",
                      }}
                    />
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </section>

      {/* Existing dashboard statistics */}
      <div className="admin-dashboard-grid">
        <Link
          to="/admin/orders"
          className="admin-dashboard-card"
        >
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </Link>

        <Link
          to="/admin/orders?status=pending"
          className="admin-dashboard-card"
        >
          <span>Pending Orders</span>
          <strong>{pendingOrders}</strong>
        </Link>

        <Link
          to="/admin/products"
          className="admin-dashboard-card"
        >
          <span>Total Products</span>
          <strong>{products.length}</strong>
        </Link>

        <Link
          to="/admin/products?filter=active"
          className="admin-dashboard-card"
        >
          <span>Active Products</span>
          <strong>{activeProducts}</strong>
        </Link>

        <Link
          to="/admin/products?filter=low-stock"
          className="admin-dashboard-card"
        >
          <span>Low Stock</span>
          <strong>{lowStockProducts.length}</strong>
        </Link>
      </div>

      {/* Recent Orders */}
      <section className="admin-recent-orders">
        <div className="admin-recent-orders-heading">
          <h2>Recent Orders</h2>

          <Link to="/admin/orders">
            View All Orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p>No orders yet.</p>
        ) : (
          <div className="admin-recent-orders-list">
            {recentOrders.map((order) => (
              <Link
                key={order._id}
                to={`/admin/orders/${order._id}`}
                className="admin-recent-order"
              >
                <div>
                  <strong>
                    {order.customer.fullName}
                  </strong>

                  <span>
                    {new Date(
                      order.createdAt
                    ).toLocaleDateString("en-GB")}
                  </span>
                </div>

                <div>
                  <strong>
                    {formatQAR(
                      getOrderAmount(order)
                    )}
                  </strong>

                  <span>{order.orderStatus}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Low-stock products */}
      <section className="admin-low-stock">
        <h2>Products Needing Restock</h2>

        {lowStockProducts.length === 0 ? (
          <p>
            All active products have sufficient stock.
          </p>
        ) : (
          <div className="admin-low-stock-list">
            {lowStockProducts.map((product) => (
              <Link
                key={product._id}
                to={`/admin/products/${product._id}/edit`}
                className="admin-low-stock-item"
              >
                <span>{product.name}</span>

                <strong>
                  {Number(product.stock) === 0
                    ? "Out of stock"
                    : `${product.stock} left`}
                </strong>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboardPage;
