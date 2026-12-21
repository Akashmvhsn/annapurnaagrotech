import { useRef, useState } from 'react';
import { Upload, X, Link2 } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import SmartImage from './SmartImage';

/** Single image: upload a file or paste an image URL. */
export function ImageUploader({ value, onChange, label = 'Image' }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const toast = useToast();

  async function handleFiles(files) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const r = await api.upload([files[0]]);
      onChange(r.urls[0]);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  // Images copied from Google etc. often paste as a huge "data:image/..." text.
  // Upload those as a real file instead of saving megabytes of text into the product.
  async function handleUrl(v) {
    if (!v.startsWith('data:')) return onChange(v);
    if (!v.startsWith('data:image/')) return toast('That is not an image. Paste an image link or use Upload.', 'error');
    try {
      const blob = await (await fetch(v)).blob();
      const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
      await handleFiles([new File([blob], `pasted.${ext}`, { type: blob.type })]);
    } catch {
      toast('Could not read the pasted image. Please download it and use Upload.', 'error');
    }
  }

  return (
    <div className="uploader">
      <span className="label">{label}</span>
      <div className="uploader-row">
        <div className="uploader-preview">
          <SmartImage src={value} alt="Preview" iconSize={30} />
          {value && (
            <button type="button" className="uploader-remove" onClick={() => onChange('')} aria-label="Remove image"><X size={14} /></button>
          )}
        </div>
        <div className="uploader-actions">
          <button type="button" className="btn btn-light btn-sm" disabled={busy} onClick={() => input.current?.click()}>
            <Upload size={16} /> {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowUrl((s) => !s)}>
            <Link2 size={16} /> Use URL
          </button>
          <small className="muted">JPG, PNG, WEBP · max 5 MB</small>
        </div>
      </div>
      {showUrl && (
        <input className="input" placeholder="https://…/image.jpg" value={value?.startsWith('data:') ? '' : value || ''} onChange={(e) => handleUrl(e.target.value)} />
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => handleFiles(e.target.files)} />
    </div>
  );
}

/** Multiple images (product gallery). */
export function GalleryUploader({ value = [], onChange }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function handleFiles(files) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const r = await api.upload(files);
      onChange([...value, ...r.urls].slice(0, 12));
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="uploader">
      <span className="label">More photos (gallery)</span>
      <div className="gallery-edit">
        {value.map((src, i) => (
          <div key={src + i} className="uploader-preview">
            <SmartImage src={src} alt={`Photo ${i + 1}`} iconSize={24} />
            <button type="button" className="uploader-remove" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove photo">
              <X size={14} />
            </button>
          </div>
        ))}
        {value.length < 12 && (
          <button type="button" className="uploader-add" disabled={busy} onClick={() => input.current?.click()}>
            <Upload size={20} />
            <span>{busy ? 'Uploading…' : 'Add photos'}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => handleFiles(e.target.files)} />
    </div>
  );
}
