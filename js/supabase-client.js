window.getSupabaseClient = function () {
  if (window._supabaseInstance) return window._supabaseInstance;

  const cfg = window.APP_CONFIG || {};
  const isConfigured =
    cfg.SUPABASE_URL &&
    cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_ANON_KEY.includes("sb_publishable_gCPTfM_glcPpQuIB2-U2ww_u_zVy1DB");

  if (!isConfigured || typeof window.supabase === "undefined") {
    return null;
  }

  window._supabaseInstance = window.supabase.createClient(
    cfg.SUPABASE_URL,
    cfg.SUPABASE_ANON_KEY
  );
  return window._supabaseInstance;
};
