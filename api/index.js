const crypto = require("crypto");

module.exports = async (req, res) => {
  const url = new URL(req.url || "/", `https://${req.headers.host || "localhost"}`);
  const route = url.pathname.replace(/^\/api/, "") || "/";

  if (req.method === "GET" && route === "/config") {
    return res.status(200).json({
      priceUsd: 39,
      checkoutUrl: (process.env.CHECKOUT_URL || "").trim(),
      usdtAddress: (process.env.USDT_ADDRESS || "").trim(),
      tonAddress: (process.env.TON_ADDRESS || "").trim(),
      supportTelegram: (process.env.SUPPORT_TELEGRAM || "").trim()
    });
  }

  if (req.method === "POST" && route === "/verify-license") {
    const body = req.body || {};
    const key = String(body.licenseKey || "").trim().toUpperCase();
    const valid = /^PC-PRO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key);
    return res.status(200).json({ valid, plan: valid ? "pro_annual" : "free" });
  }

  if (req.method === "POST" && route === "/order-request") {
    const body = req.body || {};
    const email = String(body.email || "").trim().slice(0, 120);
    const txHash = String(body.txHash || "").trim().slice(0, 120);
    const method = String(body.method || "crypto").slice(0, 30);
    const product = String(body.product || "PulseCart Pro ($39)").slice(0, 80);

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Valid email is required" });
    }

    const orderId = "PC-" + crypto.randomBytes(3).toString("hex").toUpperCase();
    const botToken = (process.env.ADMIN_BOT_TOKEN || "").trim();
    const chatId = (process.env.ADMIN_CHAT_ID || "").trim();

    if (botToken && chatId) {
      const text =
        `💰 <b>New Pro Order (${orderId})</b>\n` +
        `📦 Product: <b>${product}</b>\n` +
        `📧 Email: ${email}\n` +
        `💳 Method: ${method}\n` +
        `🔗 Tx/Ref: ${txHash || "Pending"}`;
      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" })
      }).catch(() => {});
    }

    return res.status(200).json({
      ok: true,
      orderId,
      message: "Order received! Your Pro license key & download link will be sent to your email shortly."
    });
  }

  return res.status(404).json({ error: "Not found" });
};
