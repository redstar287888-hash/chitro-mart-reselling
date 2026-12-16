export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const { url, preset, key1, key2 } = body;

    if (!url) {
      return new Response(JSON.stringify({ error: "API URL missing" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    let targetUrl = url;
    const headers = {
      "Accept": "application/json",
      "User-Agent": "ChitroMart-Reselling/1.0"
    };

    if (preset === "mohasagor") {
      if (key1) headers["api-key"] = key1;
      if (key2) headers["secret-key"] = key2;
    } else if (preset === "woocommerce") {
      const sep = targetUrl.includes("?") ? "&" : "?";
      targetUrl = `${targetUrl}${sep}consumer_key=${encodeURIComponent(key1 || "")}&consumer_secret=${encodeURIComponent(key2 || "")}&per_page=50`;
    } else if (key1) {
      headers["Authorization"] = key1.startsWith("Bearer ") ? key1 : `Bearer ${key1}`;
      headers["api-key"] = key1;
    }

    const upstream = await fetch(targetUrl, { method: "GET", headers });
    const text = await upstream.text();

    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
