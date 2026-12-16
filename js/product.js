(function () {
  const cfg = window.APP_CONFIG || {
    CURRENCY: "৳",
    DELIVERY_DHAKA: 70,
    DELIVERY_OUTSIDE: 120,
    SUPABASE_URL: "https://dhskoggzazqroylpugua.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_gCPTfM_glcPpQuIB2-U2ww_u_zVy1DB"
  };

  let product = null;
  let gallery = [];
  let activeImgIdx = 0;
  let currentUser = null;
  let currentProfile = null;

  // Auto Delivery Area Keywords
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

  function applyAutoDelivery(addrText) {
    const select = document.getElementById("lp-delivery-area");
    const addrInput = document.getElementById("lp-customer-address");
    if (!select || !addrInput) return;

    let hint = document.getElementById("lp-auto-delivery-hint");
    if (!hint) {
      hint = document.createElement("p");
      hint.id = "lp-auto-delivery-hint";
      hint.className = "text-[11px] font-semibold mt-1";
      addrInput.parentNode.appendChild(hint);
    }

    const detected = detectDeliveryArea(addrText);
    if (!detected) { hint.textContent = ""; return; }

    select.value = detected;
    if (detected === "Inside Dhaka") {
      hint.textContent = `🤖 অটো ডিটেক্ট: ঢাকার ভেতরে (${cfg.CURRENCY}${cfg.DELIVERY_DHAKA})`;
      hint.className = "text-[11px] font-semibold mt-1 text-emerald-400";
    } else {
      hint.textContent = `🤖 অটো ডিটেক্ট: ঢাকার বাইরে (${cfg.CURRENCY}${cfg.DELIVERY_OUTSIDE})`;
      hint.className = "text-[11px] font-semibold mt-1 text-amber-300";
    }
    calculateProfit();
  }

  const FALLBACK_IMG = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#0e1520"/><text x="200" y="210" font-size="60" text-anchor="middle">🛍️</text></svg>`);

  function escapeHtml(str) {
    if (!str) return "";
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function getSupabase() {
    if (window._lpSb) return window._lpSb;
    if (typeof window.supabase !== "undefined" && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
      window._lpSb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      return window._lpSb;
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
    setTimeout(() => toast.remove(), 3200);
  }

  function renderGallery() {
    const mainImg = document.getElementById("lp-main-img");
    const counter = document.getElementById("lp-img-counter");
    const thumbs = document.getElementById("lp-thumbs");
    const prevBtn = document.getElementById("lp-prev-img");
    const nextBtn = document.getElementById("lp-next-img");

    const imgs = gallery.length > 0 ? gallery : [FALLBACK_IMG];
    if (activeImgIdx >= imgs.length) activeImgIdx = 0;
    if (activeImgIdx < 0) activeImgIdx = imgs.length - 1;

    mainImg.src = imgs[activeImgIdx];
    mainImg.onerror = () => { mainImg.src = FALLBACK_IMG; };
    counter.textContent = `${activeImgIdx + 1} / ${imgs.length}`;

    if (imgs.length > 1) {
      prevBtn.classList.remove("hidden");
      nextBtn.classList.remove("hidden");
      thumbs.innerHTML = imgs.map((url, idx) => `
        <button type="button" data-img-idx="${idx}" class="shrink-0 w-16 h-16 rounded-xl bg-[#0a121c] p-1 border-2 ${idx === activeImgIdx ? "border-emerald-400" : "border-transparent opacity-60 hover:opacity-100"} cursor-pointer">
          <img src="${escapeHtml(url)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-contain rounded-lg" />
        </button>
      `).join("");

      thumbs.querySelectorAll("[data-img-idx]").forEach((btn) => {
        btn.addEventListener("click", () => { activeImgIdx = Number(btn.getAttribute("data-img-idx")); renderGallery(); });
      });
    } else {
      prevBtn.classList.add("hidden");
      nextBtn.classList.add("hidden");
      thumbs.innerHTML = "";
    }
  }

  // Dual-Profit Live Calculator
  function calculateProfit() {
    if (!product) return;
    const qty = Math.max(1, Number(document.getElementById("lp-qty").value || 1));
    const wholesale = Number(product.reseller_price || 0) * qty;
    const suggestedUnit = Number(product.suggested_price || Math.round(product.reseller_price * 1.35));
    const selling = suggestedUnit * qty;
    
    // 1. Commission (কমিশন)
    const unitComm = Number(product.commission || 0);
    const totalComm = unitComm * qty;

    // 2. Extra Profit (বিক্রয় লাভ)
    const totalExtra = Math.max(0, selling - wholesale);

    // Total Reseller Earnings (সর্বমোট আয়)
    const totalEarnings = totalComm + totalExtra;

    const area = document.getElementById("lp-delivery-area").value;
    const delivery = area === "Inside Dhaka" ? cfg.DELIVERY_DHAKA : cfg.DELIVERY_OUTSIDE;
    const customerTotal = selling + delivery;

    document.getElementById("lp-calc-wholesale").textContent = `${cfg.CURRENCY}${wholesale}`;
    document.getElementById("lp-calc-delivery").textContent = `${cfg.CURRENCY}${delivery}`;
    document.getElementById("lp-calc-total").textContent = `${cfg.CURRENCY}${customerTotal}`;
    document.getElementById("lp-calc-profit").textContent = `+${cfg.CURRENCY}${totalEarnings}`;
  }

  async function initAuth(sb) {
    try {
      const { data } = await sb.auth.getUser();
      if (data && data.user) {
        currentUser = data.user;
        const { data: prof } = await sb.from("profiles").select("*").eq("id", currentUser.id).maybeSingle();
        currentProfile = prof || { full_name: currentUser.user_metadata?.full_name || "Profile", phone: currentUser.user_metadata?.phone || "", verification_status: "unverified" };
        const name = escapeHtml((currentProfile.full_name || "Profile").split(" ")[0]);
        document.getElementById("lp-nav-auth").innerHTML = `<a href="/dashboard.html" class="px-3.5 py-1.5 rounded-full brand-btn text-white text-xs font-bold">👤 ${name}</a>`;
        document.getElementById("lp-reseller-name").value = currentProfile.full_name || "";
        document.getElementById("lp-reseller-phone").value = currentProfile.phone || "";
      }
    } catch (e) { console.warn(e); }
  }

  async function loadLandingPage() {
    const params = new URLSearchParams(window.location.search);
    const prodId = params.get("id");
    const sb = getSupabase();

    if (!prodId || !sb) {
      document.getElementById("lp-loading").classList.add("hidden");
      document.getElementById("lp-not-found").classList.remove("hidden");
      return;
    }

    await initAuth(sb);

    const { data, error } = await sb.from("products").select("*").eq("id", prodId).maybeSingle();
    document.getElementById("lp-loading").classList.add("hidden");

    if (error || !data) {
      document.getElementById("lp-not-found").classList.remove("hidden");
      return;
    }

    product = data;
    document.title = `${product.name} | Chitro Mart Reselling`;

    const rawList = [];
    if (product.image_url) rawList.push(product.image_url);
    if (Array.isArray(product.images)) product.images.forEach((u) => { if (u && typeof u === "string") rawList.push(u); });
    gallery = [...new Set(rawList)];

    const wholesale = Number(product.reseller_price || 0);
    const suggested = Number(product.suggested_price || Math.round(wholesale * 1.35));
    const commission = Number(product.commission || 0);
    const extraProfit = Math.max(0, suggested - wholesale);
    const totalProfit = commission + extraProfit;
    const inStock = Number(product.stock) > 0;

    document.getElementById("lp-category").textContent = product.category || "General";
    document.getElementById("lp-sku").textContent = `SKU: ${product.sku || "CM-" + product.id}`;

    const stEl = document.getElementById("lp-stock");
    stEl.textContent = inStock ? "✅ In Stock" : "❌ Stock Out";
    stEl.className = `px-2.5 py-0.5 rounded-full font-bold ${inStock ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35" : "bg-red-500/20 text-red-300 border border-red-500/35"}`;

    const submitBtn = document.getElementById("lp-submit-btn");
    if (!inStock && submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "❌ Stock Out — বর্তমানে অর্ডার নেওয়া হচ্ছে না";
      submitBtn.classList.add("opacity-50", "cursor-not-allowed");
    }

    document.getElementById("lp-title").textContent = product.name;
    document.getElementById("lp-wholesale").textContent = `${cfg.CURRENCY}${wholesale}`;
    document.getElementById("lp-suggested").textContent = `${cfg.CURRENCY}${suggested}`;
    document.getElementById("lp-commission").textContent = `+${cfg.CURRENCY}${commission}`;
    document.getElementById("lp-extra-profit").textContent = `+${cfg.CURRENCY}${extraProfit}`;
    document.getElementById("lp-total-profit").textContent = `${cfg.CURRENCY}${totalProfit}`;
    document.getElementById("lp-mobile-price").textContent = `${cfg.CURRENCY}${wholesale}`;
    document.getElementById("lp-description").textContent = product.description || "প্রিমিয়াম কোয়ালিটি পণ্য—সারাদেশের ৬৪ জেলায় দ্রুত হোম ডেলিভারি।";

    document.getElementById("lp-selling-price").value = suggested;
    calculateProfit();
    renderGallery();

    document.getElementById("lp-content").classList.remove("hidden");
  }

  document.addEventListener("DOMContentLoaded", () => {
    loadLandingPage();

    document.getElementById("lp-prev-img")?.addEventListener("click", () => { activeImgIdx--; renderGallery(); });
    document.getElementById("lp-next-img")?.addEventListener("click", () => { activeImgIdx++; renderGallery(); });

    document.getElementById("lp-qty")?.addEventListener("input", calculateProfit);
    document.getElementById("lp-delivery-area")?.addEventListener("change", calculateProfit);
    document.getElementById("lp-customer-address")?.addEventListener("input", (e) => applyAutoDelivery(e.target.value));

    document.getElementById("lp-download-all")?.addEventListener("click", async () => {
      if (gallery.length === 0) return;
      showToast(`${gallery.length}টি ছবি ডাউনলোড শুরু হচ্ছে...`);
      for (let i = 0; i < gallery.length; i++) {
        try {
          const res = await fetch(gallery[i]);
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url; a.download = `${product.sku || "product"}-${i + 1}.png`;
          document.body.appendChild(a); a.click(); a.remove();
          URL.revokeObjectURL(url);
        } catch { window.open(gallery[i], "_blank"); }
      }
    });

    document.getElementById("lp-copy-text")?.addEventListener("click", () => {
      if (!product) return;
      const suggested = Number(product.suggested_price || Math.round(product.reseller_price * 1.35));
      const text = `🔥 ${product.name}\n📌 কোড: ${product.sku || product.id}\n💰 দাম: মাত্র ${suggested} টাকা\n📝 ${product.description || ""}\n🚚 ৬৪ জেলায় ক্যাশ অন ডেলিভারি!\n📩 অর্ডার করতে ইনবক্স করুন।`;
      navigator.clipboard.writeText(text).then(() => showToast("মার্কেটিং পোস্ট কপি হয়েছে!"));
    });

    document.getElementById("lp-copy-link")?.addEventListener("click", () => {
      navigator.clipboard.writeText(window.location.href).then(() => showToast("ল্যান্ডিং পেজ লিংক কপি হয়েছে!"));
    });

    document.getElementById("lp-order-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!product) return;
      if (Number(product.stock) <= 0) { showToast("এই প্রোডাক্টটি বর্তমানে Stock Out!", "error"); return; }

      if (!currentUser) {
        showToast("অর্ডার করতে আগে Login বা Sign Up করুন!", "error");
        setTimeout(() => { window.location.href = "/dashboard.html"; }, 1200);
        return;
      }
      if (currentProfile?.verification_status !== "verified") {
        showToast("অর্ডার করার আগে প্রোফাইল ভেরিফাই করে অ্যাডমিন অনুমোদন নিন!", "error");
        setTimeout(() => { window.location.href = "/dashboard.html?verify=1"; }, 1400);
        return;
      }

      const qty = Math.max(1, Number(document.getElementById("lp-qty").value || 1));
      const wholesale = Number(product.reseller_price || 0) * qty;
      const selling = Number(document.getElementById("lp-selling-price").value || 0);
      const unitComm = Number(product.commission || 0);
      const totalProfit = (unitComm * qty) + Math.max(0, selling - wholesale);

      const area = document.getElementById("lp-delivery-area").value;
      const delivery = area === "Inside Dhaka" ? cfg.DELIVERY_DHAKA : cfg.DELIVERY_OUTSIDE;

      const payload = {
        order_code: "CM-" + Math.floor(100000 + Math.random() * 900000),
        reseller_id: currentUser.id,
        reseller_name: document.getElementById("lp-reseller-name").value.trim(),
        reseller_phone: document.getElementById("lp-reseller-phone").value.trim(),
        product_id: product.id,
        product_name: product.name,
        product_sku: product.sku || "",
        quantity: qty,
        reseller_price: wholesale,
        selling_price: selling,
        delivery_charge: delivery,
        profit: totalProfit,
        customer_name: document.getElementById("lp-customer-name").value.trim(),
        customer_phone: document.getElementById("lp-customer-phone").value.trim(),
        customer_address: document.getElementById("lp-customer-address").value.trim(),
        delivery_area: area,
        note: document.getElementById("lp-note").value.trim(),
        status: "pending"
      };

      const sb = getSupabase();
      const { error } = await sb.from("orders").insert([payload]);
      if (error) { showToast("সমস্যা: " + error.message, "error"); return; }

      showToast(`অর্ডার ${payload.order_code} সফলভাবে জমা হয়েছে!`);
      document.getElementById("lp-order-form").reset();
      const hint = document.getElementById("lp-auto-delivery-hint");
      if (hint) hint.textContent = "";
      calculateProfit();
    });
  });
})();
