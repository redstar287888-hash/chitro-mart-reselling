(function () {
  const cfg = window.APP_CONFIG || {
    CURRENCY: "৳",
    SUPABASE_URL: "https://dhskoggzazqroylpugua.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_gCPTfM_glcPpQuIB2-U2ww_u_zVy1DB"
  };

  let currentUser = null;
  let currentProfile = null;
  let userOrders = [];
  let userWithdrawals = [];
  let availableBalance = 0;

  const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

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

  window.switchDashTab = function (tab) {
    ["orders", "wallet", "profile"].forEach((t) => {
      document.getElementById(`dash-panel-${t}`).classList.toggle("hidden", t !== tab);
      const btn = document.getElementById(`dash-tab-${t}`);
      btn.className = t === tab
        ? "px-4 py-2.5 rounded-xl brand-btn text-white shrink-0 cursor-pointer"
        : "px-4 py-2.5 rounded-xl bg-white/5 border border-emerald-500/20 text-slate-300 shrink-0 cursor-pointer";
    });
  };

  function renderVerificationStatus(status) {
    const banner = document.getElementById("verify-status-banner");
    const badge = document.getElementById("dash-verify-badge");
    const submitBtn = document.getElementById("prof-submit-btn");

    if (status === "verified") {
      badge.textContent = "✅ Verified";
      badge.className = "px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
      banner.className = "rounded-2xl p-3.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 flex items-center justify-between text-xs";
      banner.innerHTML = `<span>✅ আপনার অ্যাকাউন্ট ভেরিফাইড! ডেলিভারি সম্পন্ন অর্ডারের লাভ সরাসরি ওয়ালেটে যুক্ত হবে এবং উইথড্র করতে পারবেন।</span>`;
      if (submitBtn) submitBtn.textContent = "💾 প্রোফাইল তথ্য আপডেট করুন";
    } else if (status === "pending") {
      badge.textContent = "⏳ Pending Approval";
      badge.className = "px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40";
      banner.className = "rounded-2xl p-4 bg-amber-950/40 border border-amber-500/40 text-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs";
      banner.innerHTML = `<span>⏳ আপনার ভেরিফিকেশন রিকোয়েস্ট জমা হয়েছে। অ্যাডমিন অনুমোদন করলেই অর্ডার ও উইথড্র সক্রিয় হবে।</span><button onclick="window.switchDashTab('profile')" class="px-3 py-1.5 rounded-lg bg-amber-500 text-black font-bold">তথ্য দেখুন</button>`;
      if (submitBtn) submitBtn.textContent = "⏳ পুনরায় আপডেট করুন (Pending)";
    } else if (status === "blocked" || status === "rejected") {
      badge.textContent = "❌ " + status.toUpperCase();
      badge.className = "px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40";
      banner.className = "rounded-2xl p-4 bg-red-950/40 border border-red-500/40 text-red-200 flex flex-wrap items-center justify-between gap-2 text-xs";
      banner.innerHTML = `<span>❌ আপনার ভেরিফিকেশন বাতিল/ব্লক করা হয়েছে। সঠিক তথ্য দিয়ে পুনরায় আবেদন করুন।</span><button onclick="window.switchDashTab('profile')" class="px-3 py-1.5 rounded-lg bg-red-500 text-white font-bold">সংশোধন করুন</button>`;
      if (submitBtn) submitBtn.textContent = "📩 পুনরায় ভেরিফিকেশন পাঠান";
    } else {
      badge.textContent = "⚠️ Unverified";
      badge.className = "px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40";
      banner.className = "rounded-2xl p-4 bg-red-950/40 border border-red-500/40 text-red-100 flex flex-wrap items-center justify-between gap-3 text-xs";
      banner.innerHTML = `<span>⚠️ <strong>প্রোফাইল ভেরিফাই করুন!</strong> ভেরিফিকেশন ও অ্যাডমিন অনুমোদন ছাড়া অর্ডার বা টাকা উইথড্র করা যাবে না।</span><button onclick="window.switchDashTab('profile')" class="px-4 py-2 rounded-xl brand-btn text-white font-bold cursor-pointer">এখনই ভেরিফাই করুন →</button>`;
      if (submitBtn) submitBtn.textContent = "📩 ভেরিফিকেশনের জন্য সাবমিট করুন";
    }
  }

  async function checkSession() {
    const sb = getSupabase();
    if (!sb) { showAuthMsg("ডাটাবেস কানেকশন পাওয়া যায়নি।", true); return; }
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

  // Live Wallet & Order Balance Engine
  async function loadDashboardData(sb) {
    const { data: prof } = await sb.from("profiles").select("*").eq("id", currentUser.id).maybeSingle();
    currentProfile = prof || {};
    const fullName = currentProfile.full_name || currentUser.user_metadata?.full_name || "Reseller";
    const phone = currentProfile.phone || currentUser.user_metadata?.phone || "";
    const status = currentProfile.verification_status || "unverified";

    document.getElementById("dash-user-name").textContent = fullName;
    document.getElementById("dash-user-email").textContent = currentUser.email;
    document.getElementById("prof-email").value = currentUser.email;
    document.getElementById("prof-name").value = fullName;
    document.getElementById("prof-phone").value = phone;
    document.getElementById("prof-fb").value = currentProfile.fb_link || "";
    document.getElementById("prof-address").value = currentProfile.address || "";
    document.getElementById("prof-nid").value = currentProfile.nid_number || "";
    document.getElementById("prof-method").value = currentProfile.payment_method || "bKash";
    document.getElementById("prof-number").value = currentProfile.payment_number || phone;
    document.getElementById("wd-method").value = currentProfile.payment_method || "bKash";
    document.getElementById("wd-number").value = currentProfile.payment_number || phone;

    renderVerificationStatus(status);

    if (status === "unverified" && window.location.search.includes("verify=1")) {
      window.switchDashTab("profile");
    }

    const { data: ords } = await sb.from("orders").select("*").eq("reseller_id", currentUser.id).order("created_at", { ascending: false });
    userOrders = ords || [];

    const { data: wds } = await sb.from("withdrawals").select("*").eq("reseller_id", currentUser.id).order("created_at", { ascending: false });
    userWithdrawals = wds || [];

    // Real-time Wallet Calculation:
    // Only 'delivered' orders add profit to wallet!
    const deliveredOrds = userOrders.filter((o) => o.status === "delivered");
    const totalEarned = deliveredOrds.reduce((s, o) => s + Number(o.profit || 0), 0);

    // Any withdrawal request that is pending or paid deducts from available balance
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
      el.innerHTML = `<div class="glass-panel rounded-2xl p-8 text-center text-slate-400">আপনি এখনো কোনো অর্ডার সাবমিট করেননি। মেইন শপ থেকে প্রোডাক্ট নিয়ে মার্কেটিং শুরু করুন!</div>`;
      return;
    }
    el.innerHTML = userOrders.map((o) => {
      const isDelivered = o.status === "delivered";
      return `
      <div class="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <span class="font-mono font-bold text-emerald-300">${escapeHtml(o.order_code)}</span>
          <span class="text-slate-500 mx-1">•</span>
          <strong class="text-white">${escapeHtml(o.product_name)}</strong>
          <p class="text-slate-400 mt-1">কাস্টমার: ${escapeHtml(o.customer_name)} (${escapeHtml(o.customer_phone)})</p>
        </div>
        <div class="text-right">
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
            isDelivered ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
          }">
            ${(o.status || "pending").toUpperCase()}
          </span>
          <p class="font-bold mt-1 ${isDelivered ? "text-emerald-400" : "text-slate-300"}">
            ${isDelivered ? "✅ ওয়ালেটে যোগ: +" : "⏳ সম্ভাব্য লাভ: +"}${cfg.CURRENCY}${o.profit || 0}
          </p>
        </div>
      </div>
    `;
    }).join("");
  }

  function renderMyWithdrawals() {
    const el = document.getElementById("dash-withdrawals-list");
    if (userWithdrawals.length === 0) {
      el.innerHTML = `<p class="text-slate-400 py-4 text-center">কোনো উত্তোলনের রেকর্ড নেই।</p>`;
      return;
    }
    el.innerHTML = userWithdrawals.map((w) => {
      const isPaid = w.status === "paid";
      const isPending = w.status === "pending";
      return `
      <div class="p-3 rounded-xl bg-white/5 border border-emerald-500/15 flex justify-between items-center text-xs">
        <div>
          <div class="flex items-center gap-2">
            <strong class="text-white">${escapeHtml(w.method)}: ${escapeHtml(w.account_number)}</strong>
            <span class="px-2 py-0.5 rounded-full text-[9px] font-bold ${
              isPaid ? "bg-emerald-500/20 text-emerald-300" : (isPending ? "bg-amber-500/20 text-amber-300" : "bg-red-500/20 text-red-300")
            }">
              ${escapeHtml(w.status).toUpperCase()}
            </span>
          </div>
          <p class="text-[11px] text-slate-400 mt-0.5">${new Date(w.created_at).toLocaleDateString()} ${w.admin_note ? "• " + escapeHtml(w.admin_note) : ""}</p>
        </div>
        <div class="text-right">
          <strong class="text-emerald-400 text-sm">${cfg.CURRENCY}${w.amount}</strong>
        </div>
      </div>
    `;
    }).join("");
  }

  function initDashboard() {
    document.getElementById("dash-tab-orders")?.addEventListener("click", () => window.switchDashTab("orders"));
    document.getElementById("dash-tab-wallet")?.addEventListener("click", () => window.switchDashTab("wallet"));
    document.getElementById("dash-tab-profile")?.addEventListener("click", () => window.switchDashTab("profile"));

    document.getElementById("login-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSupabase();
      const btn = e.target.querySelector("button[type='submit']");
      btn.textContent = "⏳ লগইন হচ্ছে..."; btn.disabled = true;

      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;
      const { error } = await sb.auth.signInWithPassword({ email, password });

      btn.textContent = "🔐 Login করুন"; btn.disabled = false;
      if (error) {
        showAuthMsg(error.message.includes("Email not confirmed")
          ? "ইমেইল ভেরিফাই করা হয়নি (Supabase-এ Confirm email Off করুন)।"
          : "ইমেইল বা পাসওয়ার্ড ভুল! নতুন হলে Sign Up করুন।", true);
        return;
      }
      showToast("সফলভাবে লগইন হয়েছে!");
      checkSession();
    });

    document.getElementById("register-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const full_name = document.getElementById("reg-name").value.trim();
      const phone = document.getElementById("reg-phone").value.trim();
      const email = document.getElementById("reg-email").value.trim();
      const password = document.getElementById("reg-password").value;

      if (!BD_PHONE_REGEX.test(phone)) {
        showAuthMsg("সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।", true);
        return;
      }

      const sb = getSupabase();
      const btn = e.target.querySelector("button[type='submit']");
      btn.textContent = "⏳ অ্যাকাউন্ট খোলা হচ্ছে..."; btn.disabled = true;

      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name, phone } } });

      btn.textContent = "🚀 Sign Up (অ্যাকাউন্ট খুলুন)"; btn.disabled = false;
      if (error) { showAuthMsg(error.message, true); return; }

      if (data?.user) {
        await sb.from("profiles").upsert([{ id: data.user.id, email, full_name, phone, role: "reseller", verification_status: "unverified" }]);
      }

      if (data?.session) {
        showToast("অ্যাকাউন্ট খোলা হয়েছে! এবার প্রোফাইল ভেরিফাই করুন।");
        await checkSession();
        window.switchDashTab("profile");
      } else {
        showAuthMsg("অ্যাকাউন্ট খোলা হয়েছে! Supabase-এ 'Confirm email' Off করে লগইন করুন।", false);
      }
    });

    document.getElementById("dash-logout-btn")?.addEventListener("click", async () => {
      const sb = getSupabase();
      if (sb) await sb.auth.signOut();
      showToast("লগআউট সফল হয়েছে!");
      checkSession();
    });

    document.getElementById("profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = document.getElementById("prof-phone").value.trim();
      const payNum = document.getElementById("prof-number").value.trim();

      if (!BD_PHONE_REGEX.test(phone) || !BD_PHONE_REGEX.test(payNum)) {
        showToast("সঠিক ১১ ডিজিটের মোবাইল ও পেমেন্ট নম্বর দিন!", "error");
        return;
      }

      const nextStatus = currentProfile?.verification_status === "verified" ? "verified" : "pending";
      const sb = getSupabase();
      const payload = {
        id: currentUser.id,
        email: currentUser.email,
        full_name: document.getElementById("prof-name").value.trim(),
        phone: phone,
        fb_link: document.getElementById("prof-fb").value.trim(),
        address: document.getElementById("prof-address").value.trim(),
        nid_number: document.getElementById("prof-nid").value.trim(),
        payment_method: document.getElementById("prof-method").value,
        payment_number: payNum,
        verification_status: nextStatus
      };

      const { error } = await sb.from("profiles").upsert([payload]);
      if (error) { showToast("সেভ করতে সমস্যা: " + error.message, "error"); return; }

      showToast(nextStatus === "verified" ? "প্রোফাইল আপডেট হয়েছে!" : "ভেরিফিকেশন রিকোয়েস্ট পাঠানো হয়েছে! অ্যাডমিন অনুমোদনের অপেক্ষা করুন।");
      loadDashboardData(sb);
    });

    // Submit Withdrawal Request
    document.getElementById("withdraw-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (currentProfile?.verification_status !== "verified") {
        showToast("টাকা উত্তোলনের আগে আপনার প্রোফাইল ভেরিফাই করে অ্যাডমিনের অনুমোদন নিন!", "error");
        window.switchDashTab("profile");
        return;
      }

      const amount = Number(document.getElementById("wd-amount").value);
      if (amount < 50) {
        showToast("সর্বনিম্ন উত্তোলনের পরিমাণ ৫০ টাকা!", "error");
        return;
      }
      if (amount > availableBalance) {
        showToast(`আপনার বর্তমান উইথড্রযোগ্য ব্যালেন্স ${cfg.CURRENCY}${availableBalance}! পর্যাপ্ত ব্যালেন্স নেই।`, "error");
        return;
      }

      const payNumber = document.getElementById("wd-number").value.trim();
      if (!BD_PHONE_REGEX.test(payNumber)) {
        showToast("সঠিক ১১ ডিজিটের বিকাশ/নগদ নম্বর দিন!", "error");
        return;
      }

      const sb = getSupabase();
      const { error } = await sb.from("withdrawals").insert([{
        reseller_id: currentUser.id,
        amount,
        method: document.getElementById("wd-method").value,
        account_number: payNumber,
        status: "pending"
      }]);

      if (error) { showToast("উইথড্র রিকোয়েস্ট ব্যর্থ: " + error.message, "error"); return; }

      showToast("উইথড্র রিকোয়েস্ট পাঠানো হয়েছে! অ্যাডমিন যাচাই করে পেমেন্ট পাঠিয়ে দেবে।");
      document.getElementById("withdraw-form").reset();
      loadDashboardData(sb);
    });

    checkSession();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initDashboard);
  else initDashboard();
})();
