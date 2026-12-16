(function () {
  const cfg = window.APP_CONFIG || {
    CURRENCY: "৳",
    SUPABASE_URL: "https://dhskoggzazqroylpugua.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_gCPTfM_glcPpQuIB2-U2ww_u_zVy1DB"
  };

  let currentUser = null;
  let userOrders = [];
  let userWithdrawals = [];
  let availableBalance = 0;

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function getSupabase() {
    if (window._dashSb) return window._dashSb;
    if (typeof window.supabase !== "undefined" && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
      window._dashSb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      return window._dashSb;
    }
    return null;
  }

  function showToast(msg, type = "success") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    const color = type === "error" ? "bg-red-950/95 border-red-500/60 text-red-100" : "bg-emerald-950/95 border-emerald-400/60 text-emerald-50";
    toast.className = `toast-item px-4 py-2.5 rounded-xl border shadow-2xl text-xs font-semibold flex items-center gap-2 ${color}`;
    toast.innerHTML = `<span>${type === "error" ? "⚠️" : "✅"}</span><span>${escapeHtml(msg)}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  function showAuthMsg(msg, isError = false) {
    const box = document.getElementById("auth-message");
    if (!box) return;
    box.className = `p-3 rounded-xl text-xs font-medium border ${isError ? "bg-red-950/60 border-red-500/40 text-red-200" : "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"}`;
    box.textContent = msg;
    box.classList.remove("hidden");
  }

  function switchDashTab(tab) {
    ["orders", "wallet", "profile"].forEach((t) => {
      document.getElementById(`dash-panel-${t}`).classList.toggle("hidden", t !== tab);
      const btn = document.getElementById(`dash-tab-${t}`);
      btn.className = t === tab
        ? "px-4 py-2.5 rounded-xl brand-btn text-white shrink-0 cursor-pointer"
        : "px-4 py-2.5 rounded-xl bg-white/5 border border-emerald-500/20 text-slate-300 shrink-0 cursor-pointer";
    });
  }

  async function checkSession() {
    const sb = getSupabase();
    if (!sb) {
      showAuthMsg("ডাটাবেস কানেকশন পাওয়া যায়নি। পেজ রিফ্রেশ দিন।", true);
      return;
    }
    const { data } = await sb.auth.getUser();
    if (data && data.user) {
      currentUser = data.user;
      document.getElementById("auth-section").classList.add("hidden");
      document.getElementById("dashboard-section").classList.remove("hidden");
      document.getElementById("dash-logout-btn").classList.remove("hidden");
      await loadDashboardData(sb);
    } else {
      document.getElementById("auth-section").classList.remove("hidden");
      document.getElementById("dashboard-section").classList.add("hidden");
      document.getElementById("dash-logout-btn").classList.add("hidden");
    }
  }

  async function loadDashboardData(sb) {
    const { data: prof } = await sb.from("profiles").select("*").eq("id", currentUser.id).maybeSingle();
    const fullName = prof?.full_name || currentUser.user_metadata?.full_name || "Reseller";
    const phone = prof?.phone || currentUser.user_metadata?.phone || "";

    document.getElementById("dash-user-name").textContent = fullName;
    document.getElementById("dash-user-email").textContent = currentUser.email;
    document.getElementById("prof-email").value = currentUser.email;
    document.getElementById("prof-name").value = fullName;
    document.getElementById("prof-phone").value = phone;
    document.getElementById("prof-method").value = prof?.payment_method || "bKash";
    document.getElementById("prof-number").value = prof?.payment_number || phone;
    document.getElementById("wd-method").value = prof?.payment_method || "bKash";
    document.getElementById("wd-number").value = prof?.payment_number || phone;

    const { data: ords } = await sb.from("orders").select("*").eq("reseller_id", currentUser.id).order("created_at", { ascending: false });
    userOrders = ords || [];

    const { data: wds } = await sb.from("withdrawals").select("*").eq("reseller_id", currentUser.id).order("created_at", { ascending: false });
    userWithdrawals = wds || [];

    const deliveredOrds = userOrders.filter((o) => o.status === "delivered");
    const totalEarned = deliveredOrds.reduce((s, o) => s + Number(o.profit || 0), 0);
    const totalWithdrawn = userWithdrawals.filter((w) => w.status !== "rejected").reduce((s, w) => s + Number(w.amount || 0), 0);
    availableBalance = Math.max(0, totalEarned - totalWithdrawn);

    document.getElementById("dash-stat-total").textContent = userOrders.length;
    document.getElementById("dash-stat-delivered").textContent = deliveredOrds.length;
    document.getElementById("dash-stat-earned").textContent = `${cfg.CURRENCY}${totalEarned}`;
    document.getElementById("dash-stat-balance").textContent = `${cfg.CURRENCY}${availableBalance}`;
    document.getElementById("wallet-available-balance").textContent = `${cfg.CURRENCY}${availableBalance}`;

    renderMyOrders();
    renderMyWithdrawals();
  }

  function renderMyOrders() {
    const el = document.getElementById("dash-orders-list");
    if (userOrders.length === 0) {
      el.innerHTML = `<div class="glass-panel rounded-2xl p-8 text-center text-slate-400">আপনি এখনো কোনো অর্ডার সাবমিট করেননি। মেইন শপ থেকে অর্ডার দিন!</div>`;
      return;
    }
    el.innerHTML = userOrders.map((o) => `
      <div class="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="font-mono font-bold text-emerald-300">${escapeHtml(o.order_code)}</span>
          <span class="text-slate-500 mx-1">•</span>
          <strong class="text-white">${escapeHtml(o.product_name)}</strong>
          <p class="text-slate-400 mt-1">কাস্টমার: ${escapeHtml(o.customer_name)} (${escapeHtml(o.customer_phone)})</p>
        </div>
        <div class="text-right">
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">${(o.status || "pending").toUpperCase()}</span>
          <p class="text-emerald-400 font-bold mt-1">লাভ: +${cfg.CURRENCY}${o.profit || 0}</p>
        </div>
      </div>
    `).join("");
  }

  function renderMyWithdrawals() {
    const el = document.getElementById("dash-withdrawals-list");
    if (userWithdrawals.length === 0) {
      el.innerHTML = `<p class="text-slate-400 py-4 text-center">কোনো উত্তোলনের তথ্য নেই।</p>`;
      return;
    }
    el.innerHTML = userWithdrawals.map((w) => `
      <div class="p-3 rounded-xl bg-white/5 border border-emerald-500/15 flex justify-between items-center">
        <div>
          <strong class="text-white">${escapeHtml(w.method)}: ${escapeHtml(w.account_number)}</strong>
          <p class="text-[11px] text-slate-400">${new Date(w.created_at).toLocaleDateString()} ${w.admin_note ? "• " + escapeHtml(w.admin_note) : ""}</p>
        </div>
        <div class="text-right">
          <strong class="text-emerald-400">${cfg.CURRENCY}${w.amount}</strong>
          <span class="block text-[10px] uppercase text-slate-300">${escapeHtml(w.status)}</span>
        </div>
      </div>
    `).join("");
  }

  function initDashboard() {
    document.getElementById("dash-tab-orders")?.addEventListener("click", () => switchDashTab("orders"));
    document.getElementById("dash-tab-wallet")?.addEventListener("click", () => switchDashTab("wallet"));
    document.getElementById("dash-tab-profile")?.addEventListener("click", () => switchDashTab("profile"));

    // Login Form Submit
    document.getElementById("login-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSupabase();
      if (!sb) { showAuthMsg("Supabase লোড হয়নি!", true); return; }

      const btn = e.target.querySelector("button[type='submit']");
      const oldText = btn.textContent;
      btn.textContent = "⏳ লগইন হচ্ছে...";
      btn.disabled = true;

      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;
      const { error } = await sb.auth.signInWithPassword({ email, password });

      btn.textContent = oldText;
      btn.disabled = false;

      if (error) {
        if (error.message.includes("Email not confirmed")) {
          showAuthMsg("আপনার ইমেইল ভেরিফাই করা হয়নি! ইমেইল চেক করুন অথবা Supabase-এ 'Confirm email' অফ করুন।", true);
        } else if (error.message.includes("Invalid login")) {
          showAuthMsg("ইমেইল বা পাসওয়ার্ড ভুল! নতুন হলে আগে উপরে 'Sign Up' ট্যাবে গিয়ে অ্যাকাউন্ট খুলুন।", true);
        } else {
          showAuthMsg(error.message, true);
        }
        return;
      }

      showToast("সফলভাবে লগইন হয়েছে!");
      checkSession();
    });

    // Sign Up Form Submit
    document.getElementById("register-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSupabase();
      if (!sb) { showAuthMsg("Supabase লোড হয়নি!", true); return; }

      const btn = e.target.querySelector("button[type='submit']");
      const oldText = btn.textContent;
      btn.textContent = "⏳ অ্যাকাউন্ট তৈরি হচ্ছে...";
      btn.disabled = true;

      const full_name = document.getElementById("reg-name").value.trim();
      const phone = document.getElementById("reg-phone").value.trim();
      const email = document.getElementById("reg-email").value.trim();
      const password = document.getElementById("reg-password").value;

      const { data, error } = await sb.auth.signUp({
        email, password, options: { data: { full_name, phone } }
      });

      btn.textContent = oldText;
      btn.disabled = false;

      if (error) {
        if (error.message.includes("already registered")) {
          showAuthMsg("এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে! 'Login' ট্যাবে গিয়ে লগইন করুন।", true);
        } else {
          showAuthMsg(error.message, true);
        }
        return;
      }

      if (data?.user) {
        await sb.from("profiles").upsert([{ id: data.user.id, full_name, phone, role: "reseller" }]);
      }

      if (data?.session) {
        showToast("অ্যাকাউন্ট তৈরি ও লগইন সফল হয়েছে!");
        checkSession();
      } else {
        showAuthMsg("অ্যাকাউন্ট তৈরি হয়েছে! তবে Supabase-এ 'Confirm email' চালু থাকায় আপনার ইমেইলে যাওয়া লিংকে ক্লিক করে ভেরিফাই করুন (অথবা Supabase-এ Confirm email Off করুন)।", false);
      }
    });

    // Logout
    document.getElementById("dash-logout-btn")?.addEventListener("click", async () => {
      const sb = getSupabase();
      if (sb) await sb.auth.signOut();
      showToast("লগআউট সফল হয়েছে!");
      checkSession();
    });

    // Profile Update
    document.getElementById("profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSupabase();
      const payload = {
        id: currentUser.id,
        full_name: document.getElementById("prof-name").value.trim(),
        phone: document.getElementById("prof-phone").value.trim(),
        payment_method: document.getElementById("prof-method").value,
        payment_number: document.getElementById("prof-number").value.trim()
      };
      const { error } = await sb.from("profiles").upsert([payload]);
      if (error) { showToast("সেভ করতে সমস্যা: " + error.message, "error"); return; }
      showToast("প্রোফাইল সফলভাবে আপডেট হয়েছে!");
      loadDashboardData(sb);
    });

    // Withdraw Request
    document.getElementById("withdraw-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const amount = Number(document.getElementById("wd-amount").value);
      if (amount > availableBalance) { showToast("আপনার ব্যালেন্স পর্যাপ্ত নয়!", "error"); return; }
      const sb = getSupabase();
      const { error } = await sb.from("withdrawals").insert([{
        reseller_id: currentUser.id,
        amount,
        method: document.getElementById("wd-method").value,
        account_number: document.getElementById("wd-number").value.trim(),
        status: "pending"
      }]);
      if (error) { showToast("সমস্যা হয়েছে: " + error.message, "error"); return; }
      showToast("উইথড্র রিকোয়েস্ট পাঠানো হয়েছে!");
      document.getElementById("withdraw-form").reset();
      loadDashboardData(sb);
    });

    checkSession();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDashboard);
  } else {
    initDashboard();
  }
})();
