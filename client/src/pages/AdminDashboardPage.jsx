
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./AdminOverview.css";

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

  const period = SALES_DATE_FILTERS.find(item => item.value === salesDateFilter)?.label;
  const orderRow = order => (
    <Link className="mo-row" key={order._id} to={`/admin/orders/${order._id}`}>
      <div>
        <strong>{order.customer?.fullName || "Customer"}</strong>
        <small>
          {order.orderNumber && `#${order.orderNumber} · `}
          {new Date(order.createdAt).toLocaleString("en-GB", {
            timeZone: "Asia/Qatar", dateStyle: "medium", timeStyle: "short"
          })}
        </small>
      </div>
      <span className="mo-badge" data-state={order.orderStatus}>
        {newArrivalIds.includes(String(order._id)) && order.orderStatus === "pending" && "New · "}
        {String(order.orderStatus || "Unknown").replace(/[-_]/g, " ")}
      </span>
      <strong>{formatQAR(getOrderAmount(order))}</strong>
    </Link>
  );

  return (
    <main className="marsa-overview">
      <div className="mo-head">
        <div>
          <span className="mo-label">MARSA SELECT / ADMIN</span>
          <h1>Store overview</h1>
          <small>Qatar time · Refreshes every 30 seconds</small>
        </div>
        <Link className="mo-action" to="/admin/products/new">+ Add product</Link>
      </div>
      {refreshError && <p role="alert">Refresh failed. {refreshError}</p>}
      {pendingOrders > 0 && (
        <section className="mo-box mo-attention">
          <div className="mo-head">
            <h2 role="status">{pendingOrders} awaiting confirmation{newPendingArrivals > 0 && ` · ${newPendingArrivals} new`}</h2>
            <Link to="/admin/orders?status=pending">View pending orders →</Link>
          </div>
          {pendingOrderList.slice(0, 3).map(orderRow)}
        </section>
      )}
      <section aria-label="Sales overview">
        <div className="mo-head">
          <h2>Sales overview</h2>
          <div className="mo-filters" role="group" aria-label="Sales period">
            {SALES_DATE_FILTERS.map(filter => (
              <button type="button" key={filter.value} aria-pressed={filter.value === salesDateFilter}
                onClick={() => setSalesDateFilter(filter.value)}>{filter.label}</button>
            ))}
          </div>
          <button type="button" className="mo-export" disabled={!salesFilteredOrders.length} onClick={handleExportSalesReport}>
            ↓ Export CSV
          </button>
        </div>
        <p>{salesFilteredOrders.length} {salesFilteredOrders.length === 1 ? "order" : "orders"} placed in this period across all statuses. Revenue includes delivery fees on paid orders.</p>
        <div className="mo-stats">
          {salesCards.map(card => (
            <div className="mo-box" key={card.label}>
              <span>{card.label}</span><strong>{card.value}</strong>
            </div>
          ))}
        </div>
        <div className="mo-grid">
          <section className="mo-box">
            <h2>Paid order value</h2>
            <small>{period} · By order date in Qatar</small>
            {!paidOrders.length ? <p>No paid orders in this period.</p> : (
              <div className="mo-bars" tabIndex={0} role="region" aria-label="Paid sales by date">
                {salesChartData.map(day => (
                  <div key={day.label}>
                    <div className="mo-head"><span>{day.label}</span><strong>{formatQAR(day.total)}</strong></div>
                    <div className="mo-track"><div style={{width: `${day.total / maximumDailySales * 100}%`}} /></div>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="mo-box">
            <h2>Best sellers</h2>
            <small>{period} · Ranked by units sold on paid orders</small>
            {!topSellingProducts.length && <p>No product sales in this period.</p>}
            {topSellingProducts.map((item, index) => (
              <div key={item.productId} className="mo-row">
                <span className="mo-rank">{index + 1}</span>
                <div><strong>{item.name}</strong><small>{formatQAR(item.revenue)}</small></div>
                <strong>{item.unitsSold} {item.unitsSold === 1 ? "unit" : "units"}</strong>
              </div>
            ))}
          </section>
        </div>
      </section>
      <span className="mo-label">Store activity · All dates</span>
      <div className="mo-grid">
        <section className="mo-box">
          <div className="mo-head"><h2>Recent orders</h2><Link to="/admin/orders">All orders ({orders.length}) →</Link></div>
          {!recentOrders.length && <p>No orders yet.</p>}
          {recentOrders.map(orderRow)}
        </section>
        <section className="mo-box">
          <div className="mo-head"><h2>Restock list</h2><Link to="/admin/products?filter=low-stock">Low stock ({lowStockProducts.length}) →</Link></div>
          <div className="mo-links">
            <Link to="/admin/products">{products.length} products</Link>
            <Link to="/admin/products?filter=active">{activeProducts} active</Link>
          </div>
          {!lowStockProducts.length && <p>No active products need restocking.</p>}
          {lowStockProducts.map(item => (
            <Link className="mo-row" key={item._id} to={`/admin/products/${item._id}/edit`}>
              <strong>{item.name}</strong>
              <span className="mo-badge" data-state={Number(item.stock) <= 0 ? "empty" : "pending"}>
                {Number(item.stock) <= 0 ? "Out of stock" : `${item.stock} left`}
              </span>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}

export default AdminDashboardPage;
