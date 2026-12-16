const { Schema } = require("mongoose");

// Keep small files with their parent so replacement and deletion are atomic.
module.exports = new Schema({
  filename: String,
  url: String,
  mimeType: String,
  size: Number,
  data: { type: Buffer, select: false },
}, {
  toJSON: { transform: (_doc, obj) => { delete obj.data; return obj; } },
});
