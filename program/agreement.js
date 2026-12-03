const H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
const PDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const FOUNDER = 'Comrd Haruna Lawali';
const SIGN = 'https://i.imgur.com/Dn277XJ.png';
const LOGO = 'https://i.imgur.com/pk3ezM5.png';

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

function fmtDateTime(v) {
  const d = v ? new Date(v) : new Date();
  const x = isNaN(d.getTime()) ? new Date() : d;
  return x.toLocaleDateString('en-NG', { day: '2-digit', month: 'long', year: 'numeric' }) + ', ' + x.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
}

function fmtDate(v) {
  const d = v ? new Date(v) : new Date();
  return (isNaN(d.getTime()) ? new Date() : d).toLocaleDateString('en-NG', { day: '2-digit', month: 'long', year: 'numeric' });
}

const SECTIONS = [
  ['1. Responsibilities of the Ambassador', [
    'Represent IDT Academy in his or her state, local government area, school or community.',
    'Promote the courses and services of IDT Academy honestly and with integrity.',
    'Create awareness about opportunities to learn digital skills.',
    'Help interested learners get the right information.'
  ]],
  ['2. Ambassador Reward', [
    'The Ambassador earns a 10% commission on the course fee of every student he or she refers, once the student has paid.',
    'Commission is calculated on the actual amount received by IDT Academy.',
    'A student must be confirmed as referred by the Ambassador through a referral link, referral code or another method approved by the Academy.',
    'No commission is paid on a student who has not paid the course fee.',
    'Commissions are paid online according to the payment process announced by IDT Academy.'
  ]],
  ['3. Rules of Conduct', [
    'The Ambassador will not use lies or deception to promote the Academy.',
    'The Ambassador will not collect money from students on behalf of the Academy without permission.',
    'The Ambassador will not change course prices or make promises the Academy has not approved.',
    'The Ambassador must protect the dignity and name of IDT Academy.',
    'The Ambassador will not use the Academy logo or information for any other purpose without permission.'
  ]],
  ['4. Status of the Ambassador', [
    'The Ambassador is a promotional representative of IDT Academy, not a government employee or a full employee of the Academy.',
    'This agreement does not allow the Ambassador to speak or make commitments on behalf of the Academy without permission.',
    'Being an Ambassador does not mean receiving a salary. The agreed reward is the 10% commission.'
  ]],
  ['5. Termination', [
    'IDT Academy may suspend or end an Ambassador\'s representation if the Ambassador breaks this agreement, misuses the Academy name or commits fraud.'
  ]],
  ['6. Acceptance', [
    'By registering as an Ambassador, ticking the acceptance box and submitting the registration form, the Ambassador confirms that he or she has read, understood and agreed to these rules.'
  ]],
  ['7. Electronic Signature and Evidence', [
    'The Ambassador accepted this agreement electronically at registration. Ticking the acceptance box and submitting the registration form is the Ambassador\'s electronic signature, and no handwritten signature is required for this agreement to take effect.',
    'The Ambassador\'s photograph, personal details, Ambassador ID and the date and time of registration shown on this document and recorded in the IDT Academy system are kept as evidence of identity and consent.'
  ]]
];

function sectionHtml(s) {
  return '<h3 style="margin:14px 0 6px;color:#0a1f5c;font-size:16px">' + s[0] + '</h3><ul style="margin:0;padding-left:22px">' +
    s[1].map((t) => '<li style="margin-bottom:4px">' + t + '</li>').join('') + '</ul>';
}

function shell(inner, n) {
  return '<div style="position:fixed;left:-9999px;top:0;width:794px;height:1123px;box-sizing:border-box;background:#fff;color:#0d1b3d;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;padding:40px 56px 0;border-top:12px solid #0a1f5c;display:flex;flex-direction:column;overflow:hidden">' +
    '<img src="' + LOGO + '" crossorigin="anonymous" style="position:absolute;left:50%;top:50%;width:480px;margin:-190px 0 0 -240px;opacity:0.05">' +
    '<div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #f6b800;padding-bottom:14px"><img src="' + LOGO + '" crossorigin="anonymous" style="height:64px"><div style="text-align:right"><div style="font-weight:800;font-size:18px;color:#0a1f5c">IDT ACADEMY</div><div style="font-size:12px;color:#8a6500;font-weight:700;letter-spacing:1px">DIGITAL AMBASSADORS PROGRAM</div></div></div>' +
    '<div style="position:relative;flex:1">' + inner + '</div>' +
    '<div style="position:relative;border-top:3px solid #f6b800;padding:12px 0 18px;display:flex;justify-content:space-between;font-size:12px;color:#5d6a8c"><span>IDT Academy – Learn Beyond the Limit &nbsp;|&nbsp; https://idtacademy.com.ng</span><span>Page ' + n + ' of 2</span></div></div>';
}

function pageOne() {
  return '<h2 style="text-align:center;color:#0a1f5c;margin:26px 0 6px;font-size:21px;letter-spacing:0.5px">AMBASSADOR RULES AND AGREEMENT</h2>' +
    '<p style="text-align:center;color:#5d6a8c;margin:0 0 6px">This agreement is between IDT Academy and the person who has agreed to become an Ambassador of the Academy.</p>' +
    SECTIONS.slice(0, 4).map(sectionHtml).join('');
}

function pageTwo(d) {
  const rows = [['Full name', d.full_name], ['State', d.state], ['Local Government', d.lga], ['Phone number', d.phone], ['Email', d.email], ['Ambassador ID', d.amb_card_id], ['Referral code', d.referral_code]]
    .map((r) => '<tr><td style="padding:5px 12px 5px 0;color:#5d6a8c;white-space:nowrap">' + r[0] + ':</td><td style="padding:5px 0;font-weight:700;border-bottom:1px solid #e3e9f8">' + esc(r[1] || 'N/A') + '</td></tr>').join('');
  const photo = d.photo_url ? '<img src="' + esc(d.photo_url) + '" crossorigin="anonymous" style="width:120px;height:146px;object-fit:cover;border:3px solid #f6b800;border-radius:8px;flex:0 0 auto">' : '';
  return SECTIONS.slice(4).map(sectionHtml).join('') +
    '<h3 style="margin:20px 0 10px;color:#0a1f5c;font-size:16px;border-top:2px solid #e3e9f8;padding-top:14px">AMBASSADOR DETAILS</h3>' +
    '<div style="display:flex;gap:20px;align-items:flex-start">' + photo + '<table style="border-collapse:collapse;flex:1;font-size:14px">' + rows + '</table></div>' +
    '<div style="display:flex;gap:40px;margin-top:26px">' +
    '<div style="flex:1"><div style="font-weight:800;color:#0a1f5c;font-size:13px;letter-spacing:0.5px">AMBASSADOR (ELECTRONIC SIGNATURE)</div><div style="height:64px;display:flex;align-items:flex-end"><span style="font-family:\'Brush Script MT\',\'Segoe Script\',\'Lucida Handwriting\',cursive;font-size:30px;color:#0a1f5c;line-height:1">' + esc(d.full_name) + '</span></div><div style="border-top:1px solid #0d1b3d;padding-top:5px;font-weight:700">' + esc(d.full_name) + '</div><div style="margin-top:6px;color:#5d6a8c">Accepted electronically: ' + fmtDateTime(d.agreement_date || d.date_registered) + '</div><div style="display:inline-block;margin-top:8px;border:2px solid #0f9f6e;color:#0f9f6e;font-weight:800;font-size:12px;padding:3px 10px;border-radius:6px">ACCEPTED • ID ' + esc(d.amb_card_id || 'N/A') + '</div></div>' +
    '<div style="flex:1"><div style="font-weight:800;color:#0a1f5c;font-size:13px;letter-spacing:0.5px">ON BEHALF OF IDT ACADEMY</div><div style="height:64px;display:flex;align-items:flex-end"><img src="' + SIGN + '" crossorigin="anonymous" style="max-height:62px;max-width:200px"></div><div style="border-top:1px solid #0d1b3d;padding-top:5px;font-weight:700">' + FOUNDER + '</div><div>Founder, IDT Academy</div><div style="margin-top:6px;color:#5d6a8c">Date: ' + fmtDate(d.agreement_date || d.date_registered) + '</div></div></div>';
}

async function renderPage(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  const node = wrap.firstChild;
  document.body.appendChild(node);
  try {
    await Promise.all(Array.from(node.querySelectorAll('img')).map((img) => img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; })));
    const canvas = await window.html2canvas(node, { scale: 2, useCORS: true, backgroundColor: '#ffffff', width: 794, height: 1123, windowWidth: 794 });
    return canvas.toDataURL('image/jpeg', 0.93);
  } finally {
    node.remove();
  }
}

async function makePdf(d) {
  await Promise.all([loadScript(H2C), loadScript(PDF)]);
  const first = await renderPage(shell(pageOne(), 1));
  const second = await renderPage(shell(pageTwo(d), 2));
  const pdf = new window.jspdf.jsPDF('p', 'mm', 'a4');
  pdf.addImage(first, 'JPEG', 0, 0, 210, 297);
  pdf.addPage('a4', 'p');
  pdf.addImage(second, 'JPEG', 0, 0, 210, 297);
  return pdf;
}

export async function downloadAgreement(d) {
  const pdf = await makePdf(d);
  pdf.save('IDT-Ambassador-Agreement.pdf');
}

export async function viewAgreement(d) {
  const win = window.open('', '_blank');
  try {
    const pdf = await makePdf(d);
    const url = pdf.output('bloburl');
    if (win) win.location.href = url;
    else window.location.href = url;
  } catch (err) {
    if (win) win.close();
    throw err;
  }
}
