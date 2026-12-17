const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const webPush = require("web-push");
const Subscription = require("../models/PushSubscription");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const { readChat, unread } = require("../controllers/message.controller");
const { validSubscription, sendPush, deliverMessage } = require("../services/messagePush");

const chatId = "a".repeat(24);
const user = "b".repeat(24);
const keys = webPush.generateVAPIDKeys();
process.env.VAPID_SUBJECT = "mailto:admin@example.org";
process.env.VAPID_PUBLIC_KEY = keys.publicKey;
process.env.VAPID_PRIVATE_KEY = keys.privateKey;

function device() {
  return {
    _id: "device", role: "faculty", updatedAt: new Date(),
    endpoint: "https://fcm.googleapis.com/fcm/send/sample",
    keys: {
      p256dh: crypto.createECDH("prime256v1").generateKeys().toString("base64url"),
      auth: crypto.randomBytes(16).toString("base64url"),
    },
  };
}

test("only valid browser subscriptions on supported HTTPS push services are accepted", () => {
  const sub = device();
  assert.ok(validSubscription(sub));
  for (const endpoint of ["https://localhost/", "http://fcm.googleapis.com/", "https://fcm.googleapis.com.example.org/", "https://example.org@web.push.apple.com/"]) {
    assert.equal(validSubscription({ ...sub, endpoint }), false);
  }
  assert.equal(validSubscription({ ...sub, keys: { ...sub.keys, p256dh: "a".repeat(87) } }), false);
});

test("encrypts a generic alert for the recipient and removes expired subscriptions", async t => {
  const sub = device();
  const find = t.mock.method(Subscription, "find", () => ({ lean: async () => [sub] }));
  const remove = t.mock.method(Subscription, "deleteOne", async () => {});
  let request, payload;
  await sendPush(user, chatId, async (target, data, options) => {
    payload = JSON.parse(data);
    request = await webPush.generateRequestDetails(target, data, options);
    throw Object.assign(new Error("gone"), { statusCode: 410 });
  });
  assert.deepEqual(find.mock.calls[0].arguments, [{ user }]);
  assert.deepEqual(payload, { chatId, role: "faculty" });
  assert.ok(request.body.length > 0);
  assert.equal(request.body.includes(chatId), false);
  assert.deepEqual(remove.mock.calls[0].arguments, [{ user, _id: sub._id, updatedAt: sub.updatedAt }]);
});

test("push only for recipients without a focused tab, once per recipient", t => {
  const find = t.mock.method(Subscription, "find", () => ({ lean: async () => [] }));
  const responses = { focused: [false, true], hidden: [false], offline: [] };
  const rooms = [];
  const io = { to(id) {
    return { timeout() { return this; }, emit(name, msg, callback) {
      rooms.push(id);
      callback?.(null, responses[id]);
    } };
  } };
  deliverMessage(io, ["sender", "focused", "hidden", "offline", "hidden"], "sender", { chat: chatId });
  assert.deepEqual(rooms, ["sender", "focused", "hidden", "offline"]);
  assert.deepEqual(find.mock.calls.map(call => call.arguments[0].user), ["hidden", "offline"]);
});

test("unread totals only include visible messages from others in the user's chats", async t => {
  t.mock.method(Chat, "distinct", async (_, filter) => {
    assert.equal(String(filter.participants), user);
    assert.equal(String(filter.deletedFor.$ne), user);
    return [chatId];
  });
  t.mock.method(Message, "aggregate", async ([{ $match: filter }]) => {
    assert.deepEqual(filter.chat.$in, [chatId]);
    for (const field of ["from", "readBy", "deletedFor"]) assert.equal(String(filter[field].$ne), user);
    assert.equal(filter.isDeletedForEveryone.$ne, true);
    return [{ _id: chatId, count: 3 }];
  });
  await unread({ user: { id: user } }, { json: counts => assert.deepEqual(counts, { [chatId]: 3 }) });
});

test("only members can mark a chat read, up to the last loaded message", async t => {
  const through = "f".repeat(24);
  const req = { params: { chatId }, body: { through }, user: { id: user } };
  const res = { sendStatus: code => code };
  const exists = t.mock.method(Chat, "exists", async () => false);
  const write = t.mock.method(Message, "updateMany", async () => ({ modifiedCount: 1 }));
  assert.equal(await readChat(req, res), 403);
  assert.equal(write.mock.callCount(), 0);
  exists.mock.mockImplementation(async () => true);
  const createdAt = new Date();
  t.mock.method(Message, "findOne", query => {
    assert.deepEqual(query, { _id: through, chat: chatId });
    return { select: async () => ({ createdAt }) };
  });
  await readChat(req, res);
  const [query, update] = write.mock.calls[0].arguments;
  assert.deepEqual(query.$or, [{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lte: through } }]);
  assert.deepEqual(update, { $addToSet: { readBy: user } });
});

test("worker opens the correct inbox from a notification and reuses an open inbox", async () => {
  const handlers = {};
  let notification, pending, opened, posted;
  const windows = [];
  const self = {
    location: { origin: "https://portal.example" },
    addEventListener: (name, fn) => { handlers[name] = fn; },
    registration: { showNotification: async (_, options) => { notification = options; } },
    clients: { matchAll: async () => windows, openWindow: url => { opened = url; } },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../../frontend/public/message-worker.js"), "utf8"), { self, URL });
  const waitUntil = promise => { pending = promise; };
  handlers.push({ waitUntil, data: { json: () => ({ role: "student", chatId, text: "private" }) } });
  await pending;
  assert.equal(notification.body.includes("private"), false);
  const click = { waitUntil, notification: { ...notification, close() {} } };
  handlers.notificationclick(click);
  await pending;
  assert.equal(opened, "https://portal.example/student/messages?chat=" + chatId);
  windows.push({ url: opened, focus() {}, postMessage: data => { posted = data; } });
  handlers.notificationclick(click);
  await pending;
  assert.equal(posted.chatId, chatId);
});
