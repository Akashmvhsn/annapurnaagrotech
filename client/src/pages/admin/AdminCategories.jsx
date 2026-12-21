import { useCallback, useEffect, useState } from 'react';
import { PlusCircle, Pencil, Trash2, RotateCcw, Eye, EyeOff, X, FolderTree } from 'lucide-react';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';
import { ImageUploader } from '../../components/ImageUploader';
import SmartImage from '../../components/SmartImage';
import Loader, { EmptyState } from '../../components/Loader';

const EMPTY = { name: '', description: '', image: '', sortOrder: 0, isActive: true };

export default function AdminCategories() {
  const toast = useToast();
  const { loadCategories } = useStore();
  const [status, setStatus] = useState('active');
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | category
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setItems(null);
    api.get(`/categories/admin/all?status=${status}`).then(setItems).catch((e) => toast(e.message, 'error'));
  }, [status, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = () => {
    load();
    loadCategories(); // keep public header/footer in sync
  };

  function open(cat) {
    setEditing(cat || 'new');
    setForm(cat ? { name: cat.name, description: cat.description, image: cat.image, sortOrder: cat.sortOrder, isActive: cat.isActive } : EMPTY);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing === 'new') await api.post('/categories', form);
      else await api.put(`/categories/${editing._id}`, form);
      toast(editing === 'new' ? 'Category added' : 'Category updated');
      setEditing(null);
      refresh();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function action(fn, msg) {
    try {
      await fn();
      toast(msg);
      refresh();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  return (
    <div>
      <div className="admin-head">
        <h1>Categories</h1>
        <button className="btn btn-primary" onClick={() => open(null)}><PlusCircle size={18} /> Add Category</button>
      </div>

      <div className="seg">
        <button className={status === 'active' ? 'active' : ''} onClick={() => setStatus('active')}>Categories</button>
        <button className={status === 'deleted' ? 'active' : ''} onClick={() => setStatus('deleted')}>Trash</button>
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form className="modal card form" onSubmit={save} onClick={(e) => e.stopPropagation()}>
            <div className="section-head">
              <h3>{editing === 'new' ? 'Add category' : 'Edit category'}</h3>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="Close"><X size={20} /></button>
            </div>
            <label><span className="label">Name *</span>
              <input className="input" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            </label>
            <label><span className="label">Description</span>
              <textarea className="input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <ImageUploader label="Category image" value={form.image} onChange={(v) => setForm({ ...form, image: v })} />
            <div className="form-row">
              <label><span className="label">Display order</span>
                <input className="input" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
              </label>
              <label className="check self-end">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                <span>Visible on website</span>
              </label>
            </div>
            <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </form>
        </div>
      )}

      {!items ? <Loader /> : !items.length ? (
        <EmptyState icon={FolderTree} title={status === 'deleted' ? 'Trash is empty' : 'No categories yet'} />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr><th>Category</th><th>Products</th><th className="hide-mobile">Order</th><th>Status</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c._id}>
                  <td>
                    <div className="t-prod">
                      <SmartImage src={c.image} alt="" iconSize={18} />
                      <div><strong>{c.name}</strong><div className="muted small">/{c.slug}</div></div>
                    </div>
                  </td>
                  <td>{c.productCount}</td>
                  <td className="hide-mobile">{c.sortOrder}</td>
                  <td>{c.isDeleted ? <span className="pill pill-closed">Deleted</span> : c.isActive ? <span className="pill pill-contacted">Visible</span> : <span className="pill">Hidden</span>}</td>
                  <td>
                    <div className="t-actions">
                      {status === 'deleted' ? (
                        <button className="btn btn-light btn-sm" onClick={() => action(() => api.patch(`/categories/${c._id}/restore`), 'Category restored')}>
                          <RotateCcw size={16} /> Restore
                        </button>
                      ) : (
                        <>
                          <button className="icon-btn" title={c.isActive ? 'Hide' : 'Show'} onClick={() => action(() => api.put(`/categories/${c._id}`, { isActive: !c.isActive }), c.isActive ? 'Category hidden' : 'Category visible')}>
                            {c.isActive ? <Eye size={18} /> : <EyeOff size={18} />}
                          </button>
                          <button className="icon-btn" title="Edit" onClick={() => open(c)}><Pencil size={18} /></button>
                          <button
                            className="icon-btn danger"
                            title="Move to trash"
                            onClick={() =>
                              window.confirm(`Move "${c.name}" to trash?${c.productCount ? ` Its ${c.productCount} product(s) will be hidden from the website until restored.` : ''}`) &&
                              action(() => api.del(`/categories/${c._id}`), 'Moved to trash')
                            }
                          >
                            <Trash2 size={18} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
