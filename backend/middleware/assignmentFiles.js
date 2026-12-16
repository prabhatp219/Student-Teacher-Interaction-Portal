const multer = require("multer");
const path = require("node:path");

const limit = 10 * 1024 * 1024;
const types = new Map([
  ["pdf", ["application/pdf", "255044462d"]],
  ["png", ["image/png", "89504e470d0a1a0a"]],
  ["jpg", ["image/jpeg", "ffd8ff"]],
  ["jpeg", ["image/jpeg", "ffd8ff"]],
  ...["doc", "xls", "ppt"].map(ext => [ext, ["application/octet-stream", "d0cf11e0a1b11ae1"]]),
  ...["docx", "xlsx", "pptx", "odt", "ods", "odp", "zip"].map(ext => [ext, ["application/octet-stream", "504b0304"]]),
  ...["txt", "csv", "md", "py", "java", "c", "cpp", "js", "sql", "json"].map(ext => [ext, ["text/plain"]]),
]);

const parse = multer({
  storage: multer.memoryStorage(),
  limits: { files: 5, fileSize: limit, fields: 16, fieldSize: 64000 },
}).array("files", 5);

function checkSize(files) {
  return files.length <= 5 && files.reduce((n, file) => n + file.size, 0) <= limit;
}

function upload(req, res, next) {
  if (Number(req.headers["content-length"]) > limit + 128 * 1024) {
    return res.status(413).json({ msg: "Attachments exceed 10 MB." });
  }
  parse(req, res, err => {
    if (err) return res.status(400).json({ msg: "Upload failed. Use up to 5 files, 10 MB total." });
    req.attachments = [];
    for (const file of req.files || []) {
      const name = Buffer.from(file.originalname, "latin1").toString("utf8");
      const type = types.get(path.extname(name).slice(1).toLowerCase());
      if (!type || !file.size || name.length > 255 || /[\x00-\x1f\\/]/.test(name) ||
          (type[1] ? !file.buffer.subarray(0, 8).toString("hex").startsWith(type[1]) : file.buffer.includes(0))) {
        return res.status(400).json({ msg: "Unsupported, empty or mismatched file. Check the file format." });
      }
      req.attachments.push({ filename: name, mimeType: type[0], size: file.size, data: file.buffer });
    }
    if (!checkSize(req.attachments)) return res.status(413).json({ msg: "Attachments exceed 10 MB." });
    next();
  });
}

function download(res, files, id) {
  const file = files.id(id);
  if (!file?.data) return res.status(404).json({ msg: "File unavailable" });
  res.set("Cache-Control", "private, no-store");
  res.set("X-Content-Type-Options", "nosniff");
  res.attachment(file.filename).type(file.mimeType).send(Buffer.from(file.data));
}

module.exports = { upload, checkSize, download };
