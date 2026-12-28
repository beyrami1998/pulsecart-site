const crypto = require("crypto");

const DEFAULT_TON_ADDRESS = "UQCzrVBRFj3-FarbVaX-o2_771NVYJM0P9wmvLSLjtatIyGH";
const DEFAULT_USDT_ADDRESS = "TCUrjstQdcM1KrZtg9txiYSW8giJ6LTg8Q";
const USDT_TRC20_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";

const PRODUCTS = {
  pulsecart: { id: "pulsecart", name: "PulseCart Pro ($2.90/yr — 92% OFF)", priceUsd: 2.9, prefix: "PC-PRO" },
  tonpay: { id: "tonpay", name: "TonPay Pro ($2.90 — 90% OFF)", priceUsd: 2.9, prefix: "TON-PRO" },
  secbundle: {
    id: "secbundle",
    name: "New Year Web3 & Dev Security Bundle (3 Pro Keys — 91% OFF)",
    priceUsd: 4.9,
    prefix: "BUNDLE",
    bundlePrefixes: ["EG-PRO", "W3-PRO", "SG-PRO"]
  },
  envguard: { id: "envguard", name: "EnvGuard Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "EG-PRO" },
  mockpulse: { id: "mockpulse", name: "MockPulse Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "MP-PRO" },
  localepulse: { id: "localepulse", name: "LocalePulse Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "LP-PRO" },
  contextpack: { id: "contextpack", name: "ContextPack AI Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "CP-PRO" },
  design2tailwind: { id: "design2tailwind", name: "Design2Tailwind Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "FG-PRO" },
  tokenpulse: { id: "tokenpulse", name: "TokenPulse Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "TP-PRO" },
  tonwatch: { id: "tonwatch", name: "TonWatch Browser Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "TW-PRO" },
  spendguard: { id: "spendguard", name: "SpendGuard AI Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "SG-PRO" },
  promptguard: { id: "promptguard", name: "PromptGuard Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "PG-PRO" },
  typesnap: { id: "typesnap", name: "TypeSnap Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "TS-PRO" },
  web3guard: { id: "web3guard", name: "Web3Guard Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "W3-PRO" },
  prettyexport: { id: "prettyexport", name: "PrettyExport Pro ($1.90 — 90% OFF)", priceUsd: 1.9, prefix: "PE-PRO" },
  svc_audit: { id: "svc_audit", name: "Done-For-You Pre-Launch Security & AI Cost Audit (48h)", priceUsd: 49, prefix: "SVC-AUD" },
  svc_checkout: { id: "svc_checkout", name: "Done-For-You TON / USDT Checkout Setup", priceUsd: 99, prefix: "SVC-PAY" },
  svc_tma: { id: "svc_tma", name: "Done-For-You Telegram Mini App MVP + Stars / TON", priceUsd: 199, prefix: "SVC-TMA" },
  spon_single: { id: "spon_single", name: "Extension Sponsorship — 1 Tool (30 Days)", priceUsd: 99, prefix: "SPN-ONE" },
  spon_suite: { id: "spon_suite", name: "Full Suite Sponsorship — All 7 Extensions (30 Days)", priceUsd: 199, prefix: "SPN-ALL" }
};

let cachedTonPrice = { price: 0, ts: 0 };

async function getTonPriceUsd() {
  const now = Date.now();
  if (cachedTonPrice.price > 0 && now - cachedTonPrice.ts < 5 * 60 * 1000) {
    return cachedTonPrice.price;
  }
  try {
    const resp = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=the-open-network&vs_currencies=usd");
    const data = await resp.json();
    const price = Number(data && data["the-open-network"] && data["the-open-network"].usd);
    if (price > 0) {
      cachedTonPrice = { price, ts: now };
      return price;
    }
  } catch (_) {}
  return cachedTonPrice.price > 0 ? cachedTonPrice.price : 0;
}

function generateLicenseKey(prefix, seed) {
  const hash = crypto
    .createHash("sha256")
    .update(String(seed) + ":" + (process.env.LICENSE_SECRET || "phoenix-nexaapps-2026"))
    .digest("hex")
    .toUpperCase();
  return `${prefix}-${hash.slice(0, 4)}-${hash.slice(4, 8)}`;
}

function issueLicenseForProduct(product, seed) {
  if (Array.isArray(product.bundlePrefixes) && product.bundlePrefixes.length > 0) {
    return product.bundlePrefixes.map((p) => generateLicenseKey(p, seed)).join(" | ");
  }
  return generateLicenseKey(product.prefix, seed);
}

function notifyTelegram(text) {
  const botToken = (process.env.ADMIN_BOT_TOKEN || "").trim();
  const chatId = (process.env.ADMIN_CHAT_ID || "").trim();
  if (!botToken || !chatId) return;
  fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" })
  }).catch(() => {});
}

module.exports = async (req, res) => {
  const url = new URL(req.url || "/", `https://${req.headers.host || "localhost"}`);
  const route = url.pathname.replace(/^\/api/, "") || "/";

  if (req.method === "GET" && route === "/config") {
    const tonPriceUsd = await getTonPriceUsd();
    return res.status(200).json({
      priceUsd: 4.9,
      tonPriceUsd,
      checkoutUrl: (process.env.CHECKOUT_URL || "").trim(),
      usdtAddress: (process.env.USDT_ADDRESS || DEFAULT_USDT_ADDRESS).trim(),
      tonAddress: (process.env.TON_ADDRESS || DEFAULT_TON_ADDRESS).trim(),
      supportTelegram: (process.env.SUPPORT_TELEGRAM || "").trim(),
      products: PRODUCTS
    });
  }

  if (req.method === "POST" && route === "/verify-license") {
    const body = req.body || {};
    const key = String(body.licenseKey || "").trim().toUpperCase();
    const match = key.match(/^([A-Z0-9]+-PRO)-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    const validPrefixes = Object.values(PRODUCTS).map((p) => p.prefix);
    const valid = Boolean(match && validPrefixes.includes(match[1]));
    return res.status(200).json({ valid, plan: valid ? "pro" : "free" });
  }

  if (req.method === "POST" && route === "/verify-crypto") {
    const body = req.body || {};
    const productId = String(body.productId || "").trim().toLowerCase();
    const network = String(body.network || "ton").trim().toLowerCase();
    const memo = String(body.memo || "").trim();
    const txHash = String(body.txHash || "").trim();
    const email = String(body.email || "").trim().slice(0, 120);

    const product = PRODUCTS[productId];
    if (!product) {
      return res.status(400).json({ ok: false, error: "Unknown product." });
    }

    const tonAddress = (process.env.TON_ADDRESS || DEFAULT_TON_ADDRESS).trim();
    const usdtAddress = (process.env.USDT_ADDRESS || DEFAULT_USDT_ADDRESS).trim();
    const twoHoursAgoSec = Math.floor(Date.now() / 1000) - 7200;

    if (network === "ton") {
      if (!memo) {
        return res.status(400).json({ ok: false, error: "Payment memo is required for TON verification." });
      }
      const tonPrice = await getTonPriceUsd();
      if (!tonPrice) {
        return res.status(503).json({ ok: false, error: "Unable to fetch live TON rate right now. Try again in a moment." });
      }
      const minNanotons = (product.priceUsd / tonPrice) * 1e9 * 0.97;

      try {
        const tcResp = await fetch(
          `https://toncenter.com/api/v2/getTransactions?address=${encodeURIComponent(tonAddress)}&limit=25`
        );
        const tcData = await tcResp.json();
        const txs = (tcData && tcData.ok && Array.isArray(tcData.result)) ? tcData.result : [];

        const matched = txs.find((tx) => {
          if (!tx.in_msg || !tx.utime || Number(tx.utime) < twoHoursAgoSec) return false;
          const msg = String(tx.in_msg.message || "").trim();
          const val = Number(tx.in_msg.value || 0);
          return msg === memo && val >= minNanotons;
        });

        if (!matched) {
          return res.status(200).json({
            ok: true,
            verified: false,
            message: "TON transaction not detected yet. Wait 10–20 seconds after sending and click Verify again."
          });
        }

        const verifiedHash = (matched.transaction_id && matched.transaction_id.hash) || memo;
        const licenseKey = issueLicenseForProduct(product, "ton:" + verifiedHash);

        notifyTelegram(
          `✅ <b>AUTO-VERIFIED TON SALE!</b>\n` +
          `📦 Product: <b>${product.name}</b>\n` +
          `🔑 Key: <code>${licenseKey}</code>\n` +
          `📧 Email: ${email || "N/A"}\n` +
          `🔗 TX: <code>${verifiedHash}</code>`
        );

        return res.status(200).json({
          ok: true,
          verified: true,
          licenseKey,
          txHash: verifiedHash,
          product: product.name
        });
      } catch (err) {
        return res.status(502).json({ ok: false, error: "TonCenter API error. Please try again." });
      }
    }

    if (network === "trc20") {
      if (!txHash || txHash.length < 20) {
        return res.status(400).json({ ok: false, error: "Please paste your TRON (TRC20) transaction hash." });
      }

      try {
        const tgResp = await fetch(
          `https://api.trongrid.io/v1/accounts/${encodeURIComponent(usdtAddress)}/transactions/trc20?only_to=true&limit=30&contract_address=${USDT_TRC20_CONTRACT}`
        );
        const tgData = await tgResp.json();
        const txs = Array.isArray(tgData && tgData.data) ? tgData.data : [];

        const matched = txs.find((tx) => {
          const tsSec = Math.floor(Number(tx.block_timestamp || 0) / 1000);
          const amountUsdt = Number(tx.value || 0) / 1e6;
          return String(tx.transaction_id || "").toLowerCase() === txHash.toLowerCase()
            && tsSec >= twoHoursAgoSec
            && amountUsdt >= product.priceUsd * 0.99;
        });

        if (!matched) {
          return res.status(200).json({
            ok: true,
            verified: false,
            message: "USDT (TRC20) transaction not confirmed yet or amount does not match. Wait 15 seconds and retry."
          });
        }

        const licenseKey = issueLicenseForProduct(product, "trc20:" + matched.transaction_id);

        notifyTelegram(
          `✅ <b>AUTO-VERIFIED USDT (TRC20) SALE!</b>\n` +
          `📦 Product: <b>${product.name}</b>\n` +
          `🔑 Key: <code>${licenseKey}</code>\n` +
          `📧 Email: ${email || "N/A"}\n` +
          `🔗 TX: <code>${matched.transaction_id}</code>`
        );

        return res.status(200).json({
          ok: true,
          verified: true,
          licenseKey,
          txHash: matched.transaction_id,
          product: product.name
        });
      } catch (err) {
        return res.status(502).json({ ok: false, error: "TronGrid API error. Please try again." });
      }
    }

    return res.status(400).json({ ok: false, error: "Unsupported network." });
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
    notifyTelegram(
      `💰 <b>New Pro Order (${orderId})</b>\n` +
      `📦 Product: <b>${product}</b>\n` +
      `📧 Email: ${email}\n` +
      `💳 Method: ${method}\n` +
      `🔗 Tx/Ref: ${txHash || "Pending"}`
    );

    return res.status(200).json({
      ok: true,
      orderId,
      message: "Order received! Your Pro license key & download link will be sent to your email shortly."
    });
  }

  return res.status(404).json({ error: "Not found" });
};
