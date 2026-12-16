(function () {
  const cfg = window.APP_CONFIG || {
    CURRENCY: "৳",
    DELIVERY_DHAKA: 70,
    DELIVERY_OUTSIDE: 120,
    WHATSAPP_NUMBER: "8801767068529",
    SUPABASE_URL: "https://dhskoggzazqroylpugua.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_gCPTfM_glcPpQuIB2-U2ww_u_zVy1DB"
  };

  const CATEGORIES = [
    { id: "Fashion (Clothes)", label: "Fashion", icon: "👕", color: "from-emerald-600/25 to-slate-900/50" },
    { id: "Shoes & Footwear", label: "Shoes", icon: "👟", color: "from-teal-600/25 to-slate-900/50" },
    { id: "Bags & Accessories", label: "Bags", icon: "👜", color: "from-emerald-500/25 to-slate-900/50" },
    { id: "Electronics & Gadgets", label: "Gadgets", icon: "🎧", color: "from-cyan-600/25 to-slate-900/50" },
    { id: "Home & Kitchen", label: "Kitchen", icon: "🍳", color: "from-emerald-600/25 to-slate-900/50" },
    { id: "Beauty & Personal Care", label: "Beauty", icon: "💄", color: "from-teal-500/25 to-slate-900/50" },
    { id: "Sports & Fitness", label: "Sports", icon: "⚽", color: "from-emerald-600/25 to-slate-900/50" },
    { id: "More Products", label: "All Items", icon: "🎁", color: "from-emerald-500/30 to-slate-900/50" }
  ];

  // Smart BD Address Keywords
  const OUTSIDE_KEYWORDS = [
    "savar", "সাভার", "ashulia", "আশুলিয়া", "আশুলিয়া", "dhamrai", "ধামরাই",
    "keraniganj", "কেরানীগঞ্জ", "কেরানিগঞ্জ", "gazipur", "গাজীপুর", "tongi", "টঙ্গী", "টঙ্গি",
    "narayanganj", "নারায়ণগঞ্জ", "নারায়ণগঞ্জ", "নারায়নগঞ্জ", "dohar", "দোহার", "nawabganj", "নবাবগঞ্জ",
    "rupganj", "রূপগঞ্জ", "sonargaon", "সোনারগাঁও", "kaliakoir", "কালিয়াকৈর", "sreepur", "শ্রীপুর",
    "munshiganj", "মুন্সীগঞ্জ", "manikganj", "মানিকগঞ্জ", "narsingdi", "নরসিংদী",
    "chattogram", "chittagong", "চট্টগ্রাম", "sylhet", "সিলেট", "rajshahi", "রাজশাহী",
    "khulna", "খুলনা", "barishal", "barisal", "বরিশাল", "rangpur", "রংপুর",
    "mymensingh", "ময়মনসিংহ", "ময়মনসিংহ", "cumilla", "comilla", "কুমিল্লা",
    "bogura", "bogra", "বগুড়া", "বগুড়া", "jashore", "jessore", "যশোর",
    "cox", "কক্সবাজার", "feni", "ফেনী", "noakhali", "নোয়াখালী", "নোয়াখালী",
    "tangail", "টাঙ্গাইল", "dinajpur", "দিনাজপুর", "kushtia", "কুষ্টিয়া", "কুষ্টিয়া",
    "pabna", "পাবনা", "brahmanbaria", "ব্রাহ্মণবাড়িয়া", "sirajganj", "সিরাজগঞ্জ",
    "faridpur", "ফরিদপুর", "chandpur", "চাঁদপুর", "jamalpur", "জামালপুর"
  ];

  const DHAKA_CITY_KEYWORDS = [
    "dhaka", "ঢাকা", "mirpur", "মিরপুর", "uttara", "উত্তরা", "dhanmondi", "ধানমন্ডি",
    "gulshan", "গুলশান", "banani", "বনানী", "mohammadpur", "মোহাম্মদপুর", "badda", "বাড্ডা",
    "rampura", "রামপুরা", "motijheel", "মতিঝিল", "farmgate", "ফার্মগেট",
    "jatrabari", "যাত্রাবাড়ী", "যাত্রাবাড়ি", "khilgaon", "খিলগাঁও",
    "bashundhara", "basundhara", "বসুন্ধরা", "baridhara", "বারিধারা",
    "wari", "ওয়ারী", "ওয়ারী", "lalbagh", "lalbag", "লালবাগ", "shyamoli", "শ্যামলী",
    "kallyanpur", "কল্যাণপুর", "moghbazar", "মগবাজার", "malibagh", "মালিবাগ",
    "tejgaon", "তেজগাঁও", "kafrul", "কাফরুল", "cantonment", "ক্যান্টনমেন্ট",
    "shahbag", "শাহবাগ", "new market", "নিউ মার্কেট", "panthapath", "পান্থপথ",
    "adabor", "আদাবর", "hazaribagh", "হাজারীবাগ", "sutrapur", "সূত্রাপুর",
    "mugda", "মুগদা", "sabujbag", "সবুজবাগ", "paltan", "পল্টন", "ramna", "রমনা",
    "nikunja", "নিকুঞ্জ", "khilkhet", "খিলক্ষেত", "kamrangirchar", "কামরাঙ্গীরচর",
    "demra", "ডেমরা", "banasree", "বনশ্রী", "aftabnagar", "আফতাবনগর", "bosila", "বসিলা",
    "pallabi", "পল্লবী", "shewrapara", "শেওড়াপাড়া", "kazipara", "কাজীপাড়া", "agargaon", "আগারগাঁও",
    "mohakhali", "মহাখালী", "kalabagan", "কলাবাগান", "jigatala", "জিগাতলা",
    "shantinagar", "শান্তিনগর", "kakrail", "কাকরাইল", "banglamotor", "বাংলামোটর",
    "niketan", "নিকেতন", "turag", "তুরাগ", "dakshinkhan", "দক্ষিণখান", "uttarkhan", "উত্তরখান",
    "gendaria", "গেন্ডারিয়া", "chawkbazar", "চকবাজার", "kotwali", "কোতোয়ালী", "bangshal", "বংশাল"
  ];

  function detectDeliveryArea(address) {
    const txt = (address || "").toLowerCase().trim();
    if (!txt) return null;
    if (OUTSIDE_KEYWORDS.some((kw) => txt.includes(kw))) return "Outside Dhaka";
    if (DHAKA_CITY_KEYWORDS.some((kw) => txt.includes(kw))) return "Inside Dhaka";
    return "Outside Dhaka";
  }

  function applyAutoDeliveryHint(addressText) {
    const areaSelect = document.getElementById("order-delivery-area");
    const addrEl = document.getElementById("order-customer-address");
    if (!areaSelect || !addrEl) return;

    let hintEl = document.getElementById("order-auto-delivery-hint");
    if (!hintEl) {
      hintEl = document.createElement("p");
      hintEl.id = "order-auto-delivery-hint";
      hintEl.className = "text-[11px] font-semibold mt-1";
      addrEl.parentNode.appendChild(hintEl);
    }

    const detected = detectDeliveryArea(addressText);
    if (!detected) {
      hintEl.textContent = "";
      return;
    }

    areaSelect.value = detected;
    if (detected === "Inside Dhaka") {
      hintEl.textContent = `🤖 অটো ডিটেক্ট: ঢাকার ভেতরে (${cfg.CURRENCY}${cfg.DELIVERY_DHAKA})`;
      hintEl.className = "text-[11px] font-semibold mt-1 text-emerald-400";
    } else {
      hintEl.textContent = `🤖 অটো ডিটেক্ট: ঢাকার বাইরে (${cfg.CURRENCY}${cfg.DELIVERY_OUTSIDE})`;
      hintEl.className = "text-[11px] font-semibold mt-1 text-amber-300";
    }
    calculateProfit();
  }

  let allProducts = [];
  let currentCategory = "ALL";
  let currentSearch = "";
  let offersOnly = false;
  let currentSort = "featured";
  let activeOrderProduct = null;
  let currentUser = null;
  let currentProfile = null;
  let cart = JSON.parse(localStorage.getItem("cmr_cart") || "[]");

  const FALLBACK_IMG = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="#0e1520"/><text x="150" y="160" font-size="48" text-anchor="middle">🛍️</text></svg>`);

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function getSupabase() {
    if (window._sbClient) return window._sbClient;
    try {
      if (typeof window.supabase !== "undefined" && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
        window._sbClient = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
        return window._sbClient;
      }
    } catch (e) { console.warn(e); }
    return null;
  }

  window.showToast = function (message, type = "success") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    const colorClass = type === "error" ? "bg-red-950/95 border-red-500/60 text-red-100" : "bg-emerald-950/95 border-emerald-400/60 text-emerald-50";
    toast.className = `toast-item px-4 py-2.5 rounded-xl border shadow-2xl text-xs font-semibold flex items-center gap-2 ${colorClass}`;
    toast.innerHTML = `<span>${type === "error" ? "⚠️" : "✅"}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  };

  async function initAuthUI() {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data } = await sb.auth.getUser();
      if (data && data.user) {
        currentUser = data.user;
        const { data: prof } = await sb.from("profiles").select("*").eq("id", currentUser.id).maybeSingle();
        currentProfile = prof || { full_name: currentUser.user_metadata?.full_name || "Profile", phone: currentUser.user_metadata?.phone || "", verification_status: "unverified" };
        const displayName = escapeHtml((currentProfile.full_name || "Profile").split(" ")[0]);

        const navAuth = document.getElementById("nav-auth-area");
        if (navAuth) {
          navAuth.innerHTML = `
            <a href="/dashboard.html" class="px-3.5 py-1.5 sm:py-2 rounded-full brand-btn text-white text-xs font-bold flex items-center gap-1.5"><span>👤</span><span>${displayName}</span></a>
            <button type="button" onclick="window.logoutShopUser()" class="hidden sm:inline-flex px-3 py-1.5 rounded-full bg-red-950/50 hover:bg-red-900/60 border border-red-500/40 text-xs font-semibold text-red-200 cursor-pointer">Logout</button>
          `;
        }

        const mobAuth = document.getElementById("mobile-auth-area");
        if (mobAuth) {
          mobAuth.innerHTML = `
            <a href="/dashboard.html" class="flex-1 text-center py-2 rounded-xl brand-btn text-white text-xs font-bold">👤 ${displayName} (Profile)</a>
            <button type="button" onclick="window.logoutShopUser()" class="px-4 py-2 rounded-xl bg-red-950/50 border border-red-500/40 text-red-200 text-xs font-bold">Logout</button>
          `;
        }

        const mobProfLink = document.getElementById("mobile-profile-link");
        if (mobProfLink) mobProfLink.innerHTML = `<span class="text-base">👤</span><span>Profile</span>`;
      }
    } catch (err) { console.warn(err); }
  }

  window.logoutShopUser = async function () {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    window.showToast("সফলভাবে লগআউট হয়েছে!");
    setTimeout(() => window.location.reload(), 600);
  };

  function renderCategories() {
    const grid = document.getElementById("category-grid");
    const dropdown = document.getElementById("categories-dropdown-menu");

    if (grid) {
      grid.innerHTML = CATEGORIES.map((cat) => {
        const isAllBtn = cat.id === "More Products";
        const isActive = isAllBtn ? currentCategory === "ALL" : currentCategory === cat.id;
        return `
          <button type="button" data-cat="${escapeHtml(cat.id)}" class="category-card ${isActive ? "active" : ""} shrink-0 w-24 sm:w-28 lg:w-auto rounded-2xl p-3 text-center flex flex-col items-center justify-center gap-1.5 cursor-pointer">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-br ${cat.color} border border-emerald-500/25 flex items-center justify-center text-2xl">${cat.icon}</div>
            <span class="text-[11px] font-semibold text-slate-200 truncate w-full">${escapeHtml(cat.label)}</span>
          </button>
        `;
      }).join("");

      grid.querySelectorAll("[data-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cat = btn.getAttribute("data-cat");
          selectCategory(cat === "More Products" ? "ALL" : cat);
        });
      });
    }

    if (dropdown) {
      dropdown.innerHTML =
        `<button type="button" data-cat="ALL" class="w-full text-left px-4 py-2.5 text-xs hover:bg-emerald-500/20 text-emerald-300 font-bold border-b border-emerald-500/15">✨ All Categories</button>` +
        CATEGORIES.filter((c) => c.id !== "More Products").map((cat) => `
          <button type="button" data-cat="${escapeHtml(cat.id)}" class="w-full text-left px-4 py-2 text-xs hover:bg-emerald-500/20 text-slate-200 flex items-center gap-2">
            <span>${cat.icon}</span><span>${escapeHtml(cat.id)}</span>
          </button>
        `).join("");

      dropdown.querySelectorAll("[data-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectCategory(btn.getAttribute("data-cat"));
          dropdown.classList.add("hidden");
        });
      });
    }
  }

  function selectCategory(cat) {
    currentCategory = cat;
    renderCategories();
    renderProducts();
    document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  window.toggleOffersFilter = function () {
    offersOnly = !offersOnly;
    renderProducts();
    document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  async function loadProducts() {
    const sb = getSupabase();
    if (sb) {
      try {
        const { data, error } = await sb.from("products").select("*").eq("is_active", true).order("created_at", { ascending: false });
        if (!error && data) { allProducts = data; renderProducts(); return; }
      } catch (err) { console.warn(err); }
    }
    allProducts = [];
    renderProducts();
  }

  function getImgCount(p) {
    const list = [];
    if (p.image_url) list.push(p.image_url);
    if (Array.isArray(p.images)) p.images.forEach((u) => { if (u) list.push(u); });
    return new Set(list).size || 1;
  }

  function getProductProfitStats(p) {
    const wholesale = Number(p.reseller_price || 0);
    const suggested = Number(p.suggested_price || Math.round(wholesale * 1.35));
    const commission = Number(p.commission || 0);
    const commPct = wholesale > 0 ? Math.round((commission / wholesale) * 100) : 0;
    const extraProfit = Math.max(0, suggested - wholesale);
    const totalProfit = commission + extraProfit;
    return { wholesale, suggested, commission, commPct, extraProfit, totalProfit };
  }

  function renderProducts() {
    const grid = document.getElementById("products-grid");
    const countEl = document.getElementById("products-count");
    const labelEl = document.getElementById("active-category-label");
    if (!grid) return;

    let filtered = [...allProducts];
    if (currentCategory !== "ALL") filtered = filtered.filter((p) => p.category === currentCategory);
    if (offersOnly) filtered = filtered.filter((p) => getProductProfitStats(p).totalProfit > 0);
    if (currentSearch.trim() !== "") {
      const q = currentSearch.toLowerCase();
      filtered = filtered.filter((p) => (p.name && p.name.toLowerCase().includes(q)) || (p.sku && p.sku.toLowerCase().includes(q)) || (p.category && p.category.toLowerCase().includes(q)));
    }

    if (currentSort === "price-low") {
      filtered.sort((a, b) => Number(a.reseller_price) - Number(b.reseller_price));
    } else if (currentSort === "profit-high") {
      filtered.sort((a, b) => getProductProfitStats(b).totalProfit - getProductProfitStats(a).totalProfit);
    }

    if (labelEl) labelEl.textContent = currentCategory === "ALL" ? (offersOnly ? "🔥 Hot Reseller Offers" : "All Wholesale Products") : currentCategory;
    if (countEl) countEl.textContent = `${filtered.length} টি প্রোডাক্ট`;

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-14 glass-panel rounded-2xl px-4">
          <p class="text-4xl mb-2">🛍️</p>
          <h3 class="text-base sm:text-lg font-bold text-white mb-1">নতুন স্টক খুব শীঘ্রই যুক্ত হচ্ছে!</h3>
          <p class="text-xs text-slate-400 mb-4">আমাদের পাইকারি কালেকশনে সেরা পণ্য যোগ করার কাজ চলছে।</p>
          <a href="https://wa.me/${cfg.WHATSAPP_NUMBER}" target="_blank" class="px-5 py-2.5 rounded-full brand-btn text-white text-xs font-semibold inline-flex items-center gap-2"><span>💬</span><span>WhatsApp সাপোর্ট</span></a>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map((p) => {
      const { wholesale, suggested, commission, commPct, extraProfit, totalProfit } = getProductProfitStats(p);
      const inStock = Number(p.stock) > 0;
      const imgCount = getImgCount(p);
      const landingUrl = `/product?id=${p.id}`;

      return `
        <article class="product-card rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <a href="${landingUrl}" class="block relative bg-[#0a121c] h-36 sm:h-48 overflow-hidden group">
              <img src="${escapeHtml(p.image_url || FALLBACK_IMG)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-contain p-2.5 group-hover:scale-105 transition-transform duration-300" />
              <span class="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold ${inStock ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35" : "bg-red-500/20 text-red-300 border border-red-500/35"}">
                ${inStock ? "In Stock" : "Stock Out"}
              </span>
              ${imgCount > 1 ? `<span class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/75 border border-emerald-500/30 text-[9px] font-bold text-emerald-300">📷 ${imgCount}</span>` : ""}
              <span class="hidden sm:inline-block absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-mono text-emerald-300 border border-emerald-500/25">
                ${escapeHtml(p.sku || "CM-" + p.id)}
              </span>
            </a>

            <div class="p-2.5 sm:p-4">
              <p class="text-[10px] font-medium text-emerald-400 truncate">${escapeHtml(p.category || "General")}</p>
              <a href="${landingUrl}" class="block text-xs sm:text-sm font-bold text-white line-clamp-2 min-h-[2.2rem] sm:min-h-[2.5rem] mt-0.5 hover:text-emerald-300">${escapeHtml(p.name)}</a>
              
              <!-- Full Live Profit Breakdown Box -->
              <div class="mt-2 p-2 sm:p-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/25 space-y-1.5 text-[10px] sm:text-xs">
                <div class="flex items-center justify-between border-b border-emerald-500/15 pb-1">
                  <div>
                    <span class="text-[9px] text-slate-400 block">হোলসেল</span>
                    <strong class="text-xs sm:text-sm font-extrabold text-white">${cfg.CURRENCY}${wholesale}</strong>
                  </div>
                  <div class="text-right">
                    <span class="text-[9px] text-slate-400 block">বিক্রয়মূল্য</span>
                    <strong class="text-xs sm:text-sm font-extrabold text-emerald-300">${cfg.CURRENCY}${suggested}</strong>
                  </div>
                </div>
                <div class="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-300">
                  <span>🎁 কমিশন (${commPct}%):</span>
                  <strong class="text-emerald-400">+${cfg.CURRENCY}${commission}</strong>
                </div>
                <div class="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-300">
                  <span>📈 বিক্রয় লাভ:</span>
                  <strong class="text-teal-300">+${cfg.CURRENCY}${extraProfit}</strong>
                </div>
                <div class="flex items-center justify-between pt-1 border-t border-emerald-500/20 text-[11px] sm:text-xs font-extrabold text-emerald-300">
                  <span>💎 মোট লাভ:</span>
                  <span class="bg-emerald-500/20 px-1.5 py-0.5 rounded text-emerald-300 border border-emerald-400/30">${cfg.CURRENCY}${totalProfit}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="px-2.5 sm:px-4 pb-2.5 sm:pb-4 space-y-1.5">
            <div class="grid grid-cols-2 gap-1.5">
              <a href="${landingUrl}" class="py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-emerald-500/20 text-[10px] sm:text-xs text-center text-emerald-300 font-semibold">🔗 পেজ দেখুন</a>
              <button type="button" onclick="window.copyProductDetails(${p.id})" class="py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-emerald-500/20 text-[10px] sm:text-xs text-slate-200 cursor-pointer">📋 কপি</button>
            </div>
            <div class="grid grid-cols-5 gap-1.5">
              <button type="button" onclick="window.addToCart(${p.id})" class="col-span-2 py-2 rounded-xl border border-emerald-500/40 hover:bg-emerald-500/15 text-[10px] sm:text-xs font-semibold text-emerald-300 cursor-pointer">+ Cart</button>
              <button type="button" ${!inStock ? "disabled" : ""} onclick="window.openOrderModal(${p.id})" class="col-span-3 py-2 rounded-xl brand-btn text-[10px] sm:text-xs font-bold text-white cursor-pointer disabled:opacity-40">${inStock ? "Order →" : "Stock Out"}</button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  window.copyProductDetails = function (productId) {
    const p = allProducts.find((x) => x.id === productId);
    if (!p) return;
    const { suggested } = getProductProfitStats(p);
    const text = `🔥 ${p.name}\n📌 কোড: ${p.sku || p.id}\n💰 দাম: মাত্র ${suggested} টাকা\n📝 ${p.description || ""}\n🚚 ৬৪ জেলায় ক্যাশ অন ডেলিভারি!\n📩 অর্ডার করতে ইনবক্স করুন।`;
    navigator.clipboard.writeText(text).then(() => window.showToast("পোস্ট টেক্সট কপি হয়েছে!"), () => window.showToast("কপি করতে সমস্যা হয়েছে!", "error"));
  };

  function saveCart() {
    localStorage.setItem("cmr_cart", JSON.stringify(cart));
    updateCartUI();
  }

  window.addToCart = function (productId) {
    const p = allProducts.find((x) => x.id === productId);
    if (!p) return;
    const existing = cart.find((i) => i.id === productId);
    if (existing) existing.qty += 1;
    else cart.push({ id: p.id, name: p.name, reseller_price: Number(p.reseller_price), image_url: p.image_url, qty: 1 });
    saveCart();
    window.showToast("কার্টে যোগ করা হয়েছে!");
  };

  window.removeFromCart = function (productId) {
    cart = cart.filter((i) => i.id !== productId);
    saveCart();
  };

  function updateCartUI() {
    const totalCount = cart.reduce((s, i) => s + i.qty, 0);
    const totalPrice = cart.reduce((s, i) => s + i.reseller_price * i.qty, 0);
    if (document.getElementById("cart-count")) document.getElementById("cart-count").textContent = totalCount;
    if (document.getElementById("mobile-cart-count")) document.getElementById("mobile-cart-count").textContent = totalCount;
    if (document.getElementById("cart-total-wholesale")) document.getElementById("cart-total-wholesale").textContent = `${cfg.CURRENCY}${totalPrice}`;

    const itemsEl = document.getElementById("cart-items");
    if (itemsEl) {
      if (cart.length === 0) itemsEl.innerHTML = `<p class="text-center text-slate-400 text-xs py-10">আপনার কার্ট খালি রয়েছে।</p>`;
      else {
        itemsEl.innerHTML = cart.map((i) => `
          <div class="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 flex items-center gap-3">
            <img src="${escapeHtml(i.image_url || FALLBACK_IMG)}" class="w-12 h-12 rounded-lg object-contain bg-[#0a121c] p-1" />
            <div class="flex-1 min-w-0">
              <h4 class="text-xs font-bold text-white truncate">${escapeHtml(i.name)}</h4>
              <p class="text-xs text-emerald-300">${cfg.CURRENCY}${i.reseller_price} × ${i.qty}</p>
              <button onclick="window.openOrderModal(${i.id}, ${i.qty})" class="text-[11px] font-semibold text-emerald-400 hover:underline mt-0.5">অর্ডার করুন →</button>
            </div>
            <button onclick="window.removeFromCart(${i.id})" class="text-slate-400 hover:text-red-400 px-1.5">✕</button>
          </div>
        `).join("");
      }
    }
  }

  window.openOrderModal = function (productId, qty = 1) {
    const p = allProducts.find((x) => x.id === productId);
    if (!p) return;
    if (Number(p.stock) <= 0) { window.showToast("এই প্রোডাক্টটি বর্তমানে Stock Out!", "error"); return; }
    activeOrderProduct = p;
    const { wholesale, suggested } = getProductProfitStats(p);

    document.getElementById("order-product-name").textContent = p.name;
    document.getElementById("order-product-sku").textContent = `SKU: ${p.sku || "N/A"} • Wholesale: ${cfg.CURRENCY}${wholesale}`;
    document.getElementById("order-qty").value = qty;

    const sellInput = document.getElementById("order-selling-price");
    if (sellInput) {
      sellInput.value = suggested * qty;
      sellInput.readOnly = true;
      sellInput.classList.add("opacity-90", "cursor-not-allowed");
    }

    const hintEl = document.getElementById("order-auto-delivery-hint");
    if (hintEl) hintEl.textContent = "";

    if (currentProfile) {
      const rName = document.getElementById("order-reseller-name");
      const rPhone = document.getElementById("order-reseller-phone");
      if (rName && !rName.value) rName.value = currentProfile.full_name || "";
      if (rPhone && !rPhone.value) rPhone.value = currentProfile.phone || "";
    }

    if (!currentUser) window.showToast("টিপস: অর্ডার কনফার্ম করতে Login/Sign Up প্রয়োজন হবে।", "error");
    else if (currentProfile?.verification_status !== "verified") window.showToast("টিপস: অর্ডার করতে আগে আপনার Profile ভেরিফাই ও অ্যাডমিন অনুমোদন নিন!", "error");

    document.getElementById("cart-drawer")?.classList.add("translate-x-full");
    document.getElementById("cart-backdrop")?.classList.add("hidden");
    calculateProfit();
    document.getElementById("order-modal").classList.remove("hidden");
  };

  function calculateProfit() {
    if (!activeOrderProduct) return;
    const qty = Math.max(1, Number(document.getElementById("order-qty").value || 1));
    const { wholesale, suggested, commission, extraProfit } = getProductProfitStats(activeOrderProduct);

    const totalWholesale = wholesale * qty;
    const sellingPrice = suggested * qty;
    const totalComm = commission * qty;
    const totalExtra = extraProfit * qty;
    const totalProfit = totalComm + totalExtra;

    const sellInput = document.getElementById("order-selling-price");
    if (sellInput) sellInput.value = sellingPrice;

    const area = document.getElementById("order-delivery-area").value;
    const deliveryCharge = area === "Inside Dhaka" ? cfg.DELIVERY_DHAKA : cfg.DELIVERY_OUTSIDE;

    document.getElementById("calc-wholesale").textContent = `${cfg.CURRENCY}${totalWholesale}`;
    document.getElementById("calc-delivery").textContent = `${cfg.CURRENCY}${deliveryCharge}`;
    document.getElementById("calc-customer-total").textContent = `${cfg.CURRENCY}${sellingPrice + deliveryCharge}`;

    const profitEl = document.getElementById("calc-profit");
    profitEl.textContent = `${cfg.CURRENCY}${totalProfit} (কমিশন ৳${totalComm} + বিক্রয় ৳${totalExtra})`;
    profitEl.className = "text-xs sm:text-sm font-extrabold text-emerald-400";
  }

  async function handleOrderSubmit(e) {
    e.preventDefault();
    if (!activeOrderProduct) return;

    if (!currentUser) {
      window.showToast("অর্ডার করতে আগে Login বা Sign Up করুন!", "error");
      setTimeout(() => { window.location.href = "/dashboard.html"; }, 1200);
      return;
    }
    if (currentProfile?.verification_status !== "verified") {
      window.showToast("অর্ডার করার আগে আপনার Profile ভেরিফাই করে অ্যাডমিনের অনুমোদন নিন!", "error");
      setTimeout(() => { window.location.href = "/dashboard.html?verify=1"; }, 1400);
      return;
    }

    const qty = Math.max(1, Number(document.getElementById("order-qty").value || 1));
    const { wholesale, suggested, commission, extraProfit } = getProductProfitStats(activeOrderProduct);

    const totalWholesale = wholesale * qty;
    const sellingPrice = suggested * qty;
    const totalProfit = (commission + extraProfit) * qty;

    const area = document.getElementById("order-delivery-area").value;
    const deliveryCharge = area === "Inside Dhaka" ? cfg.DELIVERY_DHAKA : cfg.DELIVERY_OUTSIDE;

    const payload = {
      order_code: "CM-" + Math.floor(100000 + Math.random() * 900000),
      reseller_id: currentUser.id,
      reseller_name: document.getElementById("order-reseller-name").value.trim(),
      reseller_phone: document.getElementById("order-reseller-phone").value.trim(),
      product_id: typeof activeOrderProduct.id === "number" ? activeOrderProduct.id : null,
      product_name: activeOrderProduct.name,
      product_sku: activeOrderProduct.sku || "",
      quantity: qty,
      reseller_price: totalWholesale,
      selling_price: sellingPrice,
      delivery_charge: deliveryCharge,
      profit: totalProfit,
      customer_name: document.getElementById("order-customer-name").value.trim(),
      customer_phone: document.getElementById("order-customer-phone").value.trim(),
      customer_address: document.getElementById("order-customer-address").value.trim(),
      delivery_area: area,
      note: document.getElementById("order-note").value.trim(),
      status: "pending"
    };

    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("orders").insert([payload]);
      if (!error) {
        window.showToast(`অর্ডার ${payload.order_code} সফলভাবে জমা হয়েছে!`);
        document.getElementById("order-modal").classList.add("hidden");
        document.getElementById("order-form").reset();
        return;
      }
    }
    window.showToast("অর্ডার সাবমিট করতে সমস্যা হয়েছে!", "error");
  }

  function initShop() {
    renderCategories();
    updateCartUI();
    initAuthUI();
    loadProducts();

    document.getElementById("search-input")?.addEventListener("input", (e) => { currentSearch = e.target.value; renderProducts(); });
    document.getElementById("search-form")?.addEventListener("submit", (e) => { e.preventDefault(); document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth" }); });
    document.getElementById("mobile-search-input")?.addEventListener("input", (e) => { currentSearch = e.target.value; renderProducts(); });
    document.getElementById("mobile-search-form")?.addEventListener("submit", (e) => { e.preventDefault(); document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth" }); });

    const dropBtn = document.getElementById("categories-dropdown-btn");
    const dropMenu = document.getElementById("categories-dropdown-menu");
    dropBtn?.addEventListener("click", () => dropMenu?.classList.toggle("hidden"));
    document.addEventListener("click", (e) => {
      if (dropBtn && dropMenu && !dropBtn.contains(e.target) && !dropMenu.contains(e.target)) dropMenu.classList.add("hidden");
    });

    document.getElementById("mobile-menu-btn")?.addEventListener("click", () => document.getElementById("mobile-menu")?.classList.toggle("hidden"));
    document.getElementById("view-all-categories-btn")?.addEventListener("click", () => {
      currentCategory = "ALL"; offersOnly = false; renderCategories(); renderProducts();
      document.getElementById("products-section")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("offers-only-btn")?.addEventListener("click", window.toggleOffersFilter);
    document.getElementById("sort-select")?.addEventListener("change", (e) => { currentSort = e.target.value; renderProducts(); });

    const openCart = () => { document.getElementById("cart-drawer")?.classList.remove("translate-x-full"); document.getElementById("cart-backdrop")?.classList.remove("hidden"); };
    const closeCart = () => { document.getElementById("cart-drawer")?.classList.add("translate-x-full"); document.getElementById("cart-backdrop")?.classList.add("hidden"); };
    document.getElementById("cart-btn")?.addEventListener("click", openCart);
    document.getElementById("mobile-cart-btn")?.addEventListener("click", openCart);
    document.getElementById("close-cart-btn")?.addEventListener("click", closeCart);
    document.getElementById("cart-backdrop")?.addEventListener("click", closeCart);

    document.getElementById("close-order-modal")?.addEventListener("click", () => document.getElementById("order-modal").classList.add("hidden"));
    document.getElementById("order-qty")?.addEventListener("input", calculateProfit);
    document.getElementById("order-delivery-area")?.addEventListener("change", calculateProfit);
    document.getElementById("order-customer-address")?.addEventListener("input", (e) => applyAutoDeliveryHint(e.target.value));
    document.getElementById("order-form")?.addEventListener("submit", handleOrderSubmit);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initShop);
  else initShop();
})();
