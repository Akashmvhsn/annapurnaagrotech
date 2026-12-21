export default function Loader({ full = false, text = 'Loading…' }) {
  return (
    <div className={full ? 'loader loader-full' : 'loader'}>
      <span className="spinner" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="empty">
      {Icon && <Icon size={44} strokeWidth={1.5} />}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <div className="pagination">
      <button className="btn btn-light" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn btn-light" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}
