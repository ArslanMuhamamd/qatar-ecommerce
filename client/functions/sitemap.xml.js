// Dynamic sitemap for QatarStore.
// Automatically uses the website's current domain.

const PUBLIC_PAGES = [
  "/",
  "/products",
  "/delivery-policy",
  "/returns-refunds",
  "/privacy-policy",
  "/terms",
  "/contact",
];

function escapeXml(value) {
  return String(value).replace(/[<>&"']/g, (char) => {
    const entities = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      '"': "&quot;",
      "'": "&apos;",
    };

    return entities[char];
  });
}

export async function onRequestGet({ request, env }) {
  const apiBase = String(env.VITE_API_URL || "")
    .replace(/\/+$/, "");

  if (!apiBase) {
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  try {
    const response = await fetch(
      `${apiBase}/api/products`,
      {
        headers: {
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      throw new Error("Product API unavailable");
    }

    const products = await response.json();

    if (!Array.isArray(products)) {
      throw new Error("Invalid product API response");
    }

    const origin = new URL(request.url).origin;

    const productPages = products
      .filter(
        (product) =>
          product &&
          product.isActive === true &&
          typeof product.slug === "string" &&
          product.slug.trim()
      )
      .map((product) => ({
        path: `/products/${encodeURIComponent(product.slug)}`,
        updatedAt: product.updatedAt,
      }));

    const pages = [
      ...PUBLIC_PAGES.map((path) => ({ path })),
      ...productPages,
    ];

    const entries = pages.map(({ path, updatedAt }) => {
      const url = escapeXml(new URL(path, origin).href);

      const date = updatedAt
        ? new Date(updatedAt)
        : null;

      const lastmod =
        date && !Number.isNaN(date.getTime())
          ? `<lastmod>${date.toISOString().slice(0, 10)}</lastmod>`
          : "";

      return [
        "  <url>",
        `    <loc>${url}</loc>`,
        ...(lastmod ? [`    ${lastmod}`] : []),
        "  </url>",
      ].join("\n");
    });

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...entries,
      "</urlset>",
    ].join("\n");

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error) {
    console.error("Sitemap generation failed:", error.message);

    // Don't return an incomplete sitemap when the API fails.
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": "60",
      },
    });
  }
}