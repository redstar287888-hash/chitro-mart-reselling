(function () {
  const cfg = window.APP_CONFIG;
  let allProducts = [];
  let currentCategory = "ALL";
  let currentSearch = "";
  let offersOnly = false;
  let currentSort = "featured";
  let cart = JSON.parse(localStorage.getItem("cm_resell_cart") || "[]");
  let activeOrderProduct = null;
  let currentUser = null;

  // HTML Escape Helper (XSS Prevention)
  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Fallback SVG image if any URL fails
  const FALLBACK_IMG =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
        <rect width="400" height="400" fill="#160c2e"/>
        <circle cx="200" cy="175" r="56" fill="#7c3aed" opacity="0.25"/>
        <text x="200" y="190" font-size="48" text-anchor="middle" fill="#c084fc">🛍️</text>
        <text x="200" y="265" font-size="18" font-family="sans-serif" text-anchor="middle" fill="#a78bfa">Chitro Mart Product</text>
      </svg>`
    );

  // Toast Notification
  window.showToast = function (message, type = "success") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    const colorClass =
      type === "error"
        ? "bg-red-950/95 border-red-500/60 text-red-100"
        : "bg-purple-950/95 border-purple-400/60 text-purple-50";
    toast.className = `toast-item px-4 py-3 rounded-xl border shadow-2xl text-sm font-medium flex items-center gap-2 ${colorClass}`;
    toast.innerHTML = `<span>${type === "error" ? "⚠️" : "✅"}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  };

  // Initialize Auth State
  async function initAuthUI() {
    const sb = window.getSupabaseClient();
    const authArea = document.getElementById("nav-auth-area");
    if (!sb || !authArea) return;

    try {
      const { data } = await sb.auth.getUser();
      if (data && data.user) {
        currentUser = data.user;
        authArea.innerHTML = `
          <a href="dashboard.html" class="px-4 py-2 rounded-full purple-gradient-btn text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5">
            <span>📊</span><span>Reseller Dashboard</span>
          </a>
        `;
      }
    } catch (e) {
      console.warn("Auth check skipped:", e.message);
    }
  }

  // Render Categories Grid & Dropdown
  function renderCategories() {
    const grid = document.getElementById("category-grid");
    const dropdown = document.getElementById("categories-dropdown-menu");
    const categories = window.DEMO_CATEGORIES || [];

    if (grid) {
      grid.innerHTML = categories
        .map(
          (cat) => `
          <button
            type="button"
            data-cat="${escapeHtml(cat.id)}"
            class="category-card ${currentCategory === cat.id ? "active" : ""} rounded-2xl p-4 text-center flex flex-col items-center justify-center gap-2.5 cursor-pointer group"
          >
            <div class="w-14 h-14 rounded-2xl bg-gradient-to-br ${cat.color} border border-purple-500/30 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
              ${cat.icon}
            </div>
            <span class="text-xs sm:text-sm font-semibold text-slate-200 group-hover:text-purple-300 leading-tight">
              ${escapeHtml(cat.label)}
            </span>
          </button>
        `
        )
        .join("");

      grid.querySelectorAll("[data-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cat = btn.getAttribute("data-cat");
          selectCategory(cat === "More Products" ? "ALL" : cat);
        });
      });
    }

    if (dropdown) {
      dropdown.innerHTML =
        `<button type="button" data-cat="ALL" class="w-full text-left px-4 py-2.5 text-sm hover:bg-purple-600/30 text-purple-200 font-medium border-b border-purple-500/20">✨ All Categories</button>` +
        categories
          .map(
            (cat) => `
            <button type="button" data-cat="${escapeHtml(cat.id)}" class="w-full text-left px-4 py-2.5 text-sm hover:bg-purple-600/30 text-slate-200 flex items-center gap-2">
              <span>${cat.icon}</span><span>${escapeHtml(cat.label)}</span>
            </button>
          `
          )
          .join("");

      dropdown.querySelectorAll("[data-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cat = btn.getAttribute("data-cat");
          selectCategory(cat === "More Products" ? "ALL" : cat);
          dropdown.classList.add("hidden");
        });
      });
    }
  }

  function selectCategory(cat) {
    currentCategory = cat;
    renderCategories();
    renderProducts();
    const sec = document.getElementById("products-section");
    if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Load Products (Supabase first, seamless Demo Data fallback)
  async function loadProducts() {
    const sb = window.getSupabaseClient();
    const sourceBadge = document.getElementById("catalog-source-badge");

    if (sb) {
      try {
        const { data, error } = await sb
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false });

        if (!error && data && data.length > 0) {
          allProducts = data;
          if (sourceBadge) sourceBadge.textContent = "Live Database Connected";
          renderProducts();
          return;
        }
      } catch (err) {
        console.warn("Using demo products fallback:", err.message);
      }
    }

    allProducts = window.DEMO_PRODUCTS || [];
    if (sourceBadge) sourceBadge.textContent = "Live Demo Catalog";
    renderProducts();
  }

  // Render Filtered Products
  function renderProducts() {
    const grid = document.getElementById("products-grid");
    const countEl = document.getElementById("products-count");
    const labelEl = document.getElementById("active-category-label");
    if (!grid) return;

    let filtered = [...allProducts];

    if (currentCategory !== "ALL") {
      filtered = filtered.filter((p) => p.category === currentCategory);
    }

    if (offersOnly) {
      filtered = filtered.filter((p) => p.is_offer);
    }

    if (currentSearch.trim() !== "") {
      const q = currentSearch.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.category && p.category.toLowerCase().includes(q))
      );
    }

    if (currentSort === "price-low") {
      filtered.sort((a, b) => Number(a.reseller_price) - Number(b.reseller_price));
    } else if (currentSort === "profit-high") {
      filtered.sort(
        (a, b) =>
          Number(b.suggested_price || b.reseller_price * 1.3) -
          Number(b.reseller_price) -
          (Number(a.suggested_price || a.reseller_price * 1.3) - Number(a.reseller_price))
      );
    }

    if (countEl) countEl.textContent = `${filtered.length} টি প্রোডাক্ট`;
    if (labelEl) {
      labelEl.textContent =
        currentCategory === "ALL"
          ? offersOnly
            ? "Special Reseller Offers"
            : "All Wholesale Products"
          : currentCategory;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-16 glass-panel rounded-2xl">
          <p class="text-4xl mb-3">🔍</p>
          <h3 class="text-lg font-bold text-white mb-1">কোনো প্রোডাক্ট পাওয়া যায়নি</h3>
          <p class="text-sm text-slate-400 mb-4">অন্য ক্যাটাগরি বা সার্চ শব্দ দিয়ে চেষ্টা করুন।</p>
          <button onclick="window.resetAllFilters()" class="px-5 py-2 rounded-full purple-gradient-btn text-white text-sm font-semibold">সব প্রোডাক্ট দেখুন</button>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered
      .map((p) => {
        const wholesale = Number(p.reseller_price);
        const suggested = Number(p.suggested_price || Math.round(wholesale * 1.35));
        const estProfit = Math.max(0, suggested - wholesale);
        const inStock = Number(p.stock) > 0;

        return `
        <article class="product-card rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div class="relative bg-[#1a1035] h-52 overflow-hidden group">
              <img
                src="${escapeHtml(p.image_url || FALLBACK_IMG)}"
                alt="${escapeHtml(p.name)}"
                onerror="this.onerror=null;this.src='${FALLBACK_IMG}';"
                class="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300"
              />
              <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                inStock ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-red-500/20 text-red-300 border border-red-500/40"
              }">
                ${inStock ? `In Stock (${p.stock})` : "Out of Stock"}
              </span>
              ${
                p.is_offer
                  ? `<span class="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-600 text-white shadow">🔥 Offer</span>`
                  : ""
              }
              <span class="absolute bottom-2 left-2.5 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono text-purple-300 border border-purple-500/30">
                SKU: ${escapeHtml(p.sku || "CM-" + p.id)}
              </span>
            </div>

            <div class="p-4">
              <p class="text-[11px] font-medium text-purple-400 mb-1">${escapeHtml(p.category)}</p>
              <h3 class="text-sm sm:text-base font-bold text-white line-clamp-2 min-h-[2.75rem]">
                ${escapeHtml(p.name)}
              </h3>
              <p class="text-xs text-slate-400 mt-1.5 line-clamp-2">${escapeHtml(p.description || "")}</p>

              <div class="mt-3 p-3 rounded-xl bg-purple-950/40 border border-purple-500/25 flex items-center justify-between">
                <div>
                  <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Wholesale Price</span>
                  <span class="text-lg font-extrabold text-white">${cfg.CURRENCY}${wholesale}</span>
                </div>
                <div class="text-right">
                  <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Sell & Profit</span>
                  <span class="text-xs font-bold text-emerald-400">Sell ~${cfg.CURRENCY}${suggested} (+${cfg.CURRENCY}${estProfit})</span>
                </div>
              </div>
            </div>
          </div>

          <div class="px-4 pb-4 space-y-2">
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                onclick="window.downloadProductImg(${p.id})"
                class="py-2 px-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/25 text-xs font-medium text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>⬇️</span><span>ছবি সেভ</span>
              </button>
              <button
                type="button"
                onclick="window.copyProductDetails(${p.id})"
                class="py-2 px-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/25 text-xs font-medium text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>📋</span><span>কপি টেক্সট</span>
              </button>
            </div>
            <div class="grid grid-cols-5 gap-2">
              <button
                type="button"
                onclick="window.addToCart(${p.id})"
                class="col-span-2 py-2.5 rounded-xl border border-purple-500/50 hover:bg-purple-600/20 text-xs font-semibold text-purple-200 cursor-pointer"
              >
                + Cart
              </button>
              <button
                type="button"
                ${!inStock ? "disabled" : ""}
                onclick="window.openOrderModal(${p.id})"
                class="col-span-3 py-2.5 rounded-xl purple-gradient-btn text-xs font-bold text-white cursor-pointer disabled:opacity-40"
              >
                Order Now →
              </button>
            </div>
          </div>
        </article>
      `;
      })
      .join("");
  }

  window.resetAllFilters = function () {
    currentCategory = "ALL";
    currentSearch = "";
    offersOnly = false;
    currentSort = "featured";
    const sInput = document.getElementById("search-input");
    if (sInput) sInput.value = "";
    renderCategories();
    renderProducts();
  };

  // Download Image Helper
  window.downloadProductImg = async function (productId) {
    const product = allProducts.find((p) => p.id === productId);
    if (!product || !product.image_url) return;
    try {
      const res = await fetch(product.image_url);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${product.sku || "product"}.webp`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      window.showToast("প্রোডাক্টের ছবি ডাউনলোড হয়েছে!");
    } catch {
      window.open(product.image_url, "_blank");
      window.showToast("নতুন ট্যাবে ছবি খোলা হয়েছে—সেখান থেকে Save করুন।");
    }
  };

  // Copy Product Caption for Facebook Marketing
  window.copyProductDetails = function (productId) {
    const product = allProducts.find((p) => p.id === productId);
    if (!product) return;
    const suggested = Number(product.suggested_price || Math.round(product.reseller_price * 1.35));
    const text = `🔥 ${product.name}\n📌 কোড: ${product.sku || product.id}\n💰 প্রাইস: মাত্র ${suggested} টাকা\n📝 বিবরণ: ${product.description}\n🚚 সারাদেশে ৬৪ জেলায় ক্যাশ অন ডেলিভারি!\n📩 অর্ডার করতে ইনবক্স করুন।`;

    navigator.clipboard.writeText(text).then(
      () => window.showToast("মার্কেটিং টেক্সট কপি হয়েছে! এখন ফেসবুকে পেস্ট করুন।"),
      () => window.showToast("কপি করতে সমস্যা হয়েছে!", "error")
    );
  };

  // Cart Functions
  function saveCart() {
    localStorage.setItem("cm_resell_cart", JSON.stringify(cart));
    updateCartUI();
  }

  window.addToCart = function (productId) {
    const product = allProducts.find((p) => p.id === productId);
    if (!product) return;
    const existing = cart.find((item) => item.id === productId);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: product.id,
        sku: product.sku,
        name: product.name,
        reseller_price: Number(product.reseller_price),
        suggested_price: Number(product.suggested_price || Math.round(product.reseller_price * 1.35)),
        image_url: product.image_url,
        qty: 1
      });
    }
    saveCart();
    window.showToast("কার্টে যোগ করা হয়েছে!");
  };

  window.removeFromCart = function (productId) {
    cart = cart.filter((i) => i.id !== productId);
    saveCart();
  };

  function updateCartUI() {
    const countEl = document.getElementById("cart-count");
    const itemsEl = document.getElementById("cart-items");
    const totalEl = document.getElementById("cart-total-wholesale");

    const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
    const totalWholesale = cart.reduce((sum, i) => sum + i.reseller_price * i.qty, 0);

    if (countEl) countEl.textContent = totalCount;
    if (totalEl) totalEl.textContent = `${cfg.CURRENCY}${totalWholesale}`;

    if (itemsEl) {
      if (cart.length === 0) {
        itemsEl.innerHTML = `<p class="text-center text-slate-400 text-sm py-10">আপনার রিসেলার কার্ট খালি রয়েছে।</p>`;
      } else {
        itemsEl.innerHTML = cart
          .map(
            (item) => `
            <div class="p-3 rounded-xl bg-purple-950/30 border border-purple-500/20 flex items-center gap-3">
              <img src="${escapeHtml(item.image_url)}" onerror="this.src='${FALLBACK_IMG}'" class="w-14 h-14 rounded-lg object-contain bg-[#160c2e] p-1" />
              <div class="flex-1 min-w-0">
                <h4 class="text-xs font-bold text-white truncate">${escapeHtml(item.name)}</h4>
                <p class="text-xs text-purple-300 mt-0.5">${cfg.CURRENCY}${item.reseller_price} × ${item.qty}</p>
                <button onclick="window.openOrderModal(${item.id}, ${item.qty})" class="mt-1 text-[11px] font-semibold text-emerald-400 hover:underline cursor-pointer">এই প্রোডাক্ট অর্ডার করুন →</button>
              </div>
              <button onclick="window.removeFromCart(${item.id})" class="text-slate-400 hover:text-red-400 text-sm px-2 cursor-pointer">✕</button>
            </div>
          `
          )
          .join("");
      }
    }
  }

  // Order Modal & Live Profit Calculator
  window.openOrderModal = function (productId, initialQty = 1) {
    const product = allProducts.find((p) => p.id === productId);
    if (!product) return;
    activeOrderProduct = product;

    const modal = document.getElementById("order-modal");
    const wholesale = Number(product.reseller_price);
    const suggested = Number(product.suggested_price || Math.round(wholesale * 1.35));

    document.getElementById("order-product-id").value = product.id;
    document.getElementById("order-product-name").textContent = product.name;
    document.getElementById("order-product-sku").textContent = `SKU: ${product.sku || "CM-" + product.id} • Wholesale: ${cfg.CURRENCY}${wholesale}`;
    document.getElementById("order-qty").value = initialQty;
    document.getElementById("order-selling-price").value = suggested * initialQty;

    // Close cart drawer if open
    document.getElementById("cart-drawer")?.classList.add("translate-x-full");
    document.getElementById("cart-backdrop")?.classList.add("hidden");

    calculateProfit();
    modal?.classList.remove("hidden");
  };

  function calculateProfit() {
    if (!activeOrderProduct) return;
    const qty = Math.max(1, Number(document.getElementById("order-qty").value || 1));
    const unitWholesale = Number(activeOrderProduct.reseller_price);
    const totalWholesale = unitWholesale * qty;

    const area = document.getElementById("order-delivery-area").value;
    const deliveryCharge = area === "Inside Dhaka" ? cfg.DELIVERY_DHAKA : cfg.DELIVERY_OUTSIDE;
    const sellingPrice = Number(document.getElementById("order-selling-price").value || 0);

    const netProfit = sellingPrice - totalWholesale;
    const customerTotal = sellingPrice + deliveryCharge;

    document.getElementById("calc-wholesale").textContent = `${cfg.CURRENCY}${totalWholesale}`;
    document.getElementById("calc-delivery").textContent = `${cfg.CURRENCY}${deliveryCharge}`;
    document.getElementById("calc-customer-total").textContent = `${cfg.CURRENCY}${customerTotal}`;

    const profitEl = document.getElementById("calc-profit");
    profitEl.textContent = `${cfg.CURRENCY}${netProfit}`;
    profitEl.className =
      netProfit > 0 ? "text-lg font-extrabold text-emerald-400" : "text-lg font-extrabold text-red-400";
  }

  // Handle Order Submit (Supabase + WhatsApp Fallback)
  async function handleOrderSubmit(e) {
    e.preventDefault();
    if (!activeOrderProduct) return;

    const qty = Math.max(1, Number(document.getElementById("order-qty").value || 1));
    const unitWholesale = Number(activeOrderProduct.reseller_price);
    const totalWholesale = unitWholesale * qty;
    const sellingPrice = Number(document.getElementById("order-selling-price").value || 0);
    const area = document.getElementById("order-delivery-area").value;
    const deliveryCharge = area === "Inside Dhaka" ? cfg.DELIVERY_DHAKA : cfg.DELIVERY_OUTSIDE;
    const profit = sellingPrice - totalWholesale;

    if (profit <= 0) {
      window.showToast("বিক্রয়মূল্য অবশ্যই পাইকারি দামের চেয়ে বেশি হতে হবে!", "error");
      return;
    }

    const payload = {
      order_code: "CM-" + Math.floor(100000 + Math.random() * 900000),
      reseller_name: document.getElementById("order-reseller-name").value.trim(),
      reseller_phone: document.getElementById("order-reseller-phone").value.trim(),
      product_id: typeof activeOrderProduct.id === "number" ? activeOrderProduct.id : null,
      product_name: activeOrderProduct.name,
      product_sku: activeOrderProduct.sku || "",
      quantity: qty,
      reseller_price: totalWholesale,
      selling_price: sellingPrice,
      delivery_charge: deliveryCharge,
      profit: profit,
      customer_name: document.getElementById("order-customer-name").value.trim(),
      customer_phone: document.getElementById("order-customer-phone").value.trim(),
      customer_address: document.getElementById("order-customer-address").value.trim(),
      delivery_area: area,
      note: document.getElementById("order-note").value.trim(),
      status: "pending"
    };

    const sb = window.getSupabaseClient();
    if (sb && currentUser) {
      payload.reseller_id = currentUser.id;
      const { error } = await sb.from("orders").insert([payload]);
      if (!error) {
        window.showToast(`অর্ডার ${payload.order_code} সফলভাবে জমা হয়েছে!`);
        document.getElementById("order-modal").classList.add("hidden");
        document.getElementById("order-form").reset();
        return;
      }
    }

    // Fallback: Open formatted WhatsApp Order if user isn't logged in yet
    const waText = `*New Reseller Order - ${cfg.SITE_NAME}*\nOrder Code: ${payload.order_code}\nProduct: ${payload.product_name} (${payload.product_sku})\nQty: ${qty}\nWholesale: ${cfg.CURRENCY}${totalWholesale}\nSelling Price: ${cfg.CURRENCY}${sellingPrice}\nDelivery (${area}): ${cfg.CURRENCY}${deliveryCharge}\nCustomer Total: ${cfg.CURRENCY}${sellingPrice + deliveryCharge}\nReseller Profit: ${cfg.CURRENCY}${profit}\n\n*Customer Details:*\nName: ${payload.customer_name}\nPhone: ${payload.customer_phone}\nAddress: ${payload.customer_address}\n\n*Reseller:* ${payload.reseller_name} (${payload.reseller_phone})`;

    window.open(`https://wa.me/${cfg.WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`, "_blank");
    window.showToast("অর্ডার তথ্য WhatsApp-এ পাঠানো হয়েছে! ড্যাশবোর্ডে সেভ রাখতে Login করুন।");
    document.getElementById("order-modal").classList.add("hidden");
  }

  // Event Listeners Setup
  document.addEventListener("DOMContentLoaded", () => {
    renderCategories();
    updateCartUI();
    initAuthUI();
    loadProducts();

    // Search
    document.getElementById("search-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      currentSearch = document.getElementById("search-input").value;
      renderProducts();
      document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("search-input")?.addEventListener("input", (e) => {
      currentSearch = e.target.value;
      renderProducts();
    });

    // Category Dropdown
    const dropBtn = document.getElementById("categories-dropdown-btn");
    const dropMenu = document.getElementById("categories-dropdown-menu");
    dropBtn?.addEventListener("click", () => dropMenu?.classList.toggle("hidden"));
    document.addEventListener("click", (e) => {
      if (dropBtn && dropMenu && !dropBtn.contains(e.target) && !dropMenu.contains(e.target)) {
        dropMenu.classList.add("hidden");
      }
    });

    // View All Categories
    document.getElementById("view-all-categories-btn")?.addEventListener("click", () => {
      window.resetAllFilters();
      document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth" });
    });

    // Sort & Offers
    document.getElementById("sort-select")?.addEventListener("change", (e) => {
      currentSort = e.target.value;
      renderProducts();
    });

    document.getElementById("offers-only-btn")?.addEventListener("click", () => {
      offersOnly = !offersOnly;
      renderProducts();
    });

    // Cart Drawer
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-backdrop");
    document.getElementById("cart-btn")?.addEventListener("click", () => {
      drawer?.classList.remove("translate-x-full");
      backdrop?.classList.remove("hidden");
    });
    const closeCart = () => {
      drawer?.classList.add("translate-x-full");
      backdrop?.classList.add("hidden");
    };
    document.getElementById("close-cart-btn")?.addEventListener("click", closeCart);
    backdrop?.addEventListener("click", closeCart);

    // Order Modal
    document.getElementById("close-order-modal")?.addEventListener("click", () => {
      document.getElementById("order-modal")?.classList.add("hidden");
    });
    document.getElementById("order-qty")?.addEventListener("input", calculateProfit);
    document.getElementById("order-selling-price")?.addEventListener("input", calculateProfit);
    document.getElementById("order-delivery-area")?.addEventListener("change", calculateProfit);
    document.getElementById("order-form")?.addEventListener("submit", handleOrderSubmit);

    // Mobile Nav Toggle
    document.getElementById("mobile-menu-btn")?.addEventListener("click", () => {
      document.getElementById("mobile-menu")?.classList.toggle("hidden");
    });
  });
})();
