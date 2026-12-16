(function () {
  const cfg = window.APP_CONFIG || { CURRENCY: "৳" };
  let orders = [];
  let products = [];
  let withdrawals = [];
  let resellers = [];

  function escapeHtml(str) {
    if (!str) return "";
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
    const color = type === "error" ? "bg-red-950/95 border-red-500/60 text-red-100" : "bg-purple-950/95 border-purple-400/60 text-purple-100";
    toast.className = `toast-item px-4 py-3 rounded-xl border shadow-2xl text-xs font-semibold flex items-center gap-2 ${color}`;
    toast.innerHTML = `<span>${type === "error" ? "⚠️" : "✅"}</span><span>${escapeHtml(msg)}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  };

  window.switchTab = function (tabId) {
    document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId);
    });
    document.querySelectorAll(".admin-tab-content").forEach((sec) => {
      sec.classList.toggle("hidden", sec.id !== `tab-${tabId}`);
    });
  };

  function getStatusBadge(status) {
    const s = (status || "pending").toLowerCase();
    switch (s) {
      case "pending": return "bg-amber-500/20 text-amber-300 border border-amber-500/40";
      case "confirmed": return "bg-blue-500/20 text-blue-300 border border-blue-500/40";
      case "shipped": return "bg-purple-500/20 text-purple-300 border border-purple-500/40";
      case "delivered": return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
      case "cancelled": return "bg-red-500/20 text-red-300 border border-red-500/40";
      default: return "bg-slate-700 text-slate-200";
    }
  }

  function getSupabase() {
    if (window._sbAdminClient) return window._sbAdminClient;
    try {
      if (typeof window.supabase !== "undefined" && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
        window._sbAdminClient = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
        return window._sbAdminClient;
      }
    } catch (e) {
      console.warn("Admin Supabase Init Error:", e);
    }
    return null;
  }

  // Master Init
  async function initAdmin() {
    const statusEl = document.getElementById("admin-db-status");
    products = [];
    orders = [];

    const sb = getSupabase();
    if (sb) {
      if (statusEl) {
        statusEl.textContent = "Supabase Live";
        statusEl.className = "font-bold text-emerald-400";
      }

      try {
        const { data: prodData } = await sb
          .from("products")
          .select("*")
          .order("created_at", { ascending: false });
        if (prodData) products = prodData;

        const { data: ordData } = await sb
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false });
        orders = ordData || [];

        const { data: wData } = await sb
          .from("withdrawals")
          .select("*")
          .order("created_at", { ascending: false });
        withdrawals = wData || [];

        const { data: pData } = await sb
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false });
        resellers = pData || [];
      } catch (err) {
        console.warn("DB Query Error:", err);
      }
    } else {
      if (statusEl) {
        statusEl.textContent = "Config Error";
        statusEl.className = "font-bold text-amber-400";
      }
    }

    renderOverview();
    renderOrders();
    renderProducts();
    renderWithdrawals();
    renderResellers();
  }

  // Overview Dashboard
  function renderOverview() {
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => (o.status || "").toLowerCase() === "pending").length;
    const totalSales = orders.reduce((sum, o) => sum + Number(o.selling_price || 0), 0);
    const resellerProfit = orders.reduce((sum, o) => sum + Number(o.profit || 0), 0);
    const pendingPayout = withdrawals.filter((w) => (w.status || "").toLowerCase() === "pending").reduce((sum, w) => sum + Number(w.amount || 0), 0);
    const lowStock = products.filter((p) => Number(p.stock) <= 5).length;

    document.getElementById("stat-total-orders").textContent = totalOrders;
    document.getElementById("stat-pending-orders-sub").textContent = `${pendingOrders} টি অর্ডার পেন্ডিং`;
    document.getElementById("stat-total-sales").textContent = `${cfg.CURRENCY}${totalSales}`;
    document.getElementById("stat-reseller-profit").textContent = `${cfg.CURRENCY}${resellerProfit}`;
    document.getElementById("stat-pending-payout-sub").textContent = `${cfg.CURRENCY}${pendingPayout} পে-আউট পেন্ডিং`;
    document.getElementById("stat-total-products").textContent = products.length;
    document.getElementById("stat-low-stock-sub").textContent = `${lowStock} টি লো স্টক অ্যালার্ট`;

    document.getElementById("badge-pending-orders").textContent = pendingOrders;
    document.getElementById("badge-pending-payouts").textContent = withdrawals.filter((w) => (w.status || "").toLowerCase() === "pending").length;

    const recentEl = document.getElementById("overview-recent-orders");
    if (recentEl) {
      if (orders.length === 0) {
        recentEl.innerHTML = `<div class="p-6 text-center text-slate-400">এখনো কোনো অর্ডার আসেনি। আসল অর্ডার এলে এখানে দেখাবে।</div>`;
      } else {
        recentEl.innerHTML = orders.slice(0, 5).map((o) => `
          <div class="p-3 rounded-xl bg-purple-950/25 border border-purple-500/20 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-mono font-bold text-purple-300">${escapeHtml(o.order_code || "CM-ORDER")}</span>
              <span class="text-slate-400 mx-2">•</span>
              <span class="text-white font-medium">${escapeHtml(o.product_name || "Product")}</span>
            </div>
            <div class="flex items-center gap-3">
              <span class="text-emerald-400 font-bold">${cfg.CURRENCY}${o.selling_price || 0}</span>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(o.status)}">
                ${(o.status || "pending").toUpperCase()}
              </span>
            </div>
          </div>
        `).join("");
      }
    }
  }

  // Manage Orders
  function renderOrders() {
    const listEl = document.getElementById("admin-orders-list");
    if (!listEl) return;

    if (orders.length === 0) {
      listEl.innerHTML = `<div class="p-8 text-center glass-panel rounded-2xl text-slate-400">কোনো অর্ডার পাওয়া যায়নি।</div>`;
      return;
    }

    listEl.innerHTML = orders.map((o) => {
      const codTotal = Number(o.selling_price || 0) + Number(o.delivery_charge || 120);
      return `
        <div class="glass-panel rounded-2xl p-4 sm:p-5 border border-purple-500/25 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-purple-500/15 pb-2.5">
            <span class="font-mono font-bold text-sm text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-500/30">
              ${escapeHtml(o.order_code || "CM-ORDER")}
            </span>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${getStatusBadge(o.status)}">
                ${(o.status || "pending").toUpperCase()}
              </span>
              <button onclick="window.openParcelSlip(${o.id})" class="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-purple-200 border border-purple-500/30 cursor-pointer">
                🖨️ স্লিপ
              </button>
            </div>
          </div>
          <div class="grid sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span class="text-[10px] font-bold text-slate-400 block">কাস্টমার তথ্য</span>
              <p class="font-bold text-white">${escapeHtml(o.customer_name || "N/A")}</p>
              <p class="text-purple-300">${escapeHtml(o.customer_phone || "")}</p>
              <p class="text-slate-400 text-[11px]">${escapeHtml(o.customer_address || "")}</p>
            </div>
            <div>
              <span class="text-[10px] font-bold text-slate-400 block">প্রোডাক্ট ও হিসাব</span>
              <p class="font-bold text-white">${escapeHtml(o.product_name || "Product")} (x${o.quantity || 1})</p>
              <p class="text-slate-300">হোলসেল: ${cfg.CURRENCY}${o.reseller_price || 0}</p>
              <p class="text-emerald-400 font-bold">ক্যাশ কালেকশন (COD): ${cfg.CURRENCY}${codTotal}</p>
            </div>
            <div>
              <span class="text-[10px] font-bold text-slate-400 block">রিসেলার লাভ</span>
              <p class="text-purple-200 font-bold">${escapeHtml(o.reseller_name || "Direct Reseller")}</p>
              <p class="text-emerald-400 font-bold mt-1">+${cfg.CURRENCY}${o.profit || 0}</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-purple-500/15">
            <button onclick="window.updateOrderStatus(${o.id}, 'confirmed')" class="px-2.5 py-1 rounded-lg bg-blue-600/30 text-blue-200 text-xs font-semibold cursor-pointer">Confirm</button>
            <button onclick="window.updateOrderStatus(${o.id}, 'shipped')" class="px-2.5 py-1 rounded-lg bg-purple-600/30 text-purple-200 text-xs font-semibold cursor-pointer">Ship</button>
            <button onclick="window.updateOrderStatus(${o.id}, 'delivered')" class="px-2.5 py-1 rounded-lg bg-emerald-600/30 text-emerald-200 text-xs font-semibold cursor-pointer">Delivered</button>
            <button onclick="window.updateOrderStatus(${o.id}, 'cancelled')" class="px-2.5 py-1 rounded-lg bg-red-600/30 text-red-200 text-xs font-semibold cursor-pointer">Cancel</button>
          </div>
        </div>
      `;
    }).join("");
  }

  window.updateOrderStatus = async function (orderId, newStatus) {
    const sb = getSupabase();
    if (sb) {
      await sb.from("orders").update({ status: newStatus }).eq("id", orderId);
    }
    const order = orders.find((o) => o.id === orderId);
    if (order) order.status = newStatus;
    window.showToast(`অর্ডারটি '${newStatus}' করা হয়েছে!`);
    renderOverview();
    renderOrders();
  };

  window.openParcelSlip = function (orderId) {
    const o = orders.find((ord) => ord.id === orderId);
    if (!o) return;
    document.getElementById("slip-order-code").textContent = o.order_code || "CM-ORDER";
    document.getElementById("slip-customer-name").textContent = o.customer_name || "";
    document.getElementById("slip-customer-phone").textContent = o.customer_phone || "";
    document.getElementById("slip-customer-address").textContent = o.customer_address || "";
    document.getElementById("slip-product-name").textContent = o.product_name || "";
    document.getElementById("slip-qty").textContent = o.quantity || 1;
    document.getElementById("slip-area").textContent = o.delivery_area || "Standard";
    document.getElementById("slip-cod-amount").textContent = `${cfg.CURRENCY}${Number(o.selling_price || 0) + Number(o.delivery_charge || 120)}`;
    document.getElementById("slip-reseller").textContent = o.reseller_name || "Chitro Mart";
    document.getElementById("slip-date").textContent = new Date().toLocaleDateString();
    document.getElementById("slip-modal").classList.remove("hidden");
  };

  // Products Table
  function renderProducts() {
    const table = document.getElementById("admin-products-table");
    if (!table) return;

    if (products.length === 0) {
      table.innerHTML = `<tr><td colspan="8" class="text-center py-10 text-slate-400">ডাটাবেসে এখনো কোনো প্রোডাক্ট নেই। উপরে "+ নতুন প্রোডাক্ট যোগ করুন" বাটনে ক্লিক করে আসল প্রোডাক্ট যোগ করুন।</td></tr>`;
      return;
    }

    table.innerHTML = products.map((p) => `
      <tr class="hover:bg-purple-950/20 transition">
        <td class="p-3 flex items-center gap-2.5">
          <img src="${escapeHtml(p.image_url)}" class="w-9 h-9 rounded-lg object-contain bg-[#160c2e] p-1 border border-purple-500/20" />
          <span class="font-bold text-white">${escapeHtml(p.name)}</span>
        </td>
        <td class="p-3 font-mono text-purple-300">${escapeHtml(p.sku || "N/A")}</td>
        <td class="p-3 text-slate-400">${escapeHtml(p.category || "General")}</td>
        <td class="p-3 font-bold text-white">${cfg.CURRENCY}${p.reseller_price || 0}</td>
        <td class="p-3 font-bold text-emerald-400">${cfg.CURRENCY}${p.suggested_price || Math.round(Number(p.reseller_price || 0) * 1.35)}</td>
        <td class="p-3 font-semibold ${Number(p.stock) <= 5 ? "text-red-400" : "text-slate-200"}">${p.stock || 0}</td>
        <td class="p-3">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${p.is_active !== false ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"}">
            ${p.is_active !== false ? "Active" : "Draft"}
          </span>
        </td>
        <td class="p-3 text-right space-x-1">
          <button onclick="window.editProduct(${p.id})" class="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-purple-200 text-xs cursor-pointer">✏️ Edit</button>
          <button onclick="window.deleteProduct(${p.id})" class="px-2.5 py-1 rounded bg-red-950/40 hover:bg-red-900/50 text-red-300 text-xs cursor-pointer">🗑️</button>
        </td>
      </tr>
    `).join("");
  }

  window.openAddProductModal = function () {
    document.getElementById("product-form").reset();
    document.getElementById("prod-id").value = "";
    document.getElementById("product-modal-title").textContent = "নতুন প্রোডাক্ট যোগ করুন";
    document.getElementById("product-modal").classList.remove("hidden");
  };

  window.closeProductModal = function () {
    document.getElementById("product-modal").classList.add("hidden");
  };

  window.editProduct = function (prodId) {
    const p = products.find((x) => x.id === prodId);
    if (!p) return;
    document.getElementById("prod-id").value = p.id;
    document.getElementById("prod-name").value = p.name;
    document.getElementById("prod-sku").value = p.sku || "";
    document.getElementById("prod-category").value = p.category || "General";
    document.getElementById("prod-reseller-price").value = p.reseller_price;
    document.getElementById("prod-suggested-price").value = p.suggested_price || "";
    document.getElementById("prod-stock").value = p.stock || 10;
    document.getElementById("prod-image-url").value = p.image_url || "";
    document.getElementById("prod-description").value = p.description || "";
    document.getElementById("prod-is-active").checked = p.is_active !== false;
    document.getElementById("product-modal-title").textContent = "প্রোডাক্ট এডিট করুন";
    document.getElementById("product-modal").classList.remove("hidden");
  };

  window.deleteProduct = async function (prodId) {
    if (!confirm("আপনি কি নিশ্চিতভাবে এই প্রোডাক্টটি মুছে ফেলতে চান?")) return;
    const sb = getSupabase();
    if (sb) await sb.from("products").delete().eq("id", prodId);
    products = products.filter((p) => p.id !== prodId);
    window.showToast("প্রোডাক্ট মুছে ফেলা হয়েছে!");
    renderProducts();
    renderOverview();
  };

  // Add/Edit Product Directly into Supabase
  document.getElementById("product-form")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    const idVal = document.getElementById("prod-id").value;
    const payload = {
      name: document.getElementById("prod-name").value.trim(),
      sku: document.getElementById("prod-sku").value.trim(),
      category: document.getElementById("prod-category").value,
      reseller_price: Number(document.getElementById("prod-reseller-price").value),
      suggested_price: Number(document.getElementById("prod-suggested-price").value) || null,
      stock: Number(document.getElementById("prod-stock").value),
      image_url: document.getElementById("prod-image-url").value.trim(),
      description: document.getElementById("prod-description").value.trim(),
      is_active: document.getElementById("prod-is-active").checked
    };

    const sb = getSupabase();
    if (sb) {
      if (idVal) {
        const { error } = await sb.from("products").update(payload).eq("id", idVal);
        if (error) {
          window.showToast("আপডেট সমস্যা: " + error.message, "error");
          return;
        }
      } else {
        const { data, error } = await sb.from("products").insert([payload]).select();
        if (error) {
          window.showToast("ডাটাবেস সেভ সমস্যা: " + error.message, "error");
          return;
        }
        if (data && data[0]) payload.id = data[0].id;
      }
    }

    if (idVal) {
      const idx = products.findIndex((p) => p.id == idVal);
      if (idx !== -1) products[idx] = { ...products[idx], ...payload };
    } else {
      products.unshift(payload);
    }

    window.closeProductModal();
    window.showToast("প্রোডাক্ট সফলভাবে ডাটাবেসে সেভ হয়েছে!");
    renderProducts();
    renderOverview();
  });

  function renderWithdrawals() {
    const listEl = document.getElementById("admin-withdrawals-list");
    if (!listEl) return;
    listEl.innerHTML = `<div class="p-8 text-center glass-panel rounded-2xl text-slate-400">কোনো পে-আউট রিকোয়েস্ট নেই।</div>`;
  }

  function renderResellers() {
    const table = document.getElementById("admin-resellers-table");
    if (!table) return;
    table.innerHTML = `<tr><td colspan="6" class="text-center py-6 text-slate-400">কোনো রেজিস্টার্ড রিসেলার নেই।</td></tr>`;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAdmin);
  } else {
    initAdmin();
  }

  document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.switchTab(btn.getAttribute("data-tab"));
    });
  });

  document.getElementById("mobile-admin-toggle")?.addEventListener("click", () => {
    document.getElementById("admin-sidebar").classList.toggle("hidden");
  });
})();
