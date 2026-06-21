const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URLSearchParams } = require("url");

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const UPLOAD_DIR = path.join(PUBLIC_DIR, "uploads");
const POSTS_FILE = path.join(DATA_DIR, "posts.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const PORT = Number(process.env.PORT || 4173);
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, "");

const SITE = {
  name: "Suzi's World",
  tagline: "Jewelry, dresses, and home decor inspiration with a soft luxury mood.",
  adminEmail: "admin@lumiere.local",
  adminPassword: "ChangeMe!2026",
};

const categories = {
  jewelry: {
    label: "Jewelry Styling Ideas",
    short: "Jewelry",
    path: "/category/jewelry",
    description: "Layered pearls, delicate gold, blush stones, and pretty details for everyday styling.",
  },
  dresses: {
    label: "Dresses, Clothes, Combo",
    short: "Dresses",
    path: "/category/dresses",
    description: "Soft outfit pairings, brunch-ready dresses, cozy textures, and feminine wardrobe boards.",
  },
  decor: {
    label: "Aesthetic Home Decor Inspiration",
    short: "Home Decor",
    path: "/category/decor",
    description: "Creamy corners, lavender accents, romantic lighting, and home styling ideas.",
  },
};

const sessions = new Map();
const loginAttempts = new Map();

function ensureInitialData() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  if (!fs.existsSync(POSTS_FILE)) {
    writeJson(POSTS_FILE, seedPosts());
  }

  if (!fs.existsSync(USERS_FILE)) {
    const salt = crypto.randomBytes(16).toString("hex");
    writeJson(USERS_FILE, [
      {
        id: crypto.randomUUID(),
        email: SITE.adminEmail,
        password: hashPassword(SITE.adminPassword, salt),
        salt,
        role: "admin",
        createdAt: new Date().toISOString(),
      },
    ]);
  }
}

function seedPosts() {
  const now = new Date();
  const iso = now.toISOString().slice(0, 16);
  return [
    {
      id: crypto.randomUUID(),
      title: "Blush Pearl Layers for a Soft Morning Look",
      slug: "blush-pearl-layers-soft-morning-look",
      category: "jewelry",
      description: "A dreamy mix of pearl drops, dainty gold chains, and barely-there blush tones for an elegant everyday stack.",
      featuredImage: "/seed/jewelry-pearls.svg",
      featuredAlt: "Pearl and gold jewelry arranged on blush silk",
      gallery: ["/seed/jewelry-pearls.svg", "/seed/jewelry-gold.svg", "/seed/jewelry-lavender.svg"],
      status: "published",
      publishAt: iso,
      affiliateUrl: "",
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: "Lavender Satin Dress With Nude Accessories",
      slug: "lavender-satin-dress-nude-accessories",
      category: "dresses",
      description: "A graceful dress combination built around lavender satin, nude heels, a cream clutch, and soft gold accents.",
      featuredImage: "/seed/dress-lavender.svg",
      featuredAlt: "Lavender satin dress outfit combination",
      gallery: ["/seed/dress-lavender.svg", "/seed/dress-cream.svg", "/seed/dress-blush.svg"],
      status: "published",
      publishAt: iso,
      affiliateUrl: "",
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: "Cream Vanity Corner With Rose Glass Details",
      slug: "cream-vanity-corner-rose-glass-details",
      category: "decor",
      description: "A calm little home vignette with warm cream textures, rose glass, sculptural candles, and romantic storage trays.",
      featuredImage: "/seed/decor-vanity.svg",
      featuredAlt: "Cream vanity corner with rose glass decor",
      gallery: ["/seed/decor-vanity.svg", "/seed/decor-reading.svg", "/seed/decor-table.svg"],
      status: "published",
      publishAt: iso,
      affiliateUrl: "",
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: "Gold Hoops With a Balletcore Bow Moment",
      slug: "gold-hoops-balletcore-bow-moment",
      category: "jewelry",
      description: "Tiny hoops, ribbon textures, and a soft glow that works with knits, linen, and romantic dress silhouettes.",
      featuredImage: "/seed/jewelry-gold.svg",
      featuredAlt: "Gold hoops with balletcore ribbon styling",
      gallery: ["/seed/jewelry-gold.svg", "/seed/jewelry-pearls.svg"],
      status: "published",
      publishAt: iso,
      affiliateUrl: "",
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: "Cream Knit and Floral Midi Outfit Board",
      slug: "cream-knit-floral-midi-outfit-board",
      category: "dresses",
      description: "A cozy feminine outfit idea with a floral midi, soft knit cardigan, bow flats, and quiet luxury accessories.",
      featuredImage: "/seed/dress-cream.svg",
      featuredAlt: "Cream knit and floral midi dress outfit board",
      gallery: ["/seed/dress-cream.svg", "/seed/dress-blush.svg"],
      status: "published",
      publishAt: iso,
      affiliateUrl: "",
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: "Soft Reading Nook With Lavender Touches",
      slug: "soft-reading-nook-lavender-touches",
      category: "decor",
      description: "A gentle home corner idea with layered cushions, warm lamp light, creamy books, and a hint of lavender.",
      featuredImage: "/seed/decor-reading.svg",
      featuredAlt: "Soft reading nook with lavender decor touches",
      gallery: ["/seed/decor-reading.svg", "/seed/decor-table.svg"],
      status: "published",
      publishAt: iso,
      affiliateUrl: "",
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
  ];
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(password, user) {
  const actual = Buffer.from(hashPassword(password, user.salt), "hex");
  const expected = Buffer.from(user.password, "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90) || crypto.randomUUID();
}

function sanitizeText(value, max = 500) {
  return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

function sanitizeUrl(value) {
  const clean = sanitizeText(value, 500);
  if (!clean) return "";
  try {
    const url = new URL(clean);
    return ["https:", "http:"].includes(url.protocol) ? url.toString() : "";
  } catch {
    return "";
  }
}

function sanitizeAssetUrl(value) {
  const clean = sanitizeText(value, 500);
  if (!clean) return "";
  if (clean.startsWith("/")) return clean;
  return sanitizeUrl(clean);
}

function sanitizeContent(value, max = 5000) {
  return String(value || "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max);
}

function publicPosts() {
  const now = Date.now();
  return readJson(POSTS_FILE, [])
    .filter((post) => post.status === "published" && new Date(post.publishAt).getTime() <= now)
    .sort((a, b) => new Date(b.publishAt) - new Date(a.publishAt));
}

function allPosts() {
  return readJson(POSTS_FILE, []).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

function uniqueSlug(posts, base, id = "") {
  let slug = base;
  let count = 2;
  while (posts.some((post) => post.slug === slug && post.id !== id)) {
    slug = `${base}-${count}`;
    count += 1;
  }
  return slug;
}

function getCookie(req, name) {
  const header = req.headers.cookie || "";
  const cookies = Object.fromEntries(
    header.split(";").map((pair) => {
      const [key, ...rest] = pair.trim().split("=");
      return [key, decodeURIComponent(rest.join("=") || "")];
    }).filter(([key]) => key)
  );
  return cookies[name];
}

function getSession(req, res) {
  const sid = getCookie(req, "sid");
  if (sid && sessions.has(sid)) return sessions.get(sid);
  const id = crypto.randomBytes(32).toString("hex");
  const session = { id, csrf: crypto.randomBytes(24).toString("hex"), userId: "", createdAt: Date.now() };
  sessions.set(id, session);
  const secure = req.headers["x-forwarded-proto"] === "https" || req.socket.encrypted;
  const parts = [`sid=${encodeURIComponent(id)}`, "HttpOnly", "SameSite=Strict", "Path=/", "Max-Age=86400"];
  if (secure) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
  return session;
}

function currentUser(session) {
  if (!session.userId) return null;
  return readJson(USERS_FILE, []).find((user) => user.id === session.userId) || null;
}

function isAdmin(session) {
  const user = currentUser(session);
  return Boolean(user && user.role === "admin");
}

function securityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'"
  );
}

function send(res, status, html, contentType = "text/html; charset=utf-8") {
  res.writeHead(status, { "Content-Type": contentType });
  res.end(html);
}

function redirect(res, location) {
  res.writeHead(303, { Location: location });
  res.end();
}

function notFound(res) {
  send(res, 404, layout("Not Found", `<section class="page-band narrow"><h1>Page not found</h1><p>The inspiration board you opened is no longer here.</p><a class="button" href="/">Return home</a></section>`));
}

function absoluteUrl(value = "/") {
  if (!value) return `${BASE_URL}/`;
  if (/^https?:\/\//i.test(value)) return value;
  return `${BASE_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

function safeJsonLd(data) {
  return JSON.stringify(data).replaceAll("</", "<\\/");
}

function renderJsonLd(items = []) {
  return items.filter(Boolean).map((item) => `<script type="application/ld+json">${safeJsonLd(item)}</script>`).join("\n  ");
}

function layout(title, body, meta = {}) {
  const description = meta.description || SITE.tagline;
  const image = absoluteUrl(meta.image || meta.ogImage || "/seed/decor-table.svg");
  const canonical = absoluteUrl(meta.canonical || "/");
  const pageTitle = `${title} | ${SITE.name}`;
  const ogType = meta.type || "website";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="theme-color" content="#f7dce7">
  <meta property="og:site_name" content="${escapeHtml(SITE.name)}">
  <meta property="og:title" content="${escapeHtml(pageTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:width" content="1000">
  <meta property="og:image:height" content="1500">
  <meta property="og:image:alt" content="${escapeHtml(meta.imageAlt || title)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:type" content="${escapeHtml(ogType)}">
  ${meta.publishedAt ? `<meta property="article:published_time" content="${escapeHtml(meta.publishedAt)}">` : ""}
  ${meta.updatedAt ? `<meta property="article:modified_time" content="${escapeHtml(meta.updatedAt)}">` : ""}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">
  <meta name="twitter:image:alt" content="${escapeHtml(meta.imageAlt || title)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="stylesheet" href="/styles.css">
  <script src="/app.js" defer></script>
  ${renderJsonLd(meta.jsonLd)}
</head>
<body>
  <header class="site-header">
    <a class="brand" href="/" aria-label="${escapeHtml(SITE.name)} home">
      <span class="brand-mark">SW</span>
      <span><strong>${escapeHtml(SITE.name)}</strong><small>soft luxury inspiration</small></span>
    </a>
    <button class="nav-toggle" type="button" aria-label="Open navigation" aria-expanded="false">Menu</button>
    <nav class="site-nav" aria-label="Primary navigation">
      <a href="${categories.jewelry.path}">Jewelry</a>
      <a href="${categories.dresses.path}">Dresses</a>
      <a href="${categories.decor.path}">Home Decor</a>
      <a href="/about">About</a>
      <a href="/contact">Contact</a>
    </nav>
  </header>
  <main>${body}</main>
  <footer class="footer">
    <div>
      <strong>${escapeHtml(SITE.name)}</strong>
      <p>${escapeHtml(SITE.tagline)}</p>
    </div>
    <div class="footer-links">
      <a href="https://www.instagram.com/" rel="noopener noreferrer">Instagram</a>
      <a href="https://www.pinterest.com/" rel="noopener noreferrer">Pinterest</a>
      <a href="/contact">Collaborate</a>
    </div>
  </footer>
</body>
</html>`;
}

function postCard(post) {
  const cat = categories[post.category] || categories.jewelry;
  return `<article class="pin-card reveal">
    <a class="pin-image" href="/post/${escapeHtml(post.slug)}" aria-label="${escapeHtml(post.title)}">
      <img src="${escapeHtml(post.featuredImage)}" alt="${escapeHtml(post.featuredAlt || post.title)}" loading="lazy" width="800" height="1200">
    </a>
    ${photoLink(post)}
    <div class="pin-card-body">
      <a class="eyebrow" href="${cat.path}">${escapeHtml(cat.short)}</a>
      <h3><a href="/post/${escapeHtml(post.slug)}">${escapeHtml(post.title)}</a></h3>
      <p>${escapeHtml(post.description)}</p>
      <div class="card-actions">
        <button class="ghost-button save-button" type="button" data-save-id="${escapeHtml(post.id)}">Save for Later</button>
        <a class="ghost-button" href="${pinterestUrl(post)}" target="_blank" rel="noopener noreferrer">Pin</a>
      </div>
    </div>
  </article>`;
}

function photoLink(post) {
  if (post.affiliateUrl) {
    return `<a class="photo-link" href="${escapeHtml(post.affiliateUrl)}" target="_blank" rel="nofollow sponsored noopener">Open attached link</a>`;
  }
  return `<span class="photo-link photo-link-empty">Link will be added soon</span>`;
}

function pinterestUrl(post) {
  const url = encodeURIComponent(absoluteUrl(`/post/${post.slug}`));
  const media = encodeURIComponent(absoluteUrl(post.ogImage || post.featuredImage));
  const description = encodeURIComponent(post.title);
  return `https://www.pinterest.com/pin/create/button/?url=${url}&media=${media}&description=${description}`;
}

function homePage() {
  const posts = publicPosts();
  const featured = posts.slice(0, 9);
  const body = `<section class="hero">
    <div class="hero-copy reveal">
      <p class="eyebrow">Pinterest board turned premium blog</p>
      <h1>${escapeHtml(SITE.name)}</h1>
      <p>${escapeHtml(SITE.tagline)} Curated for creators who love blush details, creamy textures, quiet glamour, and scroll-worthy boards.</p>
      <div class="hero-actions">
        <a class="button" href="#collections">Explore Collections</a>
      </div>
    </div>
    <div class="hero-board" aria-label="Featured visual board">
      ${featured.slice(0, 5).map((post, index) => `<img class="hero-pin hero-pin-${index + 1}" src="${escapeHtml(post.featuredImage)}" alt="${escapeHtml(post.featuredAlt || post.title)}" loading="${index === 0 ? "eager" : "lazy"}">`).join("")}
    </div>
  </section>

  <section class="page-band" id="collections">
    <div class="section-heading">
      <p class="eyebrow">Featured collections</p>
      <h2>Soft boards for everyday beauty</h2>
    </div>
    <div class="collection-grid">
      ${Object.entries(categories).map(([key, cat]) => {
        const image = posts.find((post) => post.category === key)?.featuredImage || "/seed/decor-table.svg";
        return `<a class="collection-card reveal" href="${cat.path}">
          <img src="${escapeHtml(image)}" alt="${escapeHtml(cat.label)}" loading="lazy">
          <span>${escapeHtml(cat.short)}</span>
          <strong>${escapeHtml(cat.label)}</strong>
          <p>${escapeHtml(cat.description)}</p>
        </a>`;
      }).join("")}
    </div>
  </section>

  <section class="page-band soft">
    <div class="section-heading">
      <p class="eyebrow">Latest inspiration</p>
      <h2>Freshly pinned moods</h2>
    </div>
    <div class="masonry">${featured.map(postCard).join("")}</div>
  </section>`;
  return layout("Home", body, { canonical: "/" });
}

function categoryPage(key) {
  const cat = categories[key];
  if (!cat) return null;
  const posts = publicPosts().filter((post) => post.category === key);
  const body = `<section class="page-hero">
    <p class="eyebrow">${escapeHtml(cat.short)}</p>
    <h1>${escapeHtml(cat.label)}</h1>
    <p>${escapeHtml(cat.description)}</p>
  </section>
  <section class="page-band">
    <div class="masonry">${posts.map(postCard).join("") || `<p class="empty">No posts are published here yet.</p>`}</div>
  </section>`;
  return layout(cat.label, body, { description: cat.description, canonical: cat.path });
}

function normalizeAffiliateProducts(post) {
  if (Array.isArray(post.affiliateProducts) && post.affiliateProducts.length) {
    return post.affiliateProducts
      .map((product) => ({
        title: sanitizeText(product.title || product.name || "Recommended product", 120),
        description: sanitizeText(product.description || post.description, 240),
        image: product.image || post.featuredImage,
        url: sanitizeUrl(product.url || product.affiliateUrl || ""),
        price: sanitizeText(product.price || "", 40),
        brand: sanitizeText(product.brand || SITE.name, 80),
      }))
      .filter((product) => product.url);
  }
  if (!post.affiliateUrl) return [];
  return [{
    title: post.affiliateTitle || "Shop this inspiration",
    description: post.description,
    image: post.featuredImage,
    url: post.affiliateUrl,
    price: post.affiliatePrice || "",
    brand: SITE.name,
  }];
}

function affiliateProductCard(product) {
  return `<article class="affiliate-card">
    <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy" width="400" height="600">
    <div>
      <h3>${escapeHtml(product.title)}</h3>
      <p>${escapeHtml(product.description)}</p>
      ${product.price ? `<span class="product-price">${escapeHtml(product.price)}</span>` : ""}
      <a class="button secondary" href="${escapeHtml(product.url)}" target="_blank" rel="nofollow sponsored noopener">View product</a>
    </div>
  </article>`;
}

function affiliateDisclaimer(products) {
  if (!products.length) return "";
  return `<aside class="affiliate-disclaimer">
    <strong>Affiliate disclosure</strong>
    <p>As an Amazon Associate and affiliate partner, this site may earn from qualifying purchases. This does not change the price you pay.</p>
  </aside>`;
}

function productJsonLd(product) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: absoluteUrl(product.image),
    brand: { "@type": "Brand", name: product.brand || SITE.name },
    offers: {
      "@type": "Offer",
      url: product.url,
      availability: "https://schema.org/InStock",
      priceCurrency: "USD",
      price: product.price ? product.price.replace(/[^0-9.]/g, "") || undefined : undefined,
    },
  };
}

function blogPostJsonLd(post, cat) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    image: absoluteUrl(post.ogImage || post.featuredImage),
    datePublished: post.createdAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: absoluteUrl(`/post/${post.slug}`),
    articleSection: cat.label,
    author: {
      "@type": "Organization",
      name: SITE.name,
    },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
    },
  };
}

function renderPostContent(post) {
  const content = sanitizeContent(post.content || post.description, 5000);
  const lines = content.split(/\r?\n/);
  let html = "";
  let inList = false;
  for (const line of lines) {
    const clean = line.trim();
    if (!clean) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      continue;
    }
    if (clean.startsWith("## ")) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += `<h2>${escapeHtml(clean.slice(3))}</h2>`;
    } else if (clean.startsWith("- ")) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${escapeHtml(clean.slice(2))}</li>`;
    } else {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += `<p>${escapeHtml(clean)}</p>`;
    }
  }
  if (inList) html += "</ul>";
  return `<section class="post-content">${html}</section>`;
}

function postPage(slug) {
  const post = publicPosts().find((item) => item.slug === slug);
  if (!post) return null;
  const cat = categories[post.category] || categories.jewelry;
  const gallery = [...new Set([post.featuredImage, ...(post.gallery || [])])];
  const affiliateProducts = normalizeAffiliateProducts(post);
  const productSchema = affiliateProducts.map(productJsonLd);
  const body = `<article class="post-page">
    <header class="post-header">
      <a class="eyebrow" href="${cat.path}">${escapeHtml(cat.label)}</a>
      <h1>${escapeHtml(post.title)}</h1>
      <p>${escapeHtml(post.description)}</p>
      <div class="post-actions">
        <button class="button save-button" type="button" data-save-id="${escapeHtml(post.id)}">Save for Later</button>
        <a class="button secondary" href="${pinterestUrl(post)}" target="_blank" rel="noopener noreferrer">Pinterest Share</a>
        ${post.affiliateUrl ? `<a class="text-link" href="${escapeHtml(post.affiliateUrl)}" target="_blank" rel="nofollow sponsored noopener">Shop the mood</a>` : ""}
      </div>
    </header>
    <img class="featured-image" src="${escapeHtml(post.featuredImage)}" alt="${escapeHtml(post.featuredAlt || post.title)}" width="1200" height="1800">
    <div class="featured-link-row">${photoLink(post)}</div>
    ${renderPostContent(post)}
    ${affiliateDisclaimer(affiliateProducts)}
    ${affiliateProducts.length ? `<section class="affiliate-products" aria-label="Affiliate products">${affiliateProducts.map(affiliateProductCard).join("")}</section>` : ""}
    <section class="gallery" aria-label="Image and video gallery">
      ${gallery.map((item, index) => renderMedia(item, `${post.title} gallery item ${index + 1}`)).join("")}
    </section>
  </article>`;
  return layout(post.title, body, {
    description: post.description,
    image: post.ogImage || post.featuredImage,
    imageAlt: post.featuredAlt || post.title,
    canonical: `/post/${post.slug}`,
    type: "article",
    publishedAt: post.createdAt,
    updatedAt: post.updatedAt,
    jsonLd: [blogPostJsonLd(post, cat), ...productSchema],
  });
}

function isVideoPath(value = "") {
  return /\.(mp4|webm|mov|m4v)$/i.test(value);
}

function renderMedia(src, alt) {
  if (isVideoPath(src)) {
    return `<video src="${escapeHtml(src)}" controls preload="metadata" playsinline aria-label="${escapeHtml(alt)}"></video>`;
  }
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" width="800" height="1200">`;
}

function aboutPage() {
  const body = `<section class="about-layout">
    <div class="about-copy reveal">
      <p class="eyebrow">Creator note</p>
      <h1>A soft place for beautiful little decisions</h1>
      <p>${escapeHtml(SITE.name)} is designed for the creator who notices the glow of a pearl earring, the balance of a dress and cardigan, and the comfort of a candlelit corner.</p>
      <p>This space keeps inspiration calm, visual, and personal: part styling diary, part mood board, part gentle guide for making everyday life feel more intentional.</p>
      <a class="button" href="/contact">Work together</a>
    </div>
    <div class="about-stack">
      <img src="/seed/jewelry-lavender.svg" alt="Lavender jewelry mood" loading="lazy">
      <img src="/seed/decor-table.svg" alt="Pastel home decor mood" loading="lazy">
    </div>
  </section>`;
  return layout("About", body, { canonical: "/about" });
}

function contactPage(message = "") {
  const body = `<section class="page-hero narrow">
    <p class="eyebrow">Contact</p>
    <h1>Send a soft hello</h1>
    <p>For collaborations, affiliate ideas, styling requests, or creator partnerships, use the form below.</p>
  </section>
  <section class="form-shell">
    ${message ? `<p class="notice">${escapeHtml(message)}</p>` : ""}
    <form class="pretty-form" method="post" action="/contact">
      <label>Name<input required name="name" maxlength="80" autocomplete="name"></label>
      <label>Email<input required type="email" name="email" maxlength="120" autocomplete="email"></label>
      <label>Message<textarea required name="message" maxlength="1200" rows="6"></textarea></label>
      <button class="button" type="submit">Send message</button>
    </form>
  </section>`;
  return layout("Contact", body, { canonical: "/contact" });
}

function adminLayout(title, body, session) {
  return layout(title, `<section class="admin-shell">
    <aside class="admin-side">
      <a class="brand admin-brand" href="/admin"><span class="brand-mark">SW</span><span><strong>Creator Studio</strong><small>${escapeHtml(SITE.name)}</small></span></a>
      <nav>
        <a href="/admin">My Blogs</a>
        <a href="/admin/posts/new">New Post</a>
        <a href="/">View Site</a>
        ${isAdmin(session) ? `<form method="post" action="/admin/logout"><input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}"><button type="submit">Log out</button></form>` : ""}
      </nav>
    </aside>
    <div class="admin-main">${body}</div>
  </section>`);
}

function loginPage(session, error = "") {
  const body = `<section class="login-page">
    <form class="login-card pretty-form" method="post" action="/admin/login">
      <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
      <p class="eyebrow">Creator Studio</p>
      <h1>Add your blogs</h1>
      ${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
      <label>Email<input required type="email" name="email" autocomplete="username" value="${escapeHtml(SITE.adminEmail)}"></label>
      <label>Password<input required type="password" name="password" autocomplete="current-password"></label>
      <button class="button" type="submit">Log in</button>
      <p class="hint">Default local login: ${escapeHtml(SITE.adminEmail)} / ${escapeHtml(SITE.adminPassword)}</p>
    </form>
  </section>`;
  return layout("Creator Studio Login", body, { canonical: "/admin/login" });
}

function dashboardPage(session) {
  const posts = allPosts();
  const published = posts.filter((post) => post.status === "published").length;
  const scheduled = posts.filter((post) => post.status === "published" && new Date(post.publishAt).getTime() > Date.now()).length;
  const body = `<header class="admin-header">
    <div>
      <p class="eyebrow">Content studio</p>
      <h1>My Blogs</h1>
    </div>
    <a class="button" href="/admin/posts/new">Add inspiration post</a>
  </header>
  <div class="stat-grid">
    <div><strong>${posts.length}</strong><span>Total posts</span></div>
    <div><strong>${published}</strong><span>Published</span></div>
    <div><strong>${scheduled}</strong><span>Scheduled</span></div>
  </div>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead><tr><th>Post</th><th>Category</th><th>Status</th><th>Publish date</th><th></th></tr></thead>
      <tbody>
        ${posts.map((post) => `<tr>
          <td><strong>${escapeHtml(post.title)}</strong><span>${escapeHtml(post.slug)}</span></td>
          <td>${escapeHtml((categories[post.category] || {}).short || post.category)}</td>
          <td><span class="status">${escapeHtml(post.status)}${new Date(post.publishAt).getTime() > Date.now() ? " / scheduled" : ""}</span></td>
          <td>${escapeHtml(post.publishAt.replace("T", " "))}</td>
          <td class="row-actions">
            <a href="/admin/posts/${escapeHtml(post.id)}/edit">Edit</a>
            <form method="post" action="/admin/posts/${escapeHtml(post.id)}/delete">
              <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
              <button type="submit">Delete</button>
            </form>
          </td>
        </tr>`).join("")}
      </tbody>
    </table>
  </div>`;
  return adminLayout("Creator Studio", body, session);
}

function postFormPage(session, post = null, error = "") {
  const isEdit = Boolean(post);
  const current = post || {
    title: "",
    category: "jewelry",
    description: "",
    featuredImage: "",
    featuredAlt: "",
    gallery: [],
    status: "published",
    publishAt: new Date().toISOString().slice(0, 16),
    affiliateUrl: "",
    affiliateTitle: "",
    affiliatePrice: "",
    content: "",
    ogImage: "",
  };
  const body = `<header class="admin-header">
    <div>
      <p class="eyebrow">${isEdit ? "Edit post" : "New post"}</p>
      <h1>${isEdit ? escapeHtml(current.title) : "Create inspiration post"}</h1>
    </div>
  </header>
  ${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
  <form class="pretty-form editor-form" method="post" enctype="multipart/form-data" action="${isEdit ? `/admin/posts/${escapeHtml(current.id)}/edit` : "/admin/posts/new"}">
    <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
    <input type="hidden" name="existingFeatured" value="${escapeHtml(current.featuredImage)}">
    <input type="hidden" name="existingGallery" value="${escapeHtml((current.gallery || []).join(","))}">
    <div class="form-grid">
      <label>Title<input required name="title" maxlength="120" value="${escapeHtml(current.title)}"></label>
      <label>Category<select name="category">${Object.entries(categories).map(([key, cat]) => `<option value="${key}" ${current.category === key ? "selected" : ""}>${escapeHtml(cat.label)}</option>`).join("")}</select></label>
      <label>Status<select name="status"><option value="published" ${current.status === "published" ? "selected" : ""}>Published / Scheduled</option><option value="draft" ${current.status === "draft" ? "selected" : ""}>Draft</option></select></label>
      <label>Publish date<input type="datetime-local" name="publishAt" value="${escapeHtml(current.publishAt || "")}"></label>
    </div>
    <label>Description<textarea required name="description" maxlength="600" rows="4">${escapeHtml(current.description)}</textarea></label>
    <label>Post content<textarea name="content" maxlength="5000" rows="8" placeholder="Use ## for headings and - for list items">${escapeHtml(current.content || "")}</textarea></label>
    <div class="form-grid">
      <label>Featured image<input ${isEdit ? "" : "required"} type="file" name="featured" accept="image/png,image/jpeg,image/webp,image/gif"></label>
      <label>Gallery photos/videos<input type="file" name="gallery" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple></label>
    </div>
    <div class="form-grid">
      <label>Image alt text<input name="featuredAlt" maxlength="160" value="${escapeHtml(current.featuredAlt)}"></label>
      <label>Pinterest / OG image URL<input name="ogImage" inputmode="url" value="${escapeHtml(current.ogImage || "")}" placeholder="https:// or /uploads/image.jpg"></label>
      <label>Affiliate product title<input name="affiliateTitle" maxlength="120" value="${escapeHtml(current.affiliateTitle || "")}"></label>
      <label>Affiliate price<input name="affiliatePrice" maxlength="40" value="${escapeHtml(current.affiliatePrice || "")}" placeholder="$49.99"></label>
      <label>Link below photo<input name="affiliateUrl" inputmode="url" value="${escapeHtml(current.affiliateUrl)}" placeholder="https://"></label>
    </div>
    ${current.featuredImage ? `<div class="editor-preview"><img src="${escapeHtml(current.featuredImage)}" alt="${escapeHtml(current.featuredAlt || current.title)}"></div>` : ""}
    <button class="button" type="submit">${isEdit ? "Save changes" : "Publish post"}</button>
  </form>`;
  return adminLayout(isEdit ? "Edit Post" : "New Post", body, session);
}

async function readBody(req, max = 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > max) throw new Error("Request body is too large.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function parseUrlEncoded(req) {
  const body = await readBody(req);
  return Object.fromEntries(new URLSearchParams(body.toString("utf8")));
}

async function parseMultipart(req) {
  const type = req.headers["content-type"] || "";
  const boundary = type.match(/boundary=(?:"([^"]+)"|([^;]+))/i)?.[1] || type.match(/boundary=(?:"([^"]+)"|([^;]+))/i)?.[2];
  if (!boundary) throw new Error("Missing multipart boundary.");
  const body = await readBody(req, 30 * 1024 * 1024);
  const fields = {};
  const files = {};
  const parts = body.toString("binary").split(`--${boundary}`);

  for (const raw of parts) {
    if (!raw || raw === "--\r\n" || raw === "--") continue;
    const clean = raw.replace(/^\r\n/, "").replace(/\r\n--$/, "").replace(/\r\n$/, "");
    const splitAt = clean.indexOf("\r\n\r\n");
    if (splitAt === -1) continue;
    const headerText = clean.slice(0, splitAt);
    const content = clean.slice(splitAt + 4);
    const name = headerText.match(/name="([^"]+)"/)?.[1];
    const filename = headerText.match(/filename="([^"]*)"/)?.[1];
    if (!name) continue;
    if (filename) {
      const buffer = Buffer.from(content, "binary");
      if (!files[name]) files[name] = [];
      if (buffer.length > 0) files[name].push({ filename, buffer });
    } else {
      fields[name] = Buffer.from(content, "binary").toString("utf8");
    }
  }
  return { fields, files };
}

function detectImage(buffer) {
  if (buffer.length < 12) return null;
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: ".png", mime: "image/png" };
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { ext: ".jpg", mime: "image/jpeg" };
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return { ext: ".webp", mime: "image/webp" };
  if (buffer.subarray(0, 6).toString("ascii") === "GIF87a" || buffer.subarray(0, 6).toString("ascii") === "GIF89a") return { ext: ".gif", mime: "image/gif" };
  return null;
}

function detectVideo(buffer) {
  if (buffer.length < 12) return null;
  const box = buffer.subarray(4, 8).toString("ascii");
  const brand = buffer.subarray(8, 12).toString("ascii");
  if (box === "ftyp") return { ext: brand === "qt  " ? ".mov" : ".mp4", mime: "video/mp4" };
  if (buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return { ext: ".webm", mime: "video/webm" };
  return null;
}

function saveImages(files = []) {
  return files.map((file) => {
    if (file.buffer.length > 5 * 1024 * 1024) throw new Error("Each image must be smaller than 5MB.");
    const image = detectImage(file.buffer);
    if (!image) throw new Error("Only PNG, JPG, WebP, and GIF image uploads are allowed.");
    const name = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${image.ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer, { mode: 0o600 });
    return `/uploads/${name}`;
  });
}

function saveGalleryMedia(files = []) {
  return files.map((file) => {
    const image = detectImage(file.buffer);
    const video = image ? null : detectVideo(file.buffer);
    if (image && file.buffer.length > 5 * 1024 * 1024) throw new Error("Each image must be smaller than 5MB.");
    if (video && file.buffer.length > 40 * 1024 * 1024) throw new Error("Each video must be smaller than 40MB.");
    const media = image || video;
    if (!media) throw new Error("Only PNG, JPG, WebP, GIF, MP4, MOV, and WebM uploads are allowed.");
    const name = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${media.ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer, { mode: 0o600 });
    return `/uploads/${name}`;
  });
}

function validateCsrf(session, fields) {
  const submitted = String(fields.csrf || "");
  if (!submitted || submitted.length !== session.csrf.length) return false;
  return crypto.timingSafeEqual(Buffer.from(submitted), Buffer.from(session.csrf));
}

function attemptKey(req, email) {
  return `${req.socket.remoteAddress || "local"}:${email.toLowerCase()}`;
}

function tooManyLoginAttempts(req, email) {
  const key = attemptKey(req, email);
  const current = loginAttempts.get(key) || { count: 0, first: Date.now() };
  if (Date.now() - current.first > 15 * 60 * 1000) {
    loginAttempts.delete(key);
    return false;
  }
  return current.count >= 5;
}

function recordLoginAttempt(req, email, success) {
  const key = attemptKey(req, email);
  if (success) {
    loginAttempts.delete(key);
    return;
  }
  const current = loginAttempts.get(key) || { count: 0, first: Date.now() };
  current.count += 1;
  loginAttempts.set(key, current);
}

function postFromFields(fields, files, existing = null) {
  const posts = readJson(POSTS_FILE, []);
  const uploadedFeatured = saveImages(files.featured || [])[0];
  const uploadedGallery = saveGalleryMedia(files.gallery || []);
  const title = sanitizeText(fields.title, 120);
  if (!title) throw new Error("Title is required.");
  const category = categories[fields.category] ? fields.category : "jewelry";
  const baseSlug = slugify(title);
  const existingGallery = sanitizeText(fields.existingGallery || "", 3000).split(",").filter(Boolean);
  const publishAt = fields.publishAt ? new Date(fields.publishAt).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16);
  const featuredImage = uploadedFeatured || sanitizeText(fields.existingFeatured || "", 300) || "/seed/jewelry-pearls.svg";
  const description = sanitizeText(fields.description, 600);
  const affiliateUrl = sanitizeUrl(fields.affiliateUrl);
  const affiliateTitle = sanitizeText(fields.affiliateTitle || "", 120);
  const affiliatePrice = sanitizeText(fields.affiliatePrice || "", 40);
  const ogImage = sanitizeAssetUrl(fields.ogImage) || existing?.ogImage || featuredImage;
  const affiliateProducts = affiliateUrl ? [{
    title: affiliateTitle || title,
    description,
    image: ogImage || featuredImage,
    url: affiliateUrl,
    price: affiliatePrice,
    brand: SITE.name,
  }] : [];
  return {
    id: existing?.id || crypto.randomUUID(),
    title,
    slug: uniqueSlug(posts, baseSlug, existing?.id),
    category,
    description,
    content: sanitizeContent(fields.content, 5000),
    featuredImage,
    featuredAlt: sanitizeText(fields.featuredAlt || title, 160),
    ogImage,
    gallery: [...new Set([featuredImage, ...existingGallery, ...uploadedGallery])],
    status: fields.status === "draft" ? "draft" : "published",
    publishAt,
    affiliateUrl,
    affiliateTitle,
    affiliatePrice,
    affiliateProducts,
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function serveStatic(req, res, pathname) {
  const safePath = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const file = path.join(PUBLIC_DIR, safePath);
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return false;
  const ext = path.extname(file).toLowerCase();
  const types = {
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".svg": "image/svg+xml; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".mp4": "video/mp4",
    ".m4v": "video/mp4",
    ".mov": "video/quicktime",
    ".webm": "video/webm",
  };
  res.writeHead(200, {
    "Content-Type": types[ext] || "application/octet-stream",
    "Cache-Control": pathname.startsWith("/uploads/") ? "public, max-age=31536000, immutable" : "public, max-age=3600",
  });
  fs.createReadStream(file).pipe(res);
  return true;
}

async function handleRequest(req, res) {
  securityHeaders(res);
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;
  const session = getSession(req, res);

  if (req.method === "GET" && serveStatic(req, res, pathname)) return;

  try {
    if (req.method === "GET" && pathname === "/") return send(res, 200, homePage());
    if (req.method === "GET" && pathname.startsWith("/category/")) {
      const html = categoryPage(pathname.split("/").pop());
      return html ? send(res, 200, html) : notFound(res);
    }
    if (req.method === "GET" && pathname.startsWith("/post/")) {
      const html = postPage(pathname.split("/").pop());
      return html ? send(res, 200, html) : notFound(res);
    }
    if (req.method === "GET" && pathname === "/about") return send(res, 200, aboutPage());
    if (req.method === "GET" && pathname === "/contact") return send(res, 200, contactPage());
    if (req.method === "POST" && pathname === "/contact") {
      const fields = await parseUrlEncoded(req);
      const message = sanitizeText(fields.name, 80) && sanitizeText(fields.email, 120) && sanitizeText(fields.message, 1200)
        ? "Thank you. Your note was received in this local demo."
        : "Please complete every field.";
      return send(res, 200, contactPage(message));
    }

    if (req.method === "GET" && pathname === "/admin/login") return send(res, 200, loginPage(session));
    if (req.method === "POST" && pathname === "/admin/login") {
      const fields = await parseUrlEncoded(req);
      const email = sanitizeText(fields.email, 120).toLowerCase();
      if (!validateCsrf(session, fields)) return send(res, 403, loginPage(session, "Your session expired. Please try again."));
      if (tooManyLoginAttempts(req, email)) return send(res, 429, loginPage(session, "Too many login attempts. Try again in a few minutes."));
      const user = readJson(USERS_FILE, []).find((item) => item.email.toLowerCase() === email);
      const ok = user && verifyPassword(fields.password || "", user);
      recordLoginAttempt(req, email, ok);
      if (!ok) return send(res, 401, loginPage(session, "Incorrect email or password."));
      session.userId = user.id;
      session.csrf = crypto.randomBytes(24).toString("hex");
      return redirect(res, "/admin");
    }
    if (pathname.startsWith("/admin") && !isAdmin(session)) return redirect(res, "/admin/login");
    if (req.method === "POST" && pathname === "/admin/logout") {
      const fields = await parseUrlEncoded(req);
      if (!validateCsrf(session, fields)) return send(res, 403, "Invalid CSRF token.");
      session.userId = "";
      return redirect(res, "/");
    }
    if (req.method === "GET" && pathname === "/admin") return send(res, 200, dashboardPage(session));
    if (req.method === "GET" && pathname === "/admin/posts/new") return send(res, 200, postFormPage(session));
    if (req.method === "POST" && pathname === "/admin/posts/new") {
      const { fields, files } = await parseMultipart(req);
      if (!validateCsrf(session, fields)) return send(res, 403, "Invalid CSRF token.");
      const posts = readJson(POSTS_FILE, []);
      posts.push(postFromFields(fields, files));
      writeJson(POSTS_FILE, posts);
      return redirect(res, "/admin");
    }
    const editMatch = pathname.match(/^\/admin\/posts\/([^/]+)\/edit$/);
    if (editMatch && req.method === "GET") {
      const post = readJson(POSTS_FILE, []).find((item) => item.id === editMatch[1]);
      return post ? send(res, 200, postFormPage(session, post)) : notFound(res);
    }
    if (editMatch && req.method === "POST") {
      const { fields, files } = await parseMultipart(req);
      if (!validateCsrf(session, fields)) return send(res, 403, "Invalid CSRF token.");
      const posts = readJson(POSTS_FILE, []);
      const index = posts.findIndex((item) => item.id === editMatch[1]);
      if (index === -1) return notFound(res);
      posts[index] = postFromFields(fields, files, posts[index]);
      writeJson(POSTS_FILE, posts);
      return redirect(res, "/admin");
    }
    const deleteMatch = pathname.match(/^\/admin\/posts\/([^/]+)\/delete$/);
    if (deleteMatch && req.method === "POST") {
      const fields = await parseUrlEncoded(req);
      if (!validateCsrf(session, fields)) return send(res, 403, "Invalid CSRF token.");
      writeJson(POSTS_FILE, readJson(POSTS_FILE, []).filter((post) => post.id !== deleteMatch[1]));
      return redirect(res, "/admin");
    }

    return notFound(res);
  } catch (error) {
    console.error(error);
    return send(res, 500, layout("Server Error", `<section class="page-band narrow"><h1>Something needs attention</h1><p>${escapeHtml(error.message)}</p><a class="button" href="/">Return home</a></section>`));
  }
}

ensureInitialData();

http.createServer(handleRequest).listen(PORT, () => {
  console.log(`${SITE.name} running at http://localhost:${PORT}`);
  console.log(`Admin login: ${SITE.adminEmail} / ${SITE.adminPassword}`);
});
