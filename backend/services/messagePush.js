const { ECDH } = require("node:crypto");
const webPush = require("web-push");
const Subscription = require("../models/PushSubscription");

function vapidDetails() {
  const { VAPID_SUBJECT: subject, VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = process.env;
  if (!subject || !publicKey || !privateKey) return null;
  try {
    if (!["https:", "mailto:"].includes(new URL(subject).protocol)) return null;
    const signer = require("node:crypto").createECDH("prime256v1");
    signer.setPrivateKey(Buffer.from(privateKey, "base64url"));
    if (signer.getPublicKey().toString("base64url") !== publicKey) return null;
    return { subject, publicKey, privateKey };
  } catch {
    return null;
  }
}

// Only browser push providers may receive outbound requests.
function validEndpoint(endpoint) {
  if (typeof endpoint !== "string" || endpoint.length > 2048) return false;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash) return false;
    const host = url.hostname;
    return host === "fcm.googleapis.com" || host === "updates.push.services.mozilla.com" ||
      host === "web.push.apple.com" || host.endsWith(".push.apple.com") ||
      host.endsWith(".notify.windows.com") || host === "push.services.mozilla.com";
  } catch {
    return false;
  }
}

function validSubscription({ endpoint, keys } = {}) {
  if (!validEndpoint(endpoint) || typeof keys?.auth !== "string" || typeof keys.p256dh !== "string" ||
      !/^[\w-]{22}$/.test(keys.auth) || !/^[\w-]{87}$/.test(keys.p256dh)) return false;
  try {
    ECDH.convertKey(Buffer.from(keys.p256dh, "base64url"), "prime256v1");
    return true;
  } catch {
    return false;
  }
}

async function sendPush(user, chatId, send = webPush.sendNotification) {
  const config = vapidDetails();
  if (!config) return;
  const devices = await Subscription.find({ user }).lean();
  await Promise.all(devices.map(async device => {
    const { endpoint, keys, role } = device;
    if (!validEndpoint(endpoint)) return;
    // Keep sender identity and message contents off shared lock screens.
    const payload = JSON.stringify({ chatId: String(chatId), role });
    try {
      await send({ endpoint, keys }, payload, { vapidDetails: config, TTL: 3600, timeout: 8000, urgency: "high" });
    } catch (error) {
      if ([404, 410].includes(error.statusCode)) {
        await Subscription.deleteOne({ _id: device._id, user, updatedAt: device.updatedAt });
      } else {
        console.warn("Message push failed", error.statusCode || error.code || "delivery error");
      }
    }
  }));
}

function deliverMessage(io, participants, sender, message) {
  for (const user of new Set(participants.map(String))) {
    if (user === String(sender)) {
      io?.to(user).emit("new_message", message);
      continue;
    }
    const fallback = () => sendPush(user, message.chat).catch(() => console.warn("Push lookup failed"));
    if (!io) {
      fallback();
      continue;
    }
    // A focused portal handles the alert in-app. Offline and hidden tabs get Web Push.
    io.to(user).timeout(1500).emit("new_message", message, (_err, replies) => {
      if (!replies?.includes(true)) fallback();
    });
  }
}

module.exports = { vapidDetails, validSubscription, sendPush, deliverMessage };
