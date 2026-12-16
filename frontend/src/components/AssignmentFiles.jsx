import { useEffect, useRef, useState } from "react";
import { api } from "../utils/api";
import PropTypes from "prop-types";
import "../styles/AssignmentFiles.css";

const extensions = "pdf doc docx ppt pptx xls xlsx odt ods odp png jpg jpeg txt csv md zip py java c cpp js sql json".split(" ");
const accept = extensions.map(ext => "." + ext);
const size = bytes => bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + " MB" : Math.ceil(bytes / 1024) + " KB";

export function FilePicker({ files, onChange, kept = [] }) {
  const [error, setError] = useState("");
  function add(event) {
    const added = Array.from(event.target.files);
    event.target.value = "";
    const all = [...kept, ...files, ...added];
    if (added.some(f => !f.size || !accept.some(ext => f.name.toLowerCase().endsWith(ext)))) {
      return setError("Choose non-empty files in a supported format.");
    }
    if (all.length > 5 || all.reduce((total, f) => total + f.size, 0) > 10485760) {
      return setError("You can attach up to 5 files, 10 MB total.");
    }
    setError("");
    onChange([...files, ...added]);
  }
  return <div className="work-picker">
    <label>Attach files
      <input type="file" multiple accept={accept.join(",")} onChange={add} />
    </label>
    <small>Up to 5 files · 10 MB total</small>
    <details><summary>Supported formats</summary>{extensions.join(", ").toUpperCase()}</details>
    {files.map((f, i) => <div className="work-file" key={i}>
      <span>{f.name} · {size(f.size)}</span>
      <button type="button" onClick={() => { setError(""); onChange(files.filter((_, n) => n !== i)); }}>Remove</button>
    </div>)}
    {error && <p role="alert">{error}</p>}
  </div>;
}

FilePicker.propTypes = {
  files: PropTypes.array.isRequired,
  onChange: PropTypes.func.isRequired,
  kept: PropTypes.array,
};

export function FileList({ files = [], path, remove }) {
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const dialog = useRef(null);

  useEffect(() => {
    if (!preview) return;
    dialog.current.showModal();
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function open(file, view) {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.get(path + "/files/" + file._id, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      if (view) setPreview({ ...file, url });
      else {
        const link = document.createElement("a");
        link.href = url;
        link.download = file.filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch {
      setError("Couldn't open this file. Check your login and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!files.length) return null;
  return <div className="work-files">
    {files.map(file => <div key={file._id} className="work-file">
      <span>{file.filename} · {size(file.size)}</span>
      {["application/pdf", "image/png", "image/jpeg", "text/plain"].includes(file.mimeType) &&
        <button type="button" disabled={busy} onClick={() => open(file, true)}>Open</button>}
      <button type="button" disabled={busy} onClick={() => open(file, false)}>Download</button>
      {remove && <button type="button" onClick={() => remove(file._id)}>Remove</button>}
    </div>)}
    {error && <p role="alert">{error}</p>}
    {preview && <dialog className="work-preview" ref={dialog} onClose={() => setPreview(null)} aria-label={preview.filename}>
      <div className="work-file"><span>{preview.filename}</span>
        <button type="button" onClick={() => dialog.current.close()}>Close</button>
      </div>
      {preview.mimeType.startsWith("image/") ? <img src={preview.url} alt={preview.filename} /> :
        <iframe title={preview.filename} src={preview.url} />}
    </dialog>}
  </div>;
}

FileList.propTypes = {
  files: PropTypes.array,
  path: PropTypes.string.isRequired,
  remove: PropTypes.func,
};
