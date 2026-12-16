(function () {
  const cfg = window.APP_CONFIG || {
    CURRENCY: "৳",
    DELIVERY_DHAKA: 70,
    DELIVERY_OUTSIDE: 120,
    WHATSAPP_NUMBER: "8801767068529",
    SUPABASE_URL: "https://dhskoggzazqroylpugua.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_gCPTfM_glcPpQuIB2-U2ww_u_zVy1DB"
  };

  let allProducts = [];
  let currentCategory = "ALL";
  let currentSearch = "";
  let offersOnly = false;
  let currentSort = "featured";
  let activeOrderProduct = null;
  let cart = JSON.parse(localStorage.getItem("cmr_cart") || "[]");

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getSupabase() {
    if (window._sbClient) return window._sbClient;
    try {
      if (typeof window.supabase !== "undefined" && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
        window._sbClient = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
        return window._sbClient;
      }
    } catch (e) {
      console.warn("Supabase Init Error:", e);
    }
    return null;
  }

  window.showToast = function (message, type = "success") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    const colorClass = type === "error" ? "bg-red-950/95 border-red-500/60 text-red-100" : "bg-purple-950/95 border-purple-400/60 text-purple-50";
    toast.className = `toast-item px-4 py-3 rounded-xl border shadow-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 ${colorClass}`;
    toast.innerHTML = `<span>${type === "error" ? "⚠️" : "✅"}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  };

  // Load Products Directly from Supabase
  async function loadProducts() {
    const sb = getSupabase();
    if (sb) {
      try {
        const { data, error } = await sb
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false });

        if (!error && data) {
          allProducts = data;
          renderProducts();
          return;
        }
      } catch (err) {
        console.warn("Products load error:", err);
      }
    }
    allProducts = [];
    renderProducts();
  }

  // Render Products Grid
  function renderProducts() {
    const grid = document.getElementById("products-grid");
    const countEl = document.getElementById("products-count");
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
          (p.sku && p.sku.toLowerCase().includes(q))
      );
    }

    if (currentSort === "price-low") {
      filtered.sort((a, b) => Number(a.reseller_price) - Number(b.reseller_price));
    } else if (currentSort === "profit-high") {
      filtered.sort(
        (a, b) =>
          Number(b.suggested_price || b.reseller_price * 1.35) - Number(b.reseller_price) -
          (Number(a.suggested_price || a.reseller_price * 1.35) - Number(a.reseller_price))
      );
    }

    if (countEl) countEl.textContent = `${filtered.length} টি প্রোডাক্ট`;

    // Empty state: clean, professional customer notice
    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-16 glass-panel rounded-2xl">
          <p class="text-4xl mb-3">🛍️</p>
          <h3 class="text-base sm:text-lg font-bold text-white mb-1">নতুন স্টক খুব শীঘ্রই যুক্ত হচ্ছে!</h3>
          <p class="text-xs text-slate-400 mb-5">আমাদের পাইকারি কালেকশনে আকর্ষণীয় পণ্য যোগ করার কাজ চলছে। নিয়মিত চেক করুন।</p>
          <a href="https://wa.me/${cfg.WHATSAPP_NUMBER}" target="_blank" class="px-6 py-2.5 rounded-full purple-gradient-btn text-white text-xs font-semibold inline-flex items-center gap-2">
            <span>💬</span><span>WhatsApp সাপোর্টে যোগাযোগ করুন</span>
          </a>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map((p) => {
      const wholesale = Number(p.reseller_price || 0);
      const suggested = Number(p.suggested_price || Math.round(wholesale * 1.35));
      const estProfit = Math.max(0, suggested - wholesale);
      const inStock = Number(p.stock) > 0;

      return `
        <article class="product-card rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div class="relative bg-[#1a1035] h-52 overflow-hidden group">
              <img src="${escapeHtml(p.image_url)}" class="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300" />
              <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                inStock ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-red-500/20 text-red-300 border border-red-500/40"
              }">
                ${inStock ? `In Stock (${p.stock})` : "Out of Stock"}
              </span>
              <span class="absolute bottom-2 left-2.5 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono text-purple-300 border border-purple-500/30">
                SKU: ${escapeHtml(p.sku || "CM-" + p.id)}
              </span>
            </div>
            <div class="p-4">
              <p class="text-[11px] font-medium text-purple-400 mb-1">${escapeHtml(p.category || "General")}</p>
              <h3 class="text-sm sm:text-base font-bold text-white line-clamp-2 min-h-[2.75rem]">${escapeHtml(p.name)}</h3>
              <p class="text-xs text-slate-400 mt-1 line-clamp-2">${escapeHtml(p.description || "")}</p>
              <div class="mt-3 p-3 rounded-xl bg-purple-950/40 border border-purple-500/25 flex items-center justify-between">
                <div>
                  <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Wholesale</span>
                  <span class="text-lg font-extrabold text-white">${cfg.CURRENCY}${wholesale}</span>
                </div>
                <div class="text-right">
                  <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Sell & Profit</span>
                  <span class="text-xs font-bold text-emerald-400">Sell ~${cfg.CURRENCY}${suggested} (+${cfg.CURRENCY}${estProfit})</span>
                </div>
              </div>
            </div>
          </div>
          <div class="px-4 pb-4">
            <button type="button" ${!inStock ? "disabled" : ""} onclick="window.openOrderModal(${p.id})" class="w-full py-2.5 rounded-xl purple-gradient-btn text-xs font-bold text-white cursor-pointer disabled:opacity-40">
              Order Now →
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  // Handle Order Submit
  async function handleOrderSubmit(e) {
    e.preventDefault();
    if (!activeOrderProduct) return;

    const qty = Math.max(1, Number(document.getElementById("order-qty").value || 1));
    const unitWholesale = Number(activeOrderProduct.reseller_price || 0);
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
      status: "pending"
    };

    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("orders").insert([payload]);
      if (!error) {
        window.showToast(`অর্ডার ${payload.order_code} সফলভাবে সাবমিট হয়েছে!`);
        document.getElementById("order-modal").classList.add("hidden");
        document.getElementById("order-form").reset();
        return;
      }
    }

    // Fallback WhatsApp message
    const waText = `New Order: ${payload.order_code}\nProduct: ${payload.product_name}\nCustomer: ${payload.customer_name} (${payload.customer_phone})\nAddress: ${payload.customer_address}\nTotal: ${cfg.CURRENCY}${sellingPrice + deliveryCharge}`;
    window.open(`https://wa.me/${cfg.WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`, "_blank");
    window.showToast("অর্ডার WhatsApp-এ পাঠানো হয়েছে!");
    document.getElementById("order-modal").classList.add("hidden");
  }

  // Profit Calculator
  function calculateProfit() {
    if (!activeOrderProduct) return;
    const qty = Math.max(1, Number(document.getElementById("order-qty").value || 1));
    const unitWholesale = Number(activeOrderProduct.reseller_price || 0);
    const totalWholesale = unitWholesale * qty;
    const area = document.getElementById("order-delivery-area").value;
    const deliveryCharge = area === "Inside Dhaka" ? cfg.DELIVERY_DHAKA : cfg.DELIVERY_OUTSIDE;
    const sellingPrice = Number(document.getElementById("order-selling-price").value || 0);
    const netProfit = sellingPrice - totalWholesale;

    document.getElementById("calc-wholesale").textContent = `${cfg.CURRENCY}${totalWholesale}`;
    document.getElementById("calc-delivery").textContent = `${cfg.CURRENCY}${deliveryCharge}`;
    document.getElementById("calc-customer-total").textContent = `${cfg.CURRENCY}${sellingPrice + deliveryCharge}`;

    const profitEl = document.getElementById("calc-profit");
    profitEl.textContent = `${cfg.CURRENCY}${netProfit}`;
    profitEl.className = netProfit > 0 ? "text-lg font-extrabold text-emerald-400" : "text-lg font-extrabold text-red-400";
  }

  window.openOrderModal = function (productId) {
    const product = allProducts.find((p) => p.id === productId);
    if (!product) return;
    activeOrderProduct = product;

    const wholesale = Number(product.reseller_price || 0);
    const suggested = Number(product.suggested_price || Math.round(wholesale * 1.35));

    document.getElementById("order-product-name").textContent = product.name;
    document.getElementById("order-product-sku").textContent = `SKU: ${product.sku || "N/A"} • Wholesale: ${cfg.CURRENCY}${wholesale}`;
    document.getElementById("order-qty").value = 1;
    document.getElementById("order-selling-price").value = suggested;

    calculateProfit();
    document.getElementById("order-modal").classList.remove("hidden");
  };

  document.addEventListener("DOMContentLoaded", () => {
    loadProducts();

    document.getElementById("search-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      currentSearch = document.getElementById("search-input").value;
      renderProducts();
    });

    document.getElementById("search-input")?.addEventListener("input", (e) => {
      currentSearch = e.target.value;
      renderProducts();
    });

    document.getElementById("sort-select")?.addEventListener("change", (e) => {
      currentSort = e.target.value;
      renderProducts();
    });

    document.getElementById("offers-only-btn")?.addEventListener("click", () => {
      offersOnly = !offersOnly;
      renderProducts();
    });

    document.getElementById("close-order-modal")?.addEventListener("click", () => {
      document.getElementById("order-modal").classList.add("hidden");
    });

    document.getElementById("order-qty")?.addEventListener("input", calculateProfit);
    document.getElementById("order-selling-price")?.addEventListener("input", calculateProfit);
    document.getElementById("order-delivery-area")?.addEventListener("change", calculateProfit);
    document.getElementById("order-form")?.addEventListener("submit", handleOrderSubmit);
  });
})();
