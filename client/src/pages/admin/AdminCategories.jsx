import { useCallback, useEffect, useState } from 'react';
import { PlusCircle, Pencil, Trash2, RotateCcw, Eye, EyeOff, X, FolderTree, FolderPlus } from 'lucide-react';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';
import { ImageUploader } from '../../components/ImageUploader';
import SmartImage from '../../components/SmartImage';
import Loader, { EmptyState } from '../../components/Loader';
import { groupCategories, categoryLabel } from '../../utils/categories';

const EMPTY = { name: '', description: '', image: '', sortOrder: 0, isActive: true, parent: '' };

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

  // Active list: main categories with their subcategories underneath. Trash: flat list.
  const groups = items && status === 'active' ? groupCategories(items) : null;
  const rows = !items ? [] : groups ? groups.flatMap((m) => [m, ...m.children]) : items;
  const isSub = (c) => groups && !groups.some((m) => m._id === c._id);
  const childCount = (c) => groups?.find((m) => m._id === c._id)?.children.length || 0;
  const parentOf = (c) => items?.find((x) => x._id === String(c.parent || ''));

  /** open(category) to edit, open(null) for a new main category, open(null, mainId) for a new subcategory */
  function open(cat, parentId = '') {
    setEditing(cat || 'new');
    setForm(
      cat
        ? { name: cat.name, description: cat.description, image: cat.image, sortOrder: cat.sortOrder, isActive: cat.isActive, parent: cat.parent || '' }
        : { ...EMPTY, parent: parentId }
    );
  }
  // Main categories a category can be placed under (not itself; a category with subcategories stays a main category)
  const editingId = editing && editing !== 'new' ? editing._id : null;
  const parentChoices = (groups || []).filter((m) => m._id !== editingId);
  const lockedAsMain = editingId && childCount(editing) > 0;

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
      const r = await fn();
      toast(r?.message || msg); // e.g. "Category and 2 subcategories moved to trash"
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
              <h3>{editing === 'new' ? (form.parent ? 'Add subcategory' : 'Add category') : 'Edit category'}</h3>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="Close"><X size={20} /></button>
            </div>
            <label><span className="label">Name *</span>
              <input className="input" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            </label>
            <label><span className="label">Main category</span>
              <select className="input" value={form.parent} disabled={lockedAsMain} onChange={(e) => setForm({ ...form, parent: e.target.value })}>
                <option value="">None, this is a main category</option>
                {parentChoices.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
              </select>
              <small className="muted">
                {lockedAsMain
                  ? 'This category has subcategories, so it stays a main category.'
                  : 'Choose one to make this a subcategory, e.g. Husqvarna under Brush Cutter.'}
              </small>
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
              {rows.map((c) => (
                <tr key={c._id}>
                  <td className={isSub(c) ? 't-sub' : undefined}>
                    <div className="t-prod">
                      <SmartImage src={c.image} alt="" iconSize={18} />
                      <div>
                        <strong>{status === 'deleted' ? categoryLabel(c, items) : c.name}</strong>
                        <div className="muted small">
                          /{c.slug}
                          {!isSub(c) && childCount(c) > 0 && ` · ${childCount(c)} subcategor${childCount(c) === 1 ? 'y' : 'ies'}`}
                          {status === 'deleted' && c.parent && !parentOf(c) && ' · main category not in trash'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>{c.productCount}</td>
                  <td className="hide-mobile">{c.sortOrder}</td>
                  <td>
                    {c.isDeleted ? <span className="pill pill-closed">Deleted</span>
                      : !c.isActive ? <span className="pill">Hidden</span>
                      : isSub(c) && parentOf(c) && !parentOf(c).isActive ? <span className="pill" title="Its main category is hidden">Hidden (main)</span>
                      : <span className="pill pill-contacted">Visible</span>}
                  </td>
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
                          {!isSub(c) && (
                            <button className="icon-btn" title="Add subcategory" aria-label={`Add subcategory to ${c.name}`} onClick={() => open(null, c._id)}>
                              <FolderPlus size={18} />
                            </button>
                          )}
                          <button className="icon-btn" title="Edit" onClick={() => open(c)}><Pencil size={18} /></button>
                          <button
                            className="icon-btn danger"
                            title="Move to trash"
                            onClick={() =>
                              window.confirm(
                                `Move "${c.name}" to trash?` +
                                  (childCount(c) ? ` Its ${childCount(c)} subcategor${childCount(c) === 1 ? 'y' : 'ies'} will be moved too.` : '') +
                                  (c.productCount ? ` Its ${c.productCount} product(s) will be hidden from the website until restored.` : '')
                              ) && action(() => api.del(`/categories/${c._id}`), 'Moved to trash')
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
