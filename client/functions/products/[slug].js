// Cloudflare Pages Function:
// Adds product-specific metadata to the initial HTML.
// The existing React storefront continues to work normally.

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

export async function onRequestGet(context) {
  const { request, params, env } = context;

  const slug = params.slug;
  const apiBase = String(env.VITE_API_URL || "").replace(/\/+$/, "");

  // Preserve normal website behavior if configuration is missing.
  if (!slug || !apiBase) {
    return context.next();
  }

  try {
    // Retrieve the same public product used by the storefront.
    const productResponse = await fetch(
      `${apiBase}/api/products/slug/${encodeURIComponent(slug)}`,
      {
        headers: {
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!productResponse.ok) {
      return context.next();
    }

    const product = await productResponse.json();

    if (!product?.name) {
      return context.next();
    }

    // Load the original React application's HTML.
    const page = await env.ASSETS.fetch(
      new URL("/", request.url)
    );

    if (!page.ok) {
      return context.next();
    }

    const title = `${product.name} | MARSA SELECT`;

    const description = String(
      product.description ||
        `Shop ${product.name} online in Qatar at MARSA SELECT.`
    )
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);

    const productUrl = new URL(request.url);
    productUrl.search = "";
    productUrl.hash = "";

    const image = Array.isArray(product.images)
      ? product.images.find(
          (url) =>
            typeof url === "string" &&
            /^https:\/\//i.test(url)
        )
      : null;

    const tags = [
      `<meta name="description" content="${escapeHtml(description)}">`,
      `<meta property="og:type" content="product">`,
      `<meta property="og:site_name" content="MARSA SELECT">`,
      `<meta property="og:title" content="${escapeHtml(title)}">`,
      `<meta property="og:description" content="${escapeHtml(description)}">`,
      `<meta property="og:url" content="${escapeHtml(productUrl.href)}">`,
      `<meta name="twitter:card" content="${
        image ? "summary_large_image" : "summary"
      }">`,
      `<meta name="twitter:title" content="${escapeHtml(title)}">`,
      `<meta name="twitter:description" content="${escapeHtml(description)}">`,
      `<link rel="canonical" href="${escapeHtml(productUrl.href)}">`,
    ];

    if (image) {
      tags.push(
        `<meta property="og:image" content="${escapeHtml(image)}">`,
        `<meta property="og:image:alt" content="${escapeHtml(product.name)}">`,
        `<meta name="twitter:image" content="${escapeHtml(image)}">`
      );
    }

    // Replace homepage metadata with this product's metadata.
    return new HTMLRewriter()
      .on(
        'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]',
        {
          element(element) {
            element.remove();
          },
        }
      )
      .on("title", {
        element(element) {
          element.setInnerContent(title);
        },
      })
      .on("head", {
        element(element) {
          element.append(tags.join("\n"), {
            html: true,
          });
        },
      })
      .transform(page);
  } catch (error) {
    console.error("Product preview generation failed:", error.message);

    // A temporary API failure must not break the storefront.
    return context.next();
  }
}