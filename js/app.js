import { PRODUCTS, SIGNS, MINERALS, JOURNAL } from "./data.js?v=3";
import { readChart } from "./chart.js?v=3";
import { mountHero, mountChart, mountProduct, disposeScene } from "./scene.js?v=3";

const CART_KEY = "mital-cart";
const state = {
  cart: loadCart(),
  query: "",
  heroCleanup: null,
  productCleanup: null
};

const els = {
  loader: document.getElementById("loader"),
  views: [...document.querySelectorAll(".view")],
  featured: document.getElementById("featured-grid"),
  shop: document.getElementById("shop-grid"),
  signGrid: document.getElementById("sign-grid"),
  resultCount: document.getElementById("result-count"),
  productPage: document.getElementById("product-page"),
  matchForm: document.getElementById("match-form"),
  matchResult: document.getElementById("match-result"),
  mineralTable: document.getElementById("mineral-table"),
  journalGrid: document.getElementById("journal-grid"),
  cartCount: document.getElementById("cart-count"),
  cartItems: document.getElementById("cart-items"),
  cartSubtotal: document.getElementById("cart-subtotal"),
  cartDrawer: document.getElementById("cart-drawer"),
  overlay: document.getElementById("overlay"),
  toast: document.getElementById("toast"),
  searchBar: document.getElementById("search-bar"),
  searchInput: document.getElementById("search-input"),
  mobileNav: document.getElementById("mobile-nav"),
  checkoutSummary: document.getElementById("checkout-summary"),
  filterSign: document.getElementById("filter-sign"),
  filterSort: document.getElementById("filter-sort")
};

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  renderCart();
}

function money(value) {
  return `$${value.toFixed(0)}`;
}

function productById(id) {
  return PRODUCTS.find((product) => product.id === id);
}

function thumb(product) {
  if (product.form === "bracelet") {
    return `<div class="crystal-thumb"><div class="bracelet-shape" style="color:${product.color}"></div></div>`;
  }
  return `<div class="crystal-thumb"><div class="crystal-shape" style="background:linear-gradient(160deg,#fff8, ${product.color}, ${product.accent})"></div></div>`;
}

function card(product) {
  return `
    <article class="product-card">
      <a href="#/product/${product.id}">${thumb(product)}</a>
      <div class="body">
        <p class="eyebrow">${product.form}</p>
        <h3><a href="#/product/${product.id}">${product.name}</a></h3>
        <p>${product.blurb}</p>
        <p class="price">${money(product.price)}</p>
        <div class="card-actions">
          <button class="btn btn-gold" data-add="${product.id}" type="button">Add to bag</button>
          <a class="btn btn-ghost" href="#/product/${product.id}">Details</a>
        </div>
      </div>
    </article>
  `;
}

function matchesQuery(product, query) {
  if (!query) return true;
  const hay = `${product.name} ${product.form} ${product.stones.join(" ")} ${product.signs.join(" ")} ${product.blurb}`.toLowerCase();
  return hay.includes(query.toLowerCase());
}

function selectedForms() {
  return [...document.querySelectorAll('input[name="form"]:checked')].map((input) => input.value);
}

function filteredProducts() {
  const forms = selectedForms();
  const sign = els.filterSign.value;
  const sort = els.filterSort.value;
  let list = PRODUCTS.filter((product) => {
    const formOk = !forms.length || forms.includes(product.form);
    const signOk = !sign || product.signs.includes(sign);
    return formOk && signOk && matchesQuery(product, state.query);
  });

  if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function renderFeatured() {
  els.featured.innerHTML = PRODUCTS.filter((product) => product.featured).slice(0, 4).map(card).join("");
}

function renderShop() {
  const list = filteredProducts();
  els.resultCount.textContent = `${list.length} piece${list.length === 1 ? "" : "s"}`;
  els.shop.innerHTML = list.length ? list.map(card).join("") : `<p class="empty">No pieces match those filters.</p>`;
}

function renderSigns() {
  els.signGrid.innerHTML = SIGNS.map((sign) => `
    <a class="sign-card" href="#/shop?sign=${sign.id}">
      <strong>${sign.name}</strong>
      <span>${sign.dates} · ${sign.element}</span>
      <em>${sign.stones.join(" · ")}</em>
    </a>
  `).join("");
}

function renderMinerals() {
  els.mineralTable.innerHTML = MINERALS.map((row) => `
    <tr><td>${row.stone}</td><td>${row.family}</td><td>${row.mohs}</td><td>${row.treatment}</td></tr>
  `).join("");
}

function renderJournal() {
  els.journalGrid.innerHTML = JOURNAL.map((entry) => `
    <article>
      <p class="eyebrow">${entry.date}</p>
      <h2>${entry.title}</h2>
      <p>${entry.excerpt}</p>
    </article>
  `).join("");
}

function renderProduct(id) {
  const product = productById(id);
  if (!product) {
    els.productPage.innerHTML = `<p class="empty">That piece is no longer in the collection. <a href="#/shop">Return to the shop</a>.</p>`;
    return;
  }

  els.productPage.innerHTML = `
    <div class="product-stage"><canvas id="product-canvas"></canvas></div>
    <div class="product-copy">
      <p class="eyebrow">${product.form}</p>
      <h1>${product.name}</h1>
      <p class="price">${money(product.price)}</p>
      <p>${product.details}</p>
      <ul class="meta-list">
        <li>Stones: ${product.stones.join(", ")}</li>
        <li>Origin: ${product.origin}</li>
        <li>Treatment: ${product.treatment}</li>
        <li>Traditional signs: ${product.signs.map((sign) => sign[0].toUpperCase() + sign.slice(1)).join(", ")}</li>
      </ul>
      <div class="hero-actions">
        <button class="btn btn-gold" data-add="${product.id}" type="button">Add to bag</button>
        <a class="btn btn-ghost" href="#/shop">Back to shop</a>
      </div>
    </div>
  `;

  const canvas = document.getElementById("product-canvas");
  state.productCleanup = mountProduct(canvas, product.color);
}

function cartTotals() {
  return state.cart.reduce((sum, item) => {
    const product = productById(item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

function renderCart() {
  const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
  els.cartCount.textContent = String(count);
  if (!state.cart.length) {
    els.cartItems.innerHTML = `<p class="empty">Your bag is empty.</p>`;
  } else {
    els.cartItems.innerHTML = state.cart.map((item) => {
      const product = productById(item.id);
      if (!product) return "";
      return `
        <div class="cart-item">
          <div>
            <strong>${product.name}</strong>
            <p class="price">${money(product.price)}</p>
            <div class="qty">
              <button type="button" data-qty="${product.id}" data-delta="-1">−</button>
              <span>${item.qty}</span>
              <button type="button" data-qty="${product.id}" data-delta="1">+</button>
            </div>
          </div>
          <button class="icon-btn" type="button" data-remove="${product.id}" aria-label="Remove ${product.name}">✕</button>
        </div>
      `;
    }).join("");
  }
  els.cartSubtotal.textContent = money(cartTotals());
  renderCheckout();
}

function renderCheckout() {
  if (!state.cart.length) {
    els.checkoutSummary.innerHTML = `<p class="empty">Add a piece before checkout.</p>`;
    return;
  }
  els.checkoutSummary.innerHTML = `
    <h2>Order summary</h2>
    ${state.cart.map((item) => {
      const product = productById(item.id);
      return `<p>${product.name} × ${item.qty} <span class="price">${money(product.price * item.qty)}</span></p>`;
    }).join("")}
    <p class="cart-total"><span>Total</span> <strong>${money(cartTotals())}</strong></p>
  `;
}

function addToCart(id) {
  const existing = state.cart.find((item) => item.id === id);
  if (existing) existing.qty += 1;
  else state.cart.push({ id, qty: 1 });
  saveCart();
  showToast("Added to your bag");
}

function changeQty(id, delta) {
  const item = state.cart.find((entry) => entry.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) state.cart = state.cart.filter((entry) => entry.id !== id);
  saveCart();
}

function showToast(message) {
  els.toast.hidden = false;
  els.toast.textContent = message;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    els.toast.hidden = true;
  }, 1800);
}

function openCart(open) {
  els.cartDrawer.hidden = !open;
  els.overlay.hidden = !open;
}

function parseRoute() {
  const hash = location.hash.replace(/^#/, "") || "/";
  const [path, queryString] = hash.split("?");
  const params = new URLSearchParams(queryString || "");
  const parts = path.split("/").filter(Boolean);
  return { parts, params };
}

function showView(name) {
  els.views.forEach((view) => {
    view.hidden = view.dataset.view !== name;
  });
  document.querySelectorAll(".nav a, .mobile-nav a").forEach((link) => {
    const href = link.getAttribute("href");
    link.classList.toggle("is-active", href === `#/${name === "home" ? "" : name}` || (name === "home" && href === "#/"));
  });
}

function route() {
  const { parts, params } = parseRoute();
  const page = parts[0] || "home";
  state.productCleanup?.();
  state.productCleanup = null;
  disposeScene("product");

  if (page === "shop") {
    showView("shop");
    if (params.get("sign")) els.filterSign.value = params.get("sign");
    renderShop();
  } else if (page === "product") {
    showView("product");
    renderProduct(parts[1]);
  } else if (page === "match") {
    showView("match");
    mountChart(document.getElementById("match-canvas"), "match");
  } else if (page === "authenticity") {
    showView("authenticity");
  } else if (page === "journal") {
    showView("journal");
  } else if (page === "checkout") {
    showView("checkout");
    renderCheckout();
    openCart(false);
  } else {
    showView("home");
    if (!state.heroCleanup) {
      state.heroCleanup = mountHero(document.getElementById("hero-canvas"));
    }
    mountChart(document.getElementById("home-chart-canvas"), "home-chart");
  }

  els.mobileNav.classList.remove("is-open");
  els.mobileNav.hidden = true;
  window.scrollTo(0, 0);
}

function fillSignFilter() {
  els.filterSign.innerHTML = `<option value="">All signs</option>` + SIGNS.map((sign) => `<option value="${sign.id}">${sign.name}</option>`).join("");
}

function bind() {
  document.body.addEventListener("click", (event) => {
    const add = event.target.closest("[data-add]");
    if (add) addToCart(add.dataset.add);
    const qty = event.target.closest("[data-qty]");
    if (qty) changeQty(qty.dataset.qty, Number(qty.dataset.delta));
    const remove = event.target.closest("[data-remove]");
    if (remove) {
      state.cart = state.cart.filter((item) => item.id !== remove.dataset.remove);
      saveCart();
    }
  });

  document.getElementById("cart-toggle").addEventListener("click", () => openCart(true));
  document.getElementById("cart-close").addEventListener("click", () => openCart(false));
  els.overlay.addEventListener("click", () => openCart(false));
  document.getElementById("search-toggle").addEventListener("click", () => {
    els.searchBar.hidden = !els.searchBar.hidden;
    if (!els.searchBar.hidden) els.searchInput.focus();
  });
  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value.trim();
    if (!location.hash.startsWith("#/shop")) location.hash = "#/shop";
    else renderShop();
  });
  document.getElementById("menu-toggle").addEventListener("click", (event) => {
    const open = els.mobileNav.hidden;
    els.mobileNav.hidden = !open;
    els.mobileNav.classList.toggle("is-open", open);
    event.currentTarget.setAttribute("aria-expanded", String(open));
  });

  document.querySelectorAll('input[name="form"]').forEach((input) => {
    input.addEventListener("change", renderShop);
  });
  els.filterSign.addEventListener("change", renderShop);
  els.filterSort.addEventListener("change", renderShop);

  els.matchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(els.matchForm);
    const reading = readChart({
      date: data.get("date"),
      time: data.get("time"),
      focus: data.get("focus")
    });
    const name = data.get("name") || "there";
    const city = data.get("city");
    els.matchResult.innerHTML = `
      <p class="eyebrow">Natal pairing</p>
      <h2>Hello ${name}</h2>
      <p>${city ? `Born in ${city}. ` : ""}These signs are a starting point for color and mineral.</p>
      <div class="chart-pills">
        <span class="pill">Sun · ${reading.sun.name}</span>
        <span class="pill">Moon · ${reading.moon.name}</span>
        <span class="pill">Rising · ${reading.rising ? reading.rising.name : "Add birth time"}</span>
      </div>
      <p>Traditional stones: ${[...new Set([...reading.sun.stones, ...reading.moon.stones, ...(reading.rising ? reading.rising.stones : []), ...reading.focusStones])].join(", ")}</p>
      <div class="product-grid">${reading.recommended.map(card).join("")}</div>
    `;
  });

  document.getElementById("checkout-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!state.cart.length) {
      showToast("Your bag is empty");
      return;
    }
    state.cart = [];
    saveCart();
    event.target.reset();
    els.checkoutSummary.innerHTML = `<p>Thank you. Your demonstration order is recorded. No payment was taken.</p>`;
    showToast("Order placed");
  });

  window.addEventListener("hashchange", route);
}

function init() {
  fillSignFilter();
  renderFeatured();
  renderSigns();
  renderMinerals();
  renderJournal();
  renderCart();
  bind();
  route();
  requestAnimationFrame(() => {
    els.loader.classList.add("is-done");
  });
}

init();
