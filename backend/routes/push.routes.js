const router = require("express").Router();
const Subscription = require("../models/PushSubscription");
const auth = require("../middleware/auth");
const { requireRole } = require("../middleware/rbac");
const { vapidDetails, validSubscription } = require("../services/messagePush");

router.use(auth, requireRole(["student", "faculty"]));

router.get("/", (req, res) => {
  res.json({ publicKey: vapidDetails()?.publicKey || null });
});

router.put("/", async (req, res) => {
  if (!vapidDetails()) return res.status(503).json({ msg: "Push is not configured." });
  if (!validSubscription(req.body || {})) return res.status(400).json({ msg: "Unsupported push subscription." });
  const { endpoint, keys } = req.body;
  try {
    await Subscription.findOneAndUpdate({ endpoint }, { $set: {
      user: req.user.id, role: req.user.role, keys: { p256dh: keys.p256dh, auth: keys.auth },
    } }, { upsert: true, runValidators: true });
    res.sendStatus(204);
  } catch {
    res.status(500).json({ msg: "Could not register this browser." });
  }
});

router.delete("/", async (req, res) => {
  const endpoint = req.body?.endpoint;
  if (typeof endpoint !== "string") return res.sendStatus(400);
  await Subscription.deleteOne({ user: req.user.id, endpoint });
  res.sendStatus(204);
});

module.exports = router;
