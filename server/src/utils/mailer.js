import nodemailer from 'nodemailer';

// All enquiry notifications go to this one address only.
// export const ENQUIRY_EMAIL = 'akashmapsystems@gmail.com';
export const ENQUIRY_EMAIL = 'sriannapoorneshwariagro@gmail.com';

const TYPE_LABELS = {
  general: 'General enquiry',
  quote: 'Quote request',
  product: 'Product enquiry',
  rental: 'Rental enquiry',
  service: 'Service / Repair',
  suggestion: 'Product suggestion',
};

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS || SMTP_PASS.startsWith('your-')) return null;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS.replace(/\s/g, '') },
  });
  return transporter;
}

export function verifyMailer() {
  const t = getTransporter();
  if (!t) {
    console.warn('Email notifications are OFF: set SMTP_USER and SMTP_PASS (Gmail App Password) in server/.env');
    return;
  }
  t.verify()
    .then(() => console.log(`Email notifications ON → ${ENQUIRY_EMAIL}`))
    .catch((e) => console.error('Email login failed (check SMTP_USER / SMTP_PASS):', e.message));
}

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** Emails a new enquiry. Never throws – a mail failure must not lose the enquiry. */
export async function sendEnquiryEmail(enquiry, businessName = 'Website') {
  const t = getTransporter();
  if (!t) return;
  const e = enquiry;
  const type = TYPE_LABELS[e.type] || 'Enquiry';
  const total = e.items.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
  const digits = e.phone.replace(/\D/g, '');
  const wa = digits.length === 10 ? `91${digits}` : digits;

  const row = (k, v) =>
    v ? `<tr><td style="padding:6px 10px;color:#667569;white-space:nowrap">${k}</td><td style="padding:6px 10px">${v}</td></tr>` : '';

  const itemsHtml = e.items.length
    ? `<h3 style="margin:18px 0 6px">Products</h3>
       <table style="border-collapse:collapse;width:100%;font-size:14px">
         ${e.items.map((i) => `<tr style="border-bottom:1px solid #e1e6e1"><td style="padding:6px 10px">${esc(i.name)}</td><td style="padding:6px 10px">× ${i.qty}</td><td style="padding:6px 10px;text-align:right">${inr(i.price * i.qty)}</td></tr>`).join('')}
         <tr><td colspan="2" style="padding:8px 10px;font-weight:bold">Estimated total</td><td style="padding:8px 10px;text-align:right;font-weight:bold">${inr(total)}</td></tr>
       </table>`
    : '';

  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;color:#1c2a1f">
    <div style="background:#1f8b3a;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0">
      <strong style="font-size:18px">New ${esc(type)}</strong><br><span style="opacity:.9">${esc(businessName)} website</span>
    </div>
    <div style="border:1px solid #e1e6e1;border-top:none;padding:16px 18px;border-radius:0 0 10px 10px">
      <table style="border-collapse:collapse;font-size:14px">
        ${row('Name', `<strong>${esc(e.name)}</strong>`)}
        ${row('Phone', `<a href="tel:${esc(e.phone)}">${esc(e.phone)}</a> &nbsp;·&nbsp; <a href="https://wa.me/${wa}">WhatsApp</a>`)}
        ${row('Email', e.email && `<a href="mailto:${esc(e.email)}">${esc(e.email)}</a>`)}
        ${row('Location', esc(e.location))}
        ${row('Received', new Date(e.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }))}
      </table>
      ${e.message ? `<h3 style="margin:18px 0 6px">Message</h3><p style="white-space:pre-line;background:#f7f9f7;padding:10px 12px;border-radius:8px;margin:0">${esc(e.message)}</p>` : ''}
      ${itemsHtml}
    </div>
  </div>`;

  const text = [
    `New ${type}`,
    `Name: ${e.name}`,
    `Phone: ${e.phone}`,
    e.email && `Email: ${e.email}`,
    e.location && `Location: ${e.location}`,
    e.message && `\nMessage:\n${e.message}`,
    e.items.length && `\nProducts:\n${e.items.map((i) => `- ${i.name} x ${i.qty} = ${inr(i.price * i.qty)}`).join('\n')}\nEstimated total: ${inr(total)}`,
  ].filter(Boolean).join('\n');

  try {
    await t.sendMail({
      from: `"${businessName} Website" <${process.env.SMTP_USER}>`,
      to: ENQUIRY_EMAIL,
      replyTo: e.email || undefined,
      subject: `New ${type} from ${e.name} (${e.phone})`,
      text,
      html,
    });
  } catch (err) {
    console.error('Failed to send enquiry email:', err.message);
  }
}
