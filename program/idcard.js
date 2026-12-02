const H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
const PDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const QR = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
const SITE = 'https://idtacademy.com.ng';
const LOGO = 'https://i.imgur.com/pk3ezM5.png';
const SIGN = 'https://i.imgur.com/NvDN5sW.png';
const STAMP = 'https://i.imgur.com/NYXWfao.png';

function esc(v) {
  const d = document.createElement('div');
  d.textContent = String(v == null ? '' : v);
  return d.innerHTML;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector('script[src="' + src + '"]')) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

function fmt(v) {
  const d = v ? new Date(v) : new Date();
  return (isNaN(d.getTime()) ? new Date() : d).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function cardLink(code) {
  return SITE + '/Amb/id.html?code=' + encodeURIComponent(code);
}

function qrData(text) {
  const q = window.qrcode(0, 'M');
  q.addData(text);
  q.make();
  return q.createDataURL(8, 2);
}

const BASE = 'width:1012px;height:638px;position:relative;overflow:hidden;font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;';

function frontHtml(d) {
  const place = [d.lga, d.state].filter((x) => x && x !== 'N/A').join(', ');
  const row = (k, v) => '<div style="margin-top:14px"><div style="font-size:15px;color:#f6b800;font-weight:700;letter-spacing:1px">' + k + '</div><div style="font-size:26px;font-weight:700">' + esc(v || 'N/A') + '</div></div>';
  return '<div style="' + BASE + 'background:linear-gradient(135deg,#0a1f5c 0%,#14338f 58%,#0a1f5c 100%);color:#fff;border-radius:34px">' +
    '<img src="' + LOGO + '" crossorigin="anonymous" style="position:absolute;right:-70px;bottom:-40px;width:560px;opacity:0.07">' +
    '<div style="height:16px;background:#f6b800"></div>' +
    '<div style="display:flex;align-items:center;justify-content:space-between;padding:22px 40px 0">' +
    '<div style="background:#fff;border-radius:16px;padding:8px 18px"><img src="' + LOGO + '" crossorigin="anonymous" style="height:70px;display:block"></div>' +
    '<div style="text-align:right"><div style="font-size:30px;font-weight:800;letter-spacing:2px">AMBASSADOR</div><div style="font-size:16px;color:#f6b800;font-weight:700">DIGITAL AMBASSADORS PROGRAM</div></div></div>' +
    '<div style="display:flex;gap:36px;padding:26px 40px 0">' +
    '<img src="' + esc(d.photo_url) + '" crossorigin="anonymous" style="width:230px;height:290px;object-fit:cover;border-radius:18px;border:6px solid #f6b800;background:#fff">' +
    '<div style="flex:1;min-width:0"><div style="font-size:40px;font-weight:800;line-height:1.1">' + esc(d.full_name) + '</div>' +
    '<div style="display:inline-block;margin-top:10px;background:#f6b800;color:#0a1f5c;font-weight:800;font-size:18px;padding:5px 16px;border-radius:999px">' + esc(d.ambassador_type || 'Community') + ' Ambassador</div>' +
    row('ID NUMBER', d.amb_card_id) + row('PHONE', d.phone) + row('LOCATION', place) + '</div></div>' +
    '<div style="position:absolute;left:0;right:0;bottom:0;height:46px;background:#f6b800;color:#0a1f5c;display:flex;align-items:center;justify-content:space-between;padding:0 40px;font-weight:800;font-size:17px"><span>Learn · Grow · Achieve</span><span>Issued: ' + fmt(d.agreement_date || d.date_registered) + '</span></div></div>';
}

function backHtml(d, qr) {
  return '<div style="' + BASE + 'background:#fff;color:#0d1b3d;border-radius:34px;border:3px solid #0a1f5c">' +
    '<img src="' + LOGO + '" crossorigin="anonymous" style="position:absolute;left:50%;top:50%;width:470px;margin:-170px 0 0 -235px;opacity:0.07">' +
    '<div style="height:16px;background:#0a1f5c"></div><div style="height:6px;background:#f6b800"></div>' +
    '<div style="display:flex;gap:30px;padding:26px 40px 0">' +
    '<div style="flex:1;font-size:19px;line-height:1.5"><div style="font-size:23px;font-weight:800;color:#0a1f5c;margin-bottom:8px">IDT Academy Ambassador Card</div>' +
    'Wannan katin shaida ne na ' + esc(d.full_name) + ', Ambassador na IDT Academy a ' + esc(d.state || 'Nigeria') + '. Ana iya tabbatar da shi ta QR code.' +
    '<div style="margin-top:12px;color:#5d6a8c;font-size:16px">This card is the property of IDT Academy. If found, please return it or visit idtacademy.com.ng.</div>' +
    '<div style="margin-top:12px;font-weight:700;color:#0a1f5c">Referral Code: ' + esc(d.referral_code) + '</div></div>' +
    '<div style="text-align:center"><img src="' + qr + '" style="width:200px;height:200px;border:4px solid #f6b800;border-radius:12px"><div style="font-size:13px;color:#5d6a8c;margin-top:4px">Scan to verify</div></div></div>' +
    '<div style="position:absolute;left:40px;right:40px;bottom:70px;display:flex;align-items:flex-end;justify-content:space-between">' +
    '<div style="text-align:center"><img src="' + SIGN + '" crossorigin="anonymous" style="height:76px;display:block;margin:0 auto"><div style="border-top:2px solid #0d1b3d;padding-top:4px;font-weight:800;font-size:18px">Comrd Haruna Lawali</div><div style="font-size:15px;color:#5d6a8c">Founder, IDT Academy</div></div>' +
    '<img src="' + STAMP + '" crossorigin="anonymous" style="height:96px">' +
    '<div style="text-align:right;font-size:16px"><div style="color:#5d6a8c">Date issued</div><div style="font-weight:800;font-size:20px">' + fmt(d.agreement_date || d.date_registered) + '</div></div></div>' +
    '<div style="position:absolute;left:0;right:0;bottom:0;height:46px;background:#0a1f5c;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:17px">idtacademy.com.ng</div></div>';
}

async function render(html) {
  const node = document.createElement('div');
  node.style.cssText = 'position:fixed;left:-9999px;top:0';
  node.innerHTML = html;
  document.body.appendChild(node);
  try {
    await Promise.all(Array.from(node.querySelectorAll('img')).map((img) => img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; })));
    const canvas = await window.html2canvas(node.firstChild, { scale: 2, useCORS: true, backgroundColor: null });
    return canvas.toDataURL('image/png');
  } finally {
    node.remove();
  }
}

export async function cardImages(d) {
  await Promise.all([loadScript(H2C), loadScript(PDF), loadScript(QR)]);
  const qr = qrData(cardLink(d.amb_card_id || ''));
  const front = await render(frontHtml(d));
  const back = await render(backHtml(d, qr));
  return { front, back };
}

function save(url, name) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function downloadCardPng(d) {
  const img = await cardImages(d);
  save(img.front, 'IDT-Ambassador-ID-Front.png');
  setTimeout(() => save(img.back, 'IDT-Ambassador-ID-Back.png'), 400);
}

export async function downloadCardPdf(d) {
  const img = await cardImages(d);
  const pdf = new window.jspdf.jsPDF({ orientation: 'l', unit: 'mm', format: [85.6, 54] });
  pdf.addImage(img.front, 'PNG', 0, 0, 85.6, 54);
  pdf.addPage([85.6, 54], 'l');
  pdf.addImage(img.back, 'PNG', 0, 0, 85.6, 54);
  pdf.save('IDT-Ambassador-ID-Card.pdf');
}
