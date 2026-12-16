(function () {
  const cfg = window.APP_CONFIG || {
    CURRENCY: "৳",
    SUPABASE_URL: "https://dhskoggzazqroylpugua.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_gCPTfM_glcPpQuIB2-U2ww_u_zVy1DB"
  };
  const ADMIN_PASS = cfg.ADMIN_PASSWORD || "chitro@2026";

  // ক্যাটাগরি তালিকা
  const NEW_CATEGORIES = [
    "Winter",
    "Men's Fashion",
    "Women's Fashion",
    "Home & Lifestyle",
    "Foods",
    "Gadgets & Electronics",
    "Kids Zone",
    "Other's",
    "Panjabi",
    "Toys",
    "Audio",
    "Clothing items",
    "Watches",
    "Saree",
    "Hoodies",
    "T-Shirt"
  ];

  let orders = [];
  let products = [];
  let withdrawals = [];
  let resellers = [];
  let fetchedSyncProducts = [];
  let selectedProductIds = new Set();

  // রিয়েল-টাইম কন্ট্রোল ভেরিয়েবল (ডুপ্লিকেট কানেকশন আটকানোর জন্য)
  let realtimeChannel = null;
  let liveRefreshTimer = null;

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  window.showToast = function (msg, type = "success") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    const color = type === "error" ? "bg-red-950/95 border-red-500/60 text-red-100" : "bg-emerald-950/95 border-emerald-400/60 text-emerald-50";
    toast.className = `toast-item px-4 py-3 rounded-xl border shadow-2xl text-xs font-semibold flex items-center gap-2 ${color}`;
    toast.innerHTML = `<span>${type === "error" ? "⚠️" : "✅"}</span><span>${escapeHtml(msg)}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  };

  window.switchTab = function (tabId) {
    document.querySelectorAll(".admin-tab-btn").forEach((btn) => btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId));
    document.querySelectorAll(".admin-tab-content").forEach((sec) => sec.classList.toggle("hidden", sec.id !== `tab-${tabId}`));
    document.getElementById("admin-sidebar")?.classList.add("hidden");
  };

  function getSupabase() {
    if (window._sbAdminClient) return window._sbAdminClient;
    try {
      if (typeof window.supabase !== "undefined" && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
        window._sbAdminClient = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
        return window._sbAdminClient;
      }
    } catch (e) { console.warn(e); }
    return null;
  }

  function getStatusBadge(status) {
    const s = (status || "pending").toLowerCase();
    if (s === "pending" || s === "unverified") return "bg-amber-500/20 text-amber-300 border border-amber-500/40";
    if (s === "confirmed") return "bg-blue-500/20 text-blue-300 border border-blue-500/40";
    if (s === "shipped") return "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40";
    if (s === "delivered" || s === "verified" || s === "paid") return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
    return "bg-red-500/20 text-red-300 border border-red-500/40";
  }

  function cleanupRealtime() {
    const sb = getSupabase();
    if (sb && realtimeChannel) {
      try {
        sb.removeChannel(realtimeChannel);
      } catch (e) { console.warn(e); }
      realtimeChannel = null;
    }
    if (liveRefreshTimer) {
      clearTimeout(liveRefreshTimer);
      liveRefreshTimer = null;
    }
  }

  function checkLockState() {
    const isUnlocked = sessionStorage.getItem("cmr_admin_unlocked") === "1";
    document.getElementById("admin-lock-screen")?.classList.toggle("hidden", isUnlocked);
    document.getElementById("admin-app-wrapper")?.classList.toggle("hidden", !isUnlocked);
    if (isUnlocked) {
      initAdmin();
    } else {
      cleanupRealtime();
    }
  }

  async function fetchAllAdminData() {
    const sb = getSupabase();
    if (!sb) return false;
    try {
      const [prodRes, ordRes, wdRes, profRes] = await Promise.all([
        sb.from("products").select("*").order("created_at", { ascending: false }),
        sb.from("orders").select("*").order("created_at", { ascending: false }),
        sb.from("withdrawals").select("*").order("created_at", { ascending: false }),
        sb.from("profiles").select("*").order("created_at", { ascending: false })
      ]);
      if (prodRes.data) products = prodRes.data;
      if (ordRes.data) orders = ordRes.data;
      if (wdRes.data) withdrawals = wdRes.data;
      if (profRes.data) resellers = profRes.data;
      return true;
    } catch (err) {
      console.warn("Data fetch error:", err);
      return false;
    }
  }

  function renderAllSections() {
    renderOverview();
    renderOrders();
    renderProducts();
    renderResellers();
    renderWithdrawals();
  }

  function scheduleLiveRefresh() {
    if (sessionStorage.getItem("cmr_admin_unlocked") !== "1") return;
    if (liveRefreshTimer) clearTimeout(liveRefreshTimer);
    liveRefreshTimer = setTimeout(async () => {
      const ok = await fetchAllAdminData();
      if (ok) renderAllSections();
    }, 400);
  }

  function setupRealtimeSubscription() {
    const sb = getSupabase();
    if (!sb || realtimeChannel) return;

    realtimeChannel = sb
      .channel("cmr-admin-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        scheduleLiveRefresh();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        scheduleLiveRefresh();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        scheduleLiveRefresh();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "withdrawals" }, () => {
        scheduleLiveRefresh();
      })
      .subscribe();
  }

  async function initAdmin() {
    const statusEl = document.getElementById("admin-db-status");
    const sb = getSupabase();
    if (!sb) {
      if (statusEl) { statusEl.textContent = "Config Error"; statusEl.className = "font-bold text-amber-400"; }
      return;
    }
    if (statusEl) { statusEl.textContent = "Supabase Live"; statusEl.className = "font-bold text-emerald-400"; }

    await fetchAllAdminData();
    populateCategoryDropdowns();
    renderAllSections();
    loadSupplierVault();
    setupRealtimeSubscription();
  }

  // Populate new categories into all Admin Dropdowns automatically
  function populateCategoryDropdowns() {
    const syncDrop = document.getElementById("sync-default-cat");
    const prodDrop = document.getElementById("prod-category");
    const bulkDrop = document.getElementById("bulk-cat-select");

    const categoryIcons = {
      "Winter": "🧥 Winter",
      "Men's Fashion": "👔 Men's Fashion",
      "Women's Fashion": "👗 Women's Fashion",
      "Home & Lifestyle": "🏠 Home & Lifestyle",
      "Foods": "🍃 Foods",
      "Gadgets & Electronics": "🎧 Gadgets & Electronics",
      "Kids Zone": "🧸 Kids Zone",
      "Other's": "📦 Other's"
    };

    if (syncDrop) {
      const cur = syncDrop.value;
      syncDrop.innerHTML = `<option value="ALL">✨ সব ক্যাটাগরি (Auto-Detect)</option>` +
        NEW_CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${categoryIcons[c] || c}</option>`).join("");
      if (cur) syncDrop.value = cur;
    }

    if (prodDrop) {
      const cur = prodDrop.value;
      prodDrop.innerHTML = NEW_CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${categoryIcons[c] || c}</option>`).join("");
      if (cur && NEW_CATEGORIES.includes(cur)) prodDrop.value = cur;
    }

    if (bulkDrop) {
      const cur = bulkDrop.value;
      bulkDrop.innerHTML = NEW_CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${categoryIcons[c] || c}</option>`).join("");
      if (cur && NEW_CATEGORIES.includes(cur)) bulkDrop.value = cur;
    }
  }

  function saveSupplierVault(silent = false) {
    const sId = document.getElementById("supplier-vault-select")?.value || "mohasagor";
    const data = {
      preset: document.getElementById("sync-preset")?.value,
      url: document.getElementById("sync-url")?.value,
      key1: document.getElementById("sync-key-1")?.value,
      key2: document.getElementById("sync-key-2")?.value,
      minAdminProfit: document.getElementById("sync-min-admin-profit")?.value || 100,
      commPercent: document.getElementById("sync-comm-percent")?.value,
      extraPercent: document.getElementById("sync-extra-percent")?.value,
      minFloor: document.getElementById("sync-min-profit-floor")?.value,
      defaultCat: document.getElementById("sync-default-cat")?.value,
      pageRange: document.getElementById("sync-page-range")?.value
    };
    localStorage.setItem(`cmr_supplier_${sId}`, JSON.stringify(data));
    if (!silent) window.showToast("সাপ্লায়ারের তথ্য ও প্রফিট সেটিংস সেভ হয়েছে!");
  }

  function loadSupplierVault() {
    const sId = document.getElementById("supplier-vault-select")?.value || "mohasagor";
    try {
      const saved = JSON.parse(localStorage.getItem(`cmr_supplier_${sId}`) || "{}");
      if (saved.preset && document.getElementById("sync-preset")) document.getElementById("sync-preset").value = saved.preset;
      if (saved.url && document.getElementById("sync-url")) document.getElementById("sync-url").value = saved.url;
      if (saved.key1 && document.getElementById("sync-key-1")) document.getElementById("sync-key-1").value = saved.key1;
      if (saved.key2 && document.getElementById("sync-key-2")) document.getElementById("sync-key-2").value = saved.key2;
      if (saved.minAdminProfit && document.getElementById("sync-min-admin-profit")) document.getElementById("sync-min-admin-profit").value = saved.minAdminProfit;
      if (saved.commPercent && document.getElementById("sync-comm-percent")) document.getElementById("sync-comm-percent").value = saved.commPercent;
      if (saved.extraPercent && document.getElementById("sync-extra-percent")) document.getElementById("sync-extra-percent").value = saved.extraPercent;
      if (saved.minFloor && document.getElementById("sync-min-profit-floor")) document.getElementById("sync-min-profit-floor").value = saved.minFloor;
      if (saved.defaultCat && document.getElementById("sync-default-cat")) document.getElementById("sync-default-cat").value = saved.defaultCat;
      if (saved.pageRange && document.getElementById("sync-page-range")) document.getElementById("sync-page-range").value = saved.pageRange;
    } catch (e) { console.warn(e); }
  }

  // 1. OVERVIEW
  function renderOverview() {
    const now = new Date();
    const pendingOrders = orders.filter((o) => o.status === "pending").length;
    // ফিক্স: এখন unverified এবং pending দুইটাই কাউন্ট হবে
    const pendingVerify = resellers.filter((r) => !r.verification_status || r.verification_status === "pending" || r.verification_status === "unverified").length;
    const verifiedUsers = resellers.filter((r) => r.verification_status === "verified").length;
    const pendingPayouts = withdrawals.filter((w) => w.status === "pending");
    const totalSales = orders.reduce((s, o) => s + Number(o.selling_price || 0), 0);
    const totalResellerProfit = orders.reduce((s, o) => s + Number(o.profit || 0), 0);
    const stockOutCount = products.filter((p) => Number(p.stock) <= 0).length;

    const newUsers24h = resellers.filter((r) => {
      if (!r.created_at) return false;
      return (now - new Date(r.created_at)) < (24 * 60 * 60 * 1000);
    }).length;

    const todayLogins = resellers.filter((r) => {
      if (!r.last_login) return false;
      return new Date(r.last_login).toDateString() === now.toDateString();
    }).length;

    let totalAdminNetProfit = 0;
    orders.forEach((o) => {
      if (o.status !== "cancelled") {
        const matched = products.find((p) => (o.product_id && p.id === o.product_id) || (o.product_sku && p.sku === o.product_sku));
        const wholesale = Number(o.reseller_price || 0);
        const supplierCost = matched && Number(matched.supplier_price) > 0 ? Number(matched.supplier_price) * Number(o.quantity || 1) : 0;
        const commission = matched && Number(matched.commission) > 0 ? Number(matched.commission) * Number(o.quantity || 1) : 0;
        const net = Math.max(0, wholesale - supplierCost - commission);
        totalAdminNetProfit += net;
      }
    });

    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

    setEl("stat-total-orders", orders.length);
    setEl("stat-pending-orders-sub", `${pendingOrders} টি পেন্ডিং`);
    setEl("stat-admin-net-profit", `${cfg.CURRENCY}${totalAdminNetProfit}`);
    setEl("stat-total-sales", `${cfg.CURRENCY}${totalSales}`);
    setEl("stat-reseller-profit", `${cfg.CURRENCY}${totalResellerProfit}`);
    setEl("stat-pending-payout-sub", `${cfg.CURRENCY}${pendingPayouts.reduce((s, w) => s + Number(w.amount || 0), 0)} পেন্ডিং`);
    setEl("stat-total-products", products.length);
    setEl("stat-low-stock-sub", `${stockOutCount} টি Stock Out`);

    // স্মার্ট রিসেলার অ্যানালিটিক্স (HTML-এ থাকলে অটো আপডেট হবে)
    setEl("stat-total-users", resellers.length);
    setEl("stat-verified-users", verifiedUsers);
    setEl("stat-pending-verify", pendingVerify);
    setEl("stat-new-users", newUsers24h);
    setEl("stat-today-login", todayLogins);

    // সাইডবার ব্যাজ
    setEl("badge-pending-orders", pendingOrders);
    setEl("badge-pending-verifications", pendingVerify);
    setEl("badge-pending-payouts", pendingPayouts.length);

    const verifyAlert = document.getElementById("overview-pending-verify-alert");
    if (verifyAlert) {
      if (pendingVerify > 0) {
        verifyAlert.classList.remove("hidden");
        verifyAlert.innerHTML = `<span>🛡️ <strong>${pendingVerify} জন রিসেলার</strong> ভেরিফিকেশনের অপেক্ষায়!</span><button onclick="window.switchTab('resellers')" class="px-3.5 py-1.5 rounded-xl bg-amber-400 text-black font-bold cursor-pointer">যাচাই করুন →</button>`;
      } else verifyAlert.classList.add("hidden");
    }

    const payoutAlert = document.getElementById("overview-pending-payout-alert");
    if (payoutAlert) {
      if (pendingPayouts.length > 0) {
        payoutAlert.classList.remove("hidden");
        payoutAlert.innerHTML = `<span>💳 <strong>${pendingPayouts.length}টি উইথড্র রিকোয়েস্ট</strong> জমা হয়েছে (মোট ৳${pendingPayouts.reduce((s, w) => s + Number(w.amount || 0), 0)})!</span><button onclick="window.switchTab('withdrawals')" class="px-3.5 py-1.5 rounded-xl brand-btn text-white font-bold cursor-pointer">টাকা পাঠান →</button>`;
      } else payoutAlert.classList.add("hidden");
    }

    const recentEl = document.getElementById("overview-recent-orders");
    if (recentEl) {
      recentEl.innerHTML = orders.length === 0
        ? `<div class="p-6 text-center text-slate-400">এখনো কোনো অর্ডার আসেনি।</div>`
        : orders.slice(0, 5).map((o) => `
          <div class="p-3 rounded-xl bg-white/5 border border-emerald-500/15 flex flex-wrap items-center justify-between gap-2">
            <div><span class="font-mono font-bold text-emerald-300">${escapeHtml(o.order_code)}</span> • <span class="text-white">${escapeHtml(o.product_name)}</span></div>
            <div class="flex items-center gap-3">
              <strong class="text-emerald-400">${cfg.CURRENCY}${o.selling_price}</strong>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(o.status)}">${(o.status || "pending").toUpperCase()}</span>
            </div>
          </div>
        `).join("");
    }
  }

  // 2. ORDERS PIPELINE
  function renderOrders() {
    const listEl = document.getElementById("admin-orders-list");
    if (!listEl) return;
    const q = (document.getElementById("orders-search-input")?.value || "").toLowerCase();
    const st = document.getElementById("orders-status-filter")?.value || "ALL";
    let filtered = orders.filter((o) => (st === "ALL" || o.status === st) && (!q || (o.order_code || "").toLowerCase().includes(q) || (o.customer_phone || "").includes(q) || (o.customer_name || "").toLowerCase().includes(q)));

    if (filtered.length === 0) { listEl.innerHTML = `<div class="p-8 text-center glass-panel rounded-2xl text-slate-400 text-xs">কোনো অর্ডার পাওয়া যায়নি।</div>`; return; }

    listEl.innerHTML = filtered.map((o) => {
      const cod = Number(o.selling_price || 0) + Number(o.delivery_charge || 120);
      const matched = products.find((p) => (o.product_id && p.id === o.product_id) || (o.product_sku && p.sku === o.product_sku));
      const wholesale = Number(o.reseller_price || 0);
      const supplierCost = matched && Number(matched.supplier_price) > 0 ? Number(matched.supplier_price) * Number(o.quantity || 1) : 0;

      return `
        <div class="glass-panel rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/15 pb-2.5">
            <span class="font-mono font-bold text-emerald-300">${escapeHtml(o.order_code)}</span>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(o.status)}">${(o.status || "pending").toUpperCase()}</span>
              <button onclick="window.openParcelSlip(${o.id})" class="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-emerald-500/25 text-emerald-200 cursor-pointer">🖨️ স্লিপ</button>
            </div>
          </div>
          <div class="grid sm:grid-cols-3 gap-3">
            <div>
              <span class="text-[10px] text-slate-400 block">কাস্টমার</span>
              <strong class="text-white">${escapeHtml(o.customer_name)}</strong>
              <p class="text-emerald-300">${escapeHtml(o.customer_phone)}</p>
              <p class="text-slate-400">${escapeHtml(o.customer_address)}</p>
            </div>
            <div>
              <span class="text-[10px] text-slate-400 block">পণ্য ও কেনা হিসাব</span>
              <strong class="text-white">${escapeHtml(o.product_name)} (x${o.quantity || 1})</strong>
              <p class="text-slate-300">হোলসেল রেট: ${cfg.CURRENCY}${wholesale}</p>
              ${supplierCost > 0 ? `<p class="text-amber-300">🔒 সাপ্লায়ার কেনা: ${cfg.CURRENCY}${supplierCost}</p>` : ""}
              <p class="text-emerald-400 font-bold">COD মোট: ${cfg.CURRENCY}${cod}</p>
            </div>
            <div>
              <span class="text-[10px] text-slate-400 block">প্রফিট শেয়ারিং</span>
              <p class="text-white">রিসেলার: <strong>${escapeHtml(o.reseller_name)}</strong></p>
                <div class="flex items-center gap-2 mt-1">
                  <p class="text-slate-300">${escapeHtml(o.reseller_phone)}</p>
                  <a href="https://wa.me/88${(o.reseller_phone || '').replace(/^0+/, '')}" target="_blank" class="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-bold text-[10px] hover:bg-emerald-500/40 transition">💬 WhatsApp</a>
                </div>
                <p class="text-emerald-400 font-bold mt-1">লাভ: +${cfg.CURRENCY}${o.profit}</p>
            </div>
          </div>
          <div class="flex flex-wrap justify-end gap-1.5 pt-2 border-t border-emerald-500/15">
            <button onclick="window.updateOrderStatus(${o.id}, 'confirmed')" class="px-2.5 py-1 rounded-lg bg-blue-600/30 text-blue-200 font-semibold cursor-pointer">Confirm</button>
            <button onclick="window.updateOrderStatus(${o.id}, 'shipped')" class="px-2.5 py-1 rounded-lg bg-cyan-600/30 text-cyan-200 font-semibold cursor-pointer">Ship</button>
            <button onclick="window.updateOrderStatus(${o.id}, 'delivered')" class="px-3 py-1 rounded-lg brand-btn text-white font-bold cursor-pointer">
              ✅ Delivered (ওয়ালেটে যোগ)
            </button>
            <button onclick="window.updateOrderStatus(${o.id}, 'cancelled')" class="px-2.5 py-1 rounded-lg bg-red-600/30 text-red-200 font-semibold cursor-pointer">Cancel</button>
          </div>
        </div>
      `;
    }).join("");
  }

  window.updateOrderStatus = async function (orderId, newStatus) {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("orders").update({ status: newStatus }).eq("id", orderId);
      if (error) { window.showToast(error.message, "error"); return; }
    }
    const ord = orders.find((o) => o.id === orderId);
    if (ord) ord.status = newStatus;

    if (newStatus === "delivered") {
      window.showToast(`অর্ডার Delivered হয়েছে এবং রিসেলারের ওয়ালেটে ৳${ord?.profit || 0} জমা হয়েছে!`);
    } else {
      window.showToast(`অর্ডার স্ট্যাটাস '${newStatus}' করা হয়েছে!`);
    }
    renderOverview(); renderOrders();
  };

  window.openParcelSlip = function (orderId) {
    const o = orders.find((x) => x.id === orderId);
    if (!o) return;
    document.getElementById("slip-order-code").textContent = o.order_code;
    document.getElementById("slip-customer-name").textContent = o.customer_name;
    document.getElementById("slip-customer-phone").textContent = o.customer_phone;
    document.getElementById("slip-customer-address").textContent = o.customer_address;
    document.getElementById("slip-product-name").textContent = o.product_name;
    document.getElementById("slip-qty").textContent = o.quantity || 1;
    document.getElementById("slip-area").textContent = o.delivery_area || "Standard";
    document.getElementById("slip-cod-amount").textContent = `${cfg.CURRENCY}${Number(o.selling_price || 0) + Number(o.delivery_charge || 120)}`;
    document.getElementById("slip-reseller").textContent = o.reseller_name || "CMR";
    document.getElementById("slip-date").textContent = new Date().toLocaleDateString();
    document.getElementById("slip-modal").classList.remove("hidden");
  };

  function updateBulkBar() {
    const bar = document.getElementById("bulk-actions-bar");
    const cnt = document.getElementById("bulk-selected-count");
    const selectAll = document.getElementById("prod-select-all");
    if (cnt) cnt.textContent = selectedProductIds.size;
    if (bar) bar.classList.toggle("hidden", selectedProductIds.size === 0);
    if (selectAll) {
      selectAll.checked = products.length > 0 && selectedProductIds.size === products.length;
    }
  }

  window.toggleProductStock = async function (prodId, newStock) {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("products").update({ stock: newStock }).eq("id", prodId);
      if (error) { window.showToast("স্টক আপডেট সমস্যা: " + error.message, "error"); return; }
    }
    const p = products.find((x) => x.id === prodId);
    if (p) p.stock = newStock;
    window.showToast(newStock > 0 ? "✅ In Stock করা হয়েছে!" : "❌ Stock Out করা হয়েছে!");
    renderProducts(); renderOverview();
  };

  // 3. PRODUCTS TABLE
  function renderProducts() {
    const table = document.getElementById("admin-products-table");
    if (!table) return;
    const searchQ = (document.getElementById("admin-product-search")?.value || "").toLowerCase();

    let filtered = products.filter((p) => {
      if (!searchQ) return true;
      return (p.name || "").toLowerCase().includes(searchQ) || (p.sku || "").toLowerCase().includes(searchQ) || (p.category || "").toLowerCase().includes(searchQ);
    });

    if (filtered.length === 0) {
      table.innerHTML = `<tr><td colspan="9" class="text-center py-10 text-slate-400">কোনো প্রোডাক্ট পাওয়া যায়নি।</td></tr>`;
      updateBulkBar();
      return;
    }

    table.innerHTML = filtered.map((p) => {
      const imgCnt = Array.isArray(p.images) && p.images.length > 0 ? p.images.length : 1;
      const isChecked = selectedProductIds.has(String(p.id));
      const isInStock = Number(p.stock) > 0;
      const wholesale = Number(p.reseller_price || 0);
      const supCost = Number(p.supplier_price || 0);
      const commission = Number(p.commission || 0);
      const adminNet = Math.max(0, wholesale - supCost - commission);
      const isLowProfit = supCost > 0 && adminNet < 100;

      return `
      <tr class="hover:bg-white/5 ${isChecked ? "bg-emerald-950/25" : ""}">
        <td class="p-3"><input type="checkbox" data-prod-id="${p.id}" ${isChecked ? "checked" : ""} class="prod-row-cb w-4 h-4 accent-emerald-500 cursor-pointer" /></td>
        <td class="p-3 flex items-center gap-2">
          <img src="${escapeHtml(p.image_url)}" class="w-9 h-9 rounded-lg object-contain bg-[#0a121c] p-1 shrink-0" />
          <div><span class="font-bold text-white line-clamp-1">${escapeHtml(p.name)}</span><span class="text-[10px] text-emerald-400">📷 ${imgCnt} টি ছবি</span></div>
        </td>
        <td class="p-3 font-mono text-emerald-300">${escapeHtml(p.sku || "N/A")}</td>
        <td class="p-3 text-slate-300 font-medium">${escapeHtml(p.category)}</td>
        <td class="p-3">
          <span class="font-bold text-white block">${cfg.CURRENCY}${wholesale}</span>
          ${supCost > 0 ? `<span class="text-[10px] text-slate-400 block">কেনা: ৳${supCost}</span>` : ""}
        </td>
        <td class="p-3">
          <span class="font-bold text-emerald-400 block">${cfg.CURRENCY}${p.suggested_price || Math.round(wholesale * 1.35)}</span>
          <span class="text-[10px] text-teal-300 block">কমিশন: +৳${commission}</span>
        </td>
        <td class="p-3">
          <strong class="${isLowProfit ? "text-amber-400" : "text-emerald-300"} block font-black text-sm">+${cfg.CURRENCY}${adminNet}</strong>
          ${isLowProfit ? `<span class="text-[9px] text-amber-400 font-semibold block">⚠️ &lt;১০০৳ লাভ</span>` : `<span class="text-[9px] text-slate-500 block">সুরক্ষিত</span>`}
        </td>
        <td class="p-3">
          <button type="button" onclick="window.toggleProductStock(${p.id}, ${isInStock ? 0 : 20})" class="px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition ${isInStock ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/35" : "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/35"}">
            ${isInStock ? "✅ In Stock" : "❌ Stock Out"}
          </button>
        </td>
        <td class="p-3 text-right space-x-1 whitespace-nowrap">
          <a href="/product?id=${p.id}" target="_blank" class="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">🔗 পেজ</a>
          <button onclick="window.editProduct(${p.id})" class="px-2 py-1 rounded bg-white/5 text-emerald-200 cursor-pointer">✏️</button>
          <button onclick="window.deleteProduct(${p.id})" class="px-2 py-1 rounded bg-red-950/40 text-red-300 cursor-pointer">🗑️</button>
        </td>
      </tr>
    `;
    }).join("");

    table.querySelectorAll(".prod-row-cb").forEach((cb) => {
      cb.addEventListener("change", () => {
        const idStr = cb.getAttribute("data-prod-id");
        if (cb.checked) selectedProductIds.add(idStr);
        else selectedProductIds.delete(idStr);
        updateBulkBar();
      });
    });

    updateBulkBar();
  }

  // Live Modal Profit Calculator
  function updateModalProfitDetector() {
    const box = document.getElementById("prod-profit-detector-box");
    if (!box) return;
    const supCost = Number(document.getElementById("prod-supplier-price")?.value || 0);
    const wholesale = Number(document.getElementById("prod-reseller-price")?.value || 0);
    const suggested = Number(document.getElementById("prod-suggested-price")?.value || 0);
    const comm = Number(document.getElementById("prod-commission")?.value || 0);

    const adminNet = wholesale - supCost - comm;
    const resellerExtra = Math.max(0, suggested - wholesale);
    const resellerTotal = comm + resellerExtra;

    if (adminNet < 100) {
      box.className = "p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs space-y-1";
      box.innerHTML = `
        <div class="flex justify-between font-bold">
          <span>⚠️ আপনার নিট লাভ: <strong class="text-amber-300">৳${adminNet}</strong> (টার্গেট: ৳১০০)</span>
          <span>রিসেলার মোট আয়: <strong>৳${resellerTotal}</strong></span>
        </div>
        <p class="text-[10px] text-amber-300">টিপস: নিজের লাভ অন্তত ৳১০০ রাখতে হোলসেল রেট কিছুটা বাড়ান অথবা রিসেলার কমিশন কমান।</p>
      `;
    } else {
      box.className = "p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs space-y-1";
      box.innerHTML = `
        <div class="flex justify-between font-bold">
          <span>✅ আপনার নিট লাভ: <strong class="text-emerald-300">৳${adminNet}</strong></span>
          <span>রিসেলারের মোট আয়: <strong class="text-teal-300">৳${resellerTotal}</strong></span>
        </div>
        <p class="text-[10px] text-slate-300">সাপ্লায়ার বিল ৳${supCost} ও কমিশন ৳${comm} বাদ দিয়ে ৳${adminNet} আপনার পকেটে থাকবে।</p>
      `;
    }
  }

  window.openAddProductModal = function () {
    document.getElementById("product-form").reset();
    document.getElementById("prod-id").value = "";
    document.getElementById("prod-supplier-price").value = "0";
    document.getElementById("prod-commission").value = "50";
    document.getElementById("prod-stock").value = "20";
    document.getElementById("prod-category").value = "Winter";
    const gBox = document.getElementById("prod-gallery-urls");
    if (gBox) gBox.value = "";
    document.getElementById("product-modal-title").textContent = "নতুন প্রোডাক্ট যোগ করুন";
    updateModalProfitDetector();
    document.getElementById("product-modal").classList.remove("hidden");
  };
  window.closeProductModal = () => document.getElementById("product-modal").classList.add("hidden");

  window.editProduct = function (id) {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    document.getElementById("prod-id").value = p.id;
    document.getElementById("prod-name").value = p.name;
    document.getElementById("prod-sku").value = p.sku || "";
    document.getElementById("prod-category").value = NEW_CATEGORIES.includes(p.category) ? p.category : "Other's";
    document.getElementById("prod-supplier-price").value = p.supplier_price || 0;
    document.getElementById("prod-reseller-price").value = p.reseller_price;
    document.getElementById("prod-suggested-price").value = p.suggested_price || "";
    document.getElementById("prod-commission").value = p.commission || 0;
    document.getElementById("prod-stock").value = Number(p.stock) > 0 ? "20" : "0";
    document.getElementById("prod-image-url").value = p.image_url || "";
    const gBox = document.getElementById("prod-gallery-urls");
    if (gBox) gBox.value = (Array.isArray(p.images) ? p.images : []).filter((u) => u && u !== p.image_url).join("\n");
    document.getElementById("prod-description").value = p.description || "";
    document.getElementById("prod-is-active").checked = p.is_active !== false;
    document.getElementById("product-modal-title").textContent = "প্রোডাক্ট এডিট করুন (Manual Override)";
    updateModalProfitDetector();
    document.getElementById("product-modal").classList.remove("hidden");
  };

  window.deleteProduct = async function (id) {
    if (!confirm("প্রোডাক্টটি ডিলিট করতে চান?")) return;
    const sb = getSupabase();
    if (sb) await sb.from("products").delete().eq("id", id);
    products = products.filter((p) => p.id !== id);
    selectedProductIds.delete(String(id));
    window.showToast("ডিলিট হয়েছে!");
    renderProducts(); renderOverview();
  };

  async function bulkUpdateStock(newStockVal) {
    const ids = Array.from(selectedProductIds).map(Number);
    if (ids.length === 0) return;
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("products").update({ stock: newStockVal }).in("id", ids);
      if (error) { window.showToast("স্টক আপডেট সমস্যা: " + error.message, "error"); return; }
    }
    products.forEach((p) => { if (selectedProductIds.has(String(p.id))) p.stock = newStockVal; });
    selectedProductIds.clear();
    window.showToast(`${ids.length}টি প্রোডাক্টের স্টক আপডেট হয়েছে!`);
    renderProducts(); renderOverview();
  }

  function extractProductArray(raw) {
    if (Array.isArray(raw)) return raw;
    if (raw?.data?.data && Array.isArray(raw.data.data)) return raw.data.data;
    if (raw?.data && Array.isArray(raw.data)) return raw.data;
    if (raw?.products && Array.isArray(raw.products)) return raw.products;
    if (raw?.items && Array.isArray(raw.items)) return raw.items;
    return [];
  }

  function normalizeImgUrl(u, origin) {
    if (!u || typeof u !== "string") return "";
    const clean = u.trim();
    if (!clean) return "";
    if (clean.startsWith("http")) return clean;
    return origin ? `${origin}/${clean.replace(/^\/+/, "")}` : clean;
  }

  function extractAllImages(item, origin) {
    const rawImgs = [];
    [item.image_url, item.thumbnail_img, item.thumbnail, item.product_image, item.image, item.photo].forEach((u) => {
      if (typeof u === "string") rawImgs.push(normalizeImgUrl(u, origin));
    });
    [item.images, item.product_images, item.gallery, item.more_images].forEach((arr) => {
      if (Array.isArray(arr)) {
        arr.forEach((el) => {
          const url = typeof el === "string" ? el : (el?.src || el?.url || el?.image || el?.product_image || el?.thumbnail_img || "");
          if (url) rawImgs.push(normalizeImgUrl(url, origin));
        });
      }
    });
    return [...new Set(rawImgs.filter(Boolean))];
  }

  function autoDetectCategory(name, desc) {
    const txt = (name + " " + desc).toLowerCase();
    if (/(hoodie|winter|jacket|sweater|balaclava|muffler|blazer|হুডি|শীত|জ্যাকেট|সোয়েটার)/i.test(txt)) return "Winter";
    if (/(kid|kids|baby|child|toy|toys|talking book|বাচ্চা|বেবি|খেলনা)/i.test(txt)) return "Kids Zone";
    if (/(saree|shari|kurti|three piece|abaya|burka|borkha|hijab|gown|women|লেডিস|শাড়ি|বোরকা)/i.test(txt)) return "Women's Fashion";
    if (/(food|honey|ghee|oil|tea|chia|nut|dry fruit|মসলা|মধু|ঘি)/i.test(txt)) return "Foods";
    if (/(gadget|electronic|headphone|earbud|bluetooth|neckband|ups|router|speaker|smart watch|watch|cable|charger|fan|light|ঘড়ি|হেডফোন)/i.test(txt)) return "Gadgets & Electronics";
    if (/(attar|tupi|combo|prayer|bottle|cup|dispenser|home|kitchen|lamp|wall|clock|lifestyle|আতর|টুপি)/i.test(txt)) return "Home & Lifestyle";
    if (/(panjabi|shirt|pant|gabardine|t-shirt|trouser|polo|jersey|men|পাঞ্জাবি|প্যান্ট|শার্ট|টি-শার্ট)/i.test(txt)) return "Men's Fashion";
    return "Other's";
  }

  function extractDirectPrices(item) {
    const wholesale = Number(item.price || item.customer_price || item.regular_price || 0);
    const supplierCost = Number(item.sale_price || item.reseller_price || item.cost_price || wholesale);
    return { wholesale, supplierCost };
  }

  function mapAndPriceProducts(rawArr, sourceUrl = "") {
    const commPercent = Number(document.getElementById("sync-comm-percent")?.value || 10);
    const extraPercent = Number(document.getElementById("sync-extra-percent")?.value || 25);
    const minFloor = Number(document.getElementById("sync-min-profit-floor")?.value || 50);
    const chosenCat = document.getElementById("sync-default-cat").value;
    let origin = "";
    try { if (sourceUrl) origin = new URL(sourceUrl).origin; } catch {}

    const existingSkus = new Set(products.map(p => (p.sku || "").toLowerCase()));
    const existingNames = new Set(products.map(p => (p.name || "").toLowerCase()));

    const mapped = [];

    rawArr.forEach((item, idx) => {
      let { wholesale, supplierCost } = extractDirectPrices(item);
      if (wholesale <= 0) return;

      const commission = Math.round((wholesale * commPercent) / 100);
      const calculatedExtra = Math.round((wholesale * extraPercent) / 100);
      const extraProfit = Math.max(minFloor, calculatedExtra);
      const suggested = wholesale + extraProfit;

      const allImgs = extractAllImages(item, origin);
      const name = String(item.name || item.title || item.product_name || "Imported Product");
      const sku = String(item.sku || item.product_code || item.code || "API-" + (item.id || idx + 1));
      const desc = String(item.description || item.short_description || item.details || "").replace(/<[^>]*>?/gm, "").slice(0, 600);
      const assignedCat = autoDetectCategory(name, desc);

      if (!allImgs[0]) return;
      if (chosenCat !== "ALL" && assignedCat !== chosenCat) return;
      if (existingSkus.has(sku.toLowerCase()) || existingNames.has(name.toLowerCase())) return;

      mapped.push({
        selected: true,
        sku,
        name,
        category: assignedCat,
        reseller_price: wholesale,
        supplier_price: supplierCost,
        suggested_price: suggested,
        commission: commission,
        stock: Number(item.stock ?? item.quantity ?? item.stock_quantity ?? 20),
        image_url: allImgs[0],
        images: allImgs,
        description: desc,
        is_active: true
      });
    });

    return mapped;
  }

  function renderCardBadgesHtml(p) {
    const wholesale = Number(p.reseller_price || 0);
    const supCost = Number(p.supplier_price || 0);
    const comm = Number(p.commission || 0);
    const suggested = Number(p.suggested_price || 0);

    const adminNet = wholesale - supCost - comm;
    const resExtra = Math.max(0, suggested - wholesale);
    const resTotal = comm + resExtra;
    const isLowProfit = supCost > 0 && adminNet < 100;

    return `
      <span class="font-bold px-2.5 py-1 rounded-lg text-[10px] ${
        isLowProfit ? "bg-amber-950/60 text-amber-300 border border-amber-400/50" : "bg-emerald-950/60 text-emerald-300 border border-emerald-400/40"
      }">
        ${isLowProfit ? "⚠️" : "💰"} আমার নিট লাভ: +৳${adminNet} ${isLowProfit ? "(৳১০০-এর কম!)" : ""}
      </span>
      <span class="text-teal-300 font-bold bg-black/40 px-2.5 py-1 rounded-lg border border-white/10 text-[10px]">
        🎁 রিসেলার মোট আয়: +৳${resTotal} (কমিশন ৳${comm} + বিক্রয় ৳${resExtra})
      </span>
    `;
  }

  function renderSyncPreview() {
    const area = document.getElementById("sync-preview-area");
    const list = document.getElementById("sync-preview-list");
    const summary = document.getElementById("sync-filter-summary");
    const chosenCat = document.getElementById("sync-default-cat").value;

    document.getElementById("sync-preview-count").textContent = fetchedSyncProducts.length;
    if (summary) {
      summary.textContent = `ফিল্টার: ${chosenCat === "ALL" ? "✨ সব ক্যাটাগরি" : escapeHtml(chosenCat)} • ইনপুট বক্সে সরাসরি টাইপ করে দাম ও লাভ কাস্টমাইজ করতে পারবেন`;
    }

    if (fetchedSyncProducts.length === 0) {
      area.classList.add("hidden");
      window.showToast("এই ফিল্টারে কোনো নতুন প্রোডাক্ট পাওয়া যায়নি!", "error");
      return;
    }

    area.classList.remove("hidden");
    list.innerHTML = fetchedSyncProducts.map((p, i) => `
      <div class="p-3.5 rounded-2xl bg-white/5 border border-emerald-500/20 space-y-2.5">
        <div class="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <label class="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
            <input type="checkbox" data-sync-idx="${i}" ${p.selected ? "checked" : ""} class="sync-item-cb accent-emerald-500 w-4 h-4" />
            <img src="${escapeHtml(p.image_url)}" class="w-10 h-10 rounded-lg object-contain bg-[#070b10] p-0.5 shrink-0" />
            <div class="min-w-0">
              <p class="font-bold text-white text-xs truncate">${escapeHtml(p.name)}</p>
              <p class="text-[10px] text-slate-400">SKU: ${escapeHtml(p.sku)} • [${escapeHtml(p.category)}] • 📷 ${p.images.length} ছবি</p>
            </div>
          </label>
          <span class="text-[10px] text-amber-300 font-mono bg-amber-950/40 px-2 py-0.5 rounded border border-amber-400/30 shrink-0">
            🔒 কেনা দাম: ৳${p.supplier_price}
          </span>
        </div>

        <div class="grid grid-cols-3 gap-2 text-[11px]">
          <div>
            <label class="block text-slate-400 text-[10px] mb-0.5">হোলসেল রেট (৳)</label>
            <input type="number" data-idx="${i}" data-field="reseller_price" value="${p.reseller_price}" class="sync-inline-input w-full px-2.5 py-1.5 rounded-lg bg-[#070b10] border border-emerald-500/30 text-white font-bold outline-none focus:border-emerald-400" />
          </div>
          <div>
            <label class="block text-slate-400 text-[10px] mb-0.5">কাস্টমার সেল (৳)</label>
            <input type="number" data-idx="${i}" data-field="suggested_price" value="${p.suggested_price}" class="sync-inline-input w-full px-2.5 py-1.5 rounded-lg bg-[#070b10] border border-emerald-500/30 text-emerald-300 font-bold outline-none focus:border-emerald-400" />
          </div>
          <div>
            <label class="block text-slate-400 text-[10px] mb-0.5">রিসেলার কমিশন (৳)</label>
            <input type="number" data-idx="${i}" data-field="commission" value="${p.commission}" class="sync-inline-input w-full px-2.5 py-1.5 rounded-lg bg-[#070b10] border border-emerald-500/30 text-teal-300 font-bold outline-none focus:border-emerald-400" />
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1" id="sync-badges-${i}">
          ${renderCardBadgesHtml(p)}
        </div>
      </div>
    `).join("");

    list.querySelectorAll(".sync-item-cb").forEach((cb) => {
      cb.addEventListener("change", () => { fetchedSyncProducts[cb.getAttribute("data-sync-idx")].selected = cb.checked; });
    });

    list.querySelectorAll(".sync-inline-input").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        const idx = Number(e.target.getAttribute("data-idx"));
        const field = e.target.getAttribute("data-field");
        const val = Number(e.target.value || 0);

        if (fetchedSyncProducts[idx]) {
          fetchedSyncProducts[idx][field] = val;
          const badgeBox = document.getElementById(`sync-badges-${idx}`);
          if (badgeBox) {
            badgeBox.innerHTML = renderCardBadgesHtml(fetchedSyncProducts[idx]);
          }
        }
      });
    });
  }

  async function fetchFromSupplierAPI() {
    const preset = document.getElementById("sync-preset").value;
    const url = document.getElementById("sync-url").value.trim();
    const pageRange = document.getElementById("sync-page-range").value;
    const k1 = document.getElementById("sync-key-1").value.trim();
    const k2 = document.getElementById("sync-key-2").value.trim();

    if (!url) { window.showToast("API URL দিন!", "error"); return; }
    saveSupplierVault(true);

    const btn = document.getElementById("sync-fetch-btn");
    btn.textContent = "⏳ ফেচ হচ্ছে..."; btn.disabled = true;

    try {
      let allFetchedRaw = [];
      const pagesToFetch = pageRange.includes("-")
        ? Array.from({ length: Number(pageRange.split("-")[1]) - Number(pageRange.split("-")[0]) + 1 }, (_, i) => i + Number(pageRange.split("-")[0]))
        : [Number(pageRange)];

      for (const pg of pagesToFetch) {
        let pageUrl = url;
        const sep = pageUrl.includes("?") ? "&" : "?";
        if (preset === "mohasagor") pageUrl = `${url}${sep}page=${pg}`;
        else if (preset === "woocommerce") pageUrl = `${url}${sep}page=${pg}&per_page=50`;

        const res = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: pageUrl, preset, key1: k1, key2: k2 })
        });
        if (!res.ok) continue;
        const json = await res.json();
        const arr = extractProductArray(json);
        if (arr.length > 0) allFetchedRaw.push(...arr);
      }

      fetchedSyncProducts = mapAndPriceProducts(allFetchedRaw, url);
      renderSyncPreview();
      if (fetchedSyncProducts.length > 0) {
        window.showToast(`${fetchedSyncProducts.length}টি নতুন প্রোডাক্ট প্রিভিউ লোড হয়েছে!`);
      } else {
        window.showToast("এই পেজে নতুন কোনো প্রোডাক্ট নেই (অথবা ফিল্টারের সাথে মিলেনি)।", "error");
      }
    } catch (err) {
      window.showToast("সমস্যা: " + err.message, "error");
    } finally {
      btn.textContent = "🔍 প্রোডাক্ট ফেচ করুন (Fetch Preview)"; btn.disabled = false;
    }
  }

  // 4. RESELLERS & CRM
  function renderResellers() {
    const listEl = document.getElementById("admin-resellers-list");
    if (!listEl) return;
    const filter = document.getElementById("resellers-filter")?.value || "ALL";
    const filtered = resellers.filter((r) => filter === "ALL" || (r.verification_status || "unverified") === filter);
    if (filtered.length === 0) { listEl.innerHTML = `<div class="p-8 text-center glass-panel rounded-2xl text-slate-400 text-xs">কোনো রিসেলার পাওয়া যায়নি।</div>`; return; }

    listEl.innerHTML = filtered.map((r) => {
      const st = r.verification_status || "unverified";
      const isVerified = st === "verified";
      return `
        <div class="glass-panel rounded-2xl p-4 sm:p-5 space-y-3 text-xs ${isVerified ? "border border-emerald-500/30" : ""}">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/15 pb-2.5">
            <div><strong class="text-sm text-white">${escapeHtml(r.full_name || "Unnamed")}</strong><span class="text-slate-400 ml-2">${escapeHtml(r.email || "")}</span></div>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(st)}">${st.toUpperCase()}</span>
          </div>
          <div class="grid sm:grid-cols-3 gap-3">
            <div><span class="text-[10px] text-slate-400 block">মোবাইল ও ঠিকানা</span><p class="font-bold text-emerald-300">${escapeHtml(r.phone || "N/A")}</p><p class="text-slate-300">${escapeHtml(r.address || "ঠিকানা নেই")}</p></div>
            <div><span class="text-[10px] text-slate-400 block">Facebook ও পেমেন্ট</span>${r.fb_link ? `<a href="${escapeHtml(r.fb_link)}" target="_blank" class="text-emerald-400 underline block truncate">🔗 Facebook Page</a>` : `<span class="text-slate-500">FB লিংক নেই</span>`}<p class="text-slate-300 mt-0.5">${escapeHtml(r.payment_method || "bKash")}: ${escapeHtml(r.payment_number || "N/A")}</p></div>
            <div class="flex flex-wrap items-center sm:justify-end gap-1.5">
              ${isVerified
                ? `<span class="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold">✅ Verified</span>`
                : `<button onclick="window.setResellerStatus('${r.id}', 'verified')" class="px-3 py-1.5 rounded-xl brand-btn text-white font-bold cursor-pointer">✅ Approve</button>`
              }
              <button onclick="window.setResellerStatus('${r.id}', 'rejected')" class="px-3 py-1.5 rounded-xl bg-amber-600/30 text-amber-200 font-bold cursor-pointer">❌ Reject</button>
              <button onclick="window.setResellerStatus('${r.id}', 'blocked')" class="px-3 py-1.5 rounded-xl bg-red-600/30 text-red-200 font-bold cursor-pointer">🚫 Block</button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  window.setResellerStatus = async function (resellerId, status) {
    const sb = getSupabase();
    if (sb) { const { error } = await sb.from("profiles").update({ verification_status: status }).eq("id", resellerId); if (error) { window.showToast(error.message, "error"); return; } }
    const r = resellers.find((x) => x.id === resellerId);
    if (r) r.verification_status = status;
    window.showToast(`রিসেলার স্ট্যাটাস '${status}' হয়েছে!`);
    renderOverview(); renderResellers();
  };

  // 5. WITHDRAWALS
  function renderWithdrawals() {
    const listEl = document.getElementById("admin-withdrawals-list");
    if (!listEl) return;
    if (withdrawals.length === 0) { listEl.innerHTML = `<div class="p-8 text-center glass-panel rounded-2xl text-slate-400 text-xs">কোনো পে-আউট রিকোয়েস্ট নেই।</div>`; return; }

    listEl.innerHTML = withdrawals.map((w) => {
      const matchedReseller = resellers.find((r) => r.id === w.reseller_id);
      const rName = matchedReseller?.full_name || "Reseller";
      const rEmail = matchedReseller?.email || "";

      return `
      <div class="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <div class="flex items-center gap-2">
            <strong class="text-white text-sm">${escapeHtml(w.method)}: ${escapeHtml(w.account_number)}</strong>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(w.status)}">${w.status.toUpperCase()}</span>
          </div>
          <p class="text-slate-300 mt-1">রিসেলার: <strong>${escapeHtml(rName)}</strong> (${escapeHtml(rEmail)})</p>
          <p class="text-slate-400 text-[11px]">${new Date(w.created_at).toLocaleDateString()} ${w.admin_note ? "• " + escapeHtml(w.admin_note) : ""}</p>
        </div>
        <div class="flex items-center gap-3">
          <strong class="text-xl text-emerald-400">${cfg.CURRENCY}${w.amount}</strong>
          ${w.status === "pending" ? `
            <button onclick="window.processWithdrawal(${w.id}, 'paid')" class="px-3.5 py-1.5 rounded-xl brand-btn text-white font-bold cursor-pointer">
              ✅ Approve & Pay
            </button>
            <button onclick="window.processWithdrawal(${w.id}, 'rejected')" class="px-3.5 py-1.5 rounded-xl bg-red-600/30 hover:bg-red-600/50 text-red-200 font-bold cursor-pointer">
              Reject
            </button>
          ` : ""}
        </div>
      </div>
    `;
    }).join("");
  }

  window.processWithdrawal = async function (wid, status) {
    const note = status === "paid" ? prompt("বিকাশ/নগদের TrxID লিখুন:") : prompt("বাতিল করার কারণ লিখুন:");
    if (note === null) return;
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("withdrawals").update({ status, admin_note: note }).eq("id", wid);
      if (error) { window.showToast(error.message, "error"); return; }
    }
    const w = withdrawals.find((x) => x.id === wid);
    if (w) { w.status = status; w.admin_note = note; }
    window.showToast(`উইথড্র '${status}' সম্পন্ন হয়েছে!`);
    renderOverview(); renderWithdrawals();
  };

  function bindEvents() {
    document.getElementById("admin-lock-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (document.getElementById("admin-pass-input").value === ADMIN_PASS) {
        sessionStorage.setItem("cmr_admin_unlocked", "1");
        document.getElementById("admin-lock-error").classList.add("hidden");
        checkLockState();
      } else document.getElementById("admin-lock-error").classList.remove("hidden");
    });

    document.getElementById("admin-lock-btn")?.addEventListener("click", () => {
      sessionStorage.removeItem("cmr_admin_unlocked");
      checkLockState();
    });

    document.querySelectorAll(".admin-tab-btn").forEach((btn) => btn.addEventListener("click", () => window.switchTab(btn.getAttribute("data-tab"))));
    document.getElementById("mobile-admin-toggle")?.addEventListener("click", () => document.getElementById("admin-sidebar")?.classList.toggle("hidden"));
    document.getElementById("orders-search-input")?.addEventListener("input", renderOrders);
    document.getElementById("orders-status-filter")?.addEventListener("change", renderOrders);
    document.getElementById("resellers-filter")?.addEventListener("change", renderResellers);

    document.getElementById("admin-product-search")?.addEventListener("input", renderProducts);
    document.getElementById("supplier-vault-select")?.addEventListener("change", loadSupplierVault);
    document.getElementById("save-supplier-vault-btn")?.addEventListener("click", () => saveSupplierVault(false));

    document.getElementById("prod-select-all")?.addEventListener("change", (e) => {
      if (e.target.checked) products.forEach((p) => selectedProductIds.add(String(p.id)));
      else selectedProductIds.clear();
      renderProducts();
    });

    document.getElementById("bulk-instock-btn")?.addEventListener("click", () => bulkUpdateStock(20));
    document.getElementById("bulk-stockout-btn")?.addEventListener("click", () => bulkUpdateStock(0));

    // Bulk Category Change
    document.getElementById("bulk-cat-btn")?.addEventListener("click", async () => {
      const ids = Array.from(selectedProductIds).map(Number);
      const newCat = document.getElementById("bulk-cat-select").value;
      if (ids.length === 0) return;
      const sb = getSupabase();
      if (sb) { const { error } = await sb.from("products").update({ category: newCat }).in("id", ids); if (error) { window.showToast(error.message, "error"); return; } }
      products.forEach((p) => { if (selectedProductIds.has(String(p.id))) p.category = newCat; });
      selectedProductIds.clear();
      window.showToast(`${ids.length}টি প্রোডাক্ট '${newCat}' ক্যাটাগরিতে স্থানান্তরিত হয়েছে!`);
      renderProducts();
    });

    // Bulk Selling Price Adjust
    document.getElementById("bulk-profit-adjust-btn")?.addEventListener("click", async () => {
      const ids = Array.from(selectedProductIds).map(Number);
      const adjustVal = Number(document.getElementById("bulk-profit-val").value || 0);
      if (ids.length === 0) { window.showToast("কমপক্ষে ১টি প্রোডাক্ট সিলেক্ট করুন!", "error"); return; }

      const sb = getSupabase();
      let updatedCount = 0;

      for (const id of ids) {
        const p = products.find(x => x.id === id);
        if (p) {
          const wholesale = Number(p.reseller_price || 0);
          const currentSuggested = Number(p.suggested_price || Math.round(wholesale * 1.35));
          const newSuggested = Math.max(wholesale, currentSuggested + adjustVal);

          if (sb) await sb.from("products").update({ suggested_price: newSuggested }).eq("id", id);
          p.suggested_price = newSuggested;
          updatedCount++;
        }
      }

      selectedProductIds.clear();
      window.showToast(`${updatedCount}টি প্রোডাক্টের বিক্রয়মূল্য আপডেট হয়েছে!`);
      renderProducts();
    });

    // Bulk Manual Commission Update (সিলেক্ট করে ম্যানুয়ালি কমিশন সেট)
    document.getElementById("bulk-commission-update-btn")?.addEventListener("click", async () => {
      const ids = Array.from(selectedProductIds).map(Number);
      const rawVal = document.getElementById("bulk-commission-val")?.value;
      const newComm = Number(rawVal);

      if (ids.length === 0) {
        window.showToast("প্রোডাক্ট সিলেক্ট করুন!", "error");
        return;
      }
      if (rawVal === "" || isNaN(newComm) || newComm < 0) {
        window.showToast("সঠিক কমিশন অ্যামাউন্ট লিখুন!", "error");
        return;
      }

      const sb = getSupabase();
      if (sb) {
        const { error } = await sb.from("products").update({ commission: newComm }).in("id", ids);
        if (error) {
          window.showToast("আপডেট করতে সমস্যা হয়েছে: " + error.message, "error");
          return;
        }
      }

      products.forEach((p) => {
        if (selectedProductIds.has(String(p.id))) {
          p.commission = newComm;
        }
      });

      selectedProductIds.clear();
      window.showToast(`${ids.length}টি প্রোডাক্টের কমিশন ৳${newComm} সেট হয়েছে!`);
      renderProducts();
      renderOverview();
    });

    document.getElementById("bulk-delete-btn")?.addEventListener("click", async () => {
      const ids = Array.from(selectedProductIds).map(Number);
      if (ids.length === 0) return;
      if (!confirm(`সিলেক্ট করা ${ids.length}টি প্রোডাক্ট ডিলিট করতে চান?`)) return;
      const sb = getSupabase();
      if (sb) { const { error } = await sb.from("products").delete().in("id", ids); if (error) { window.showToast(error.message, "error"); return; } }
      products = products.filter((p) => !selectedProductIds.has(String(p.id)));
      selectedProductIds.clear();
      window.showToast(`${ids.length}টি প্রোডাক্ট ডিলিট হয়েছে!`);
      renderProducts(); renderOverview();
    });

    ["prod-supplier-price", "prod-reseller-price", "prod-suggested-price", "prod-commission"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", updateModalProfitDetector);
    });

    document.getElementById("product-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const idVal = document.getElementById("prod-id").value;
      const mainImg = document.getElementById("prod-image-url").value.trim();
      const extraRaw = document.getElementById("prod-gallery-urls")?.value || "";
      const extraList = extraRaw.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      const images = [...new Set([mainImg, ...extraList].filter(Boolean))];

      const supplierCost = Number(document.getElementById("prod-supplier-price").value || 0);
      const wholesale = Number(document.getElementById("prod-reseller-price").value);
      const suggested = Number(document.getElementById("prod-suggested-price").value);
      const comm = Number(document.getElementById("prod-commission").value || 0);

      const payload = {
        name: document.getElementById("prod-name").value.trim(),
        sku: document.getElementById("prod-sku").value.trim(),
        category: document.getElementById("prod-category").value,
        supplier_price: supplierCost,
        reseller_price: wholesale,
        suggested_price: suggested,
        commission: comm,
        stock: Number(document.getElementById("prod-stock").value),
        image_url: mainImg,
        images: images,
        description: document.getElementById("prod-description").value.trim(),
        is_active: document.getElementById("prod-is-active").checked
      };

      const sb = getSupabase();
      if (sb) {
        if (idVal) {
          const { error } = await sb.from("products").update(payload).eq("id", idVal);
          if (error) { window.showToast(error.message, "error"); return; }
        } else {
          const { data, error } = await sb.from("products").insert([payload]).select();
          if (error) { window.showToast(error.message, "error"); return; }
          if (data?.[0]) payload.id = data[0].id;
        }
      }

      if (idVal) {
        const idx = products.findIndex((p) => p.id == idVal);
        if (idx !== -1) products[idx] = { ...products[idx], ...payload };
      } else products.unshift(payload);

      window.closeProductModal();
      window.showToast("প্রোডাক্ট ডাটাবেসে সফলভাবে সেভ হয়েছে!");
      renderProducts(); renderOverview();
    });

    document.getElementById("sync-preset")?.addEventListener("change", (e) => {
      const urlInput = document.getElementById("sync-url");
      if (e.target.value === "mohasagor") urlInput.value = "https://mohasagor.com/api/reseller/product";
      else if (e.target.value === "woocommerce") urlInput.value = "https://example.com/wp-json/wc/v3/products";
      else urlInput.value = "";
      saveSupplierVault(true);
    });

    ["sync-url", "sync-key-1", "sync-key-2", "sync-min-admin-profit", "sync-comm-percent", "sync-extra-percent", "sync-min-profit-floor", "sync-default-cat", "sync-page-range"].forEach((id) => {
      document.getElementById(id)?.addEventListener("change", () => saveSupplierVault(true));
    });

    document.getElementById("sync-fetch-btn")?.addEventListener("click", fetchFromSupplierAPI);
    document.getElementById("sync-select-all")?.addEventListener("change", (e) => {
      fetchedSyncProducts.forEach((p) => (p.selected = e.target.checked));
      renderSyncPreview();
    });

    document.getElementById("sync-import-btn")?.addEventListener("click", async () => {
      const toImport = fetchedSyncProducts
        .filter((p) => p.selected && p.image_url)
        .map(({ selected, ...dbFields }) => dbFields);

      if (toImport.length === 0) { window.showToast("কমপক্ষে ১টি বৈধ প্রোডাক্ট সিলেক্ট করুন!", "error"); return; }
      const sb = getSupabase();
      if (!sb) { window.showToast("Supabase কানেক্ট নেই!", "error"); return; }

      const btn = document.getElementById("sync-import-btn");
      btn.textContent = "⏳ ইমপোর্ট হচ্ছে..."; btn.disabled = true;
      const { data, error } = await sb.from("products").insert(toImport).select();
      btn.textContent = "⚡ সব প্রোডাক্ট ১-ক্লিকে লাইভ করুন"; btn.disabled = false;

      if (error) { window.showToast("ইমপোর্ট সমস্যা: " + error.message, "error"); return; }
      products = [...(data || toImport), ...products];
      window.showToast(`অভিনন্দন! ${toImport.length}টি প্রোডাক্ট আপনার কাস্টম দামে লাইভ হয়েছে!`);
      document.getElementById("sync-preview-area").classList.add("hidden");
      renderProducts(); renderOverview(); window.switchTab("products");
    });

    checkLockState();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindEvents);
  else bindEvents();
})();
