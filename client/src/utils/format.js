export function formatPrice(n) {
  if (n === null || n === undefined || n === '') return '';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number(n) % 1 ? 2 : 0,
  }).format(n);
}

export const discountPct = (price, mrp) => (mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);

export const STOCK_LABELS = {
  in_stock: 'In stock',
  low_stock: 'Only few left',
  out_of_stock: 'Out of stock',
  on_order: 'Available on order',
};

export const ENQUIRY_TYPES = {
  general: 'General enquiry',
  quote: 'Quote request',
  product: 'Product enquiry',
  rental: 'Rental enquiry',
  service: 'Service / Repair',
  suggestion: 'Product suggestion',
};

export function waLink(number, text = '') {
  const digits = String(number || '').replace(/\D/g, '');
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function timeAgo(d) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const days = Math.floor(h / 24);
  return days < 30 ? `${days} day${days > 1 ? 's' : ''} ago` : formatDate(d);
}

export function downloadCsv(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
