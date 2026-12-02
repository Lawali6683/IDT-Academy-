const H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
const PDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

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

function fmtDate(v) {
  const d = v ? new Date(v) : new Date();
  return d.toLocaleDateString('en-NG', { day: '2-digit', month: 'long', year: 'numeric' });
}

function sections() {
  return [
    ['1. Nauyin Ambassador', [
      'Wakiltar IDT Academy a jiharsa, ƙaramar hukumarsa, makaranta ko al\'ummarsa.',
      'Tallata darussa da ayyukan IDT Academy ta hanyar gaskiya da mutunci.',
      'Wayar da kan mutane game da damar koyon sana\'o\'in digital.',
      'Taimakawa masu sha\'awar karatu su samu bayanan da suka dace.'
    ]],
    ['2. Ladan Ambassador', [
      'Ambassador zai samu 10% commission na kuɗin karatun duk ɗalibin da ya kawo, idan ɗalibin ya biya.',
      'Ana lissafin commission ne bisa ainihin kuɗin da IDT Academy ta karɓa.',
      'Dole ne a tabbatar da cewa ɗalibin Ambassador ne ya kawo ta hanyar referral link, code ko wata hanyar da Academy ta amince da ita.',
      'Ba za a biya commission kan ɗalibin da bai biya kuɗin karatu ba.',
      'Ana biyan commission ne ta online bisa tsarin biyan kuɗin da IDT Academy ta sanar.'
    ]],
    ['3. Dokokin Aiki', [
      'Ambassador ba zai yi amfani da ƙarya ko yaudara wajen tallata Academy ba.',
      'Ba zai karɓi kuɗin ɗalibai a madadin Academy ba sai da izini.',
      'Ba zai sauya farashin darussa ko yin alkawarin da Academy ba ta amince da shi ba.',
      'Dole ne ya kiyaye mutunci da sunan IDT Academy.',
      'Ba zai yi amfani da tambarin Academy ko bayananta wajen wani aiki ba tare da izini ba.'
    ]],
    ['4. Matsayin Ambassador', [
      'Ambassador wakilin tallata IDT Academy ne, ba ma\'aikacin gwamnati ko cikakken ma\'aikacin Academy ba.',
      'Wannan yarjejeniya ba ta ba Ambassador ikon yin magana ko ɗaukar alƙawari a madadin Academy ba tare da izini ba.',
      'Zama Ambassador ba ya nufin an ba shi albashi; ladan da aka amince da shi shi ne commission na 10%.'
    ]],
    ['5. Soke Wakilci', [
      'IDT Academy na da damar dakatar da wakilcin Ambassador idan ya karya dokokin yarjejeniyar, ya yi amfani da sunan Academy ba daidai ba, ko ya aikata zamba.'
    ]],
    ['6. Amincewa', [
      'Ta hanyar sanya hannu a ƙasa, Ambassador ya tabbatar cewa ya karanta, ya fahimta kuma ya amince da waɗannan dokoki.'
    ]]
  ];
}

function buildNode(d) {
  const body = sections().map((s) =>
    '<h3 style="margin:14px 0 6px;color:#0a1f5c;font-size:15px">' + s[0] + '</h3><ul style="margin:0;padding-left:20px">' +
    s[1].map((t) => '<li style="margin-bottom:4px">' + t + '</li>').join('') + '</ul>'
  ).join('');

  const node = document.createElement('div');
  node.style.cssText = 'position:fixed;left:-9999px;top:0;width:794px;background:#fff;color:#0d1b3d;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;padding:40px 46px;border-top:10px solid #0a1f5c';
  node.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #f6b800;padding-bottom:14px">' +
    '<img src="https://i.imgur.com/pk3ezM5.png" crossorigin="anonymous" style="height:64px">' +
    '<div style="text-align:right"><div style="font-weight:800;font-size:17px;color:#0a1f5c">IDT ACADEMY</div><div style="font-size:12px;color:#8a6500;font-weight:700">DIGITAL AMBASSADORS PROGRAM</div></div></div>' +
    '<h2 style="text-align:center;color:#0a1f5c;margin:18px 0 4px;font-size:18px">DOKOKI DA YARJEJENIYAR AMBASSADOR</h2>' +
    '<p style="text-align:center;color:#5d6a8c;margin:0 0 10px">Wannan yarjejeniya tana tsakanin IDT Academy da wanda ya amince ya zama Ambassador na Academy.</p>' +
    body +
    '<h3 style="margin:18px 0 8px;color:#0a1f5c;font-size:15px;border-top:2px solid #e3e9f8;padding-top:14px">BAYANAN AMBASSADOR</h3>' +
    '<div style="display:flex;gap:18px;align-items:flex-start">' +
    (d.photo_url ? '<img src="' + esc(d.photo_url) + '" crossorigin="anonymous" style="width:110px;height:130px;object-fit:cover;border:3px solid #f6b800;border-radius:8px">' : '') +
    '<table style="border-collapse:collapse;font-size:13px;flex:1">' +
    [['Cikakken suna', d.full_name], ['Jiha', d.state], ['Ƙaramar Hukuma', d.lga], ['Lambar waya', d.phone], ['Email', d.email], ['Ambassador ID', d.amb_card_id], ['Referral Code', d.referral_code]]
      .map((r) => '<tr><td style="padding:4px 10px 4px 0;color:#5d6a8c;white-space:nowrap">' + r[0] + ':</td><td style="padding:4px 0;font-weight:700;border-bottom:1px solid #e3e9f8">' + esc(r[1] || 'N/A') + '</td></tr>').join('') +
    '</table></div>' +
    '<div style="display:flex;gap:30px;margin-top:26px">' +
    '<div style="flex:1"><div style="font-weight:800;color:#0a1f5c">SA HANNUN JARABAWA</div><div style="margin-top:34px;border-top:1px solid #0d1b3d;padding-top:4px">Ambassador: ' + esc(d.full_name) + '</div><div style="margin-top:8px">Date: ' + fmtDate(d.agreement_date) + '</div></div>' +
    '<div style="flex:1"><div style="font-weight:800;color:#0a1f5c">A MADADIN IDT ACADEMY</div><div style="margin-top:34px;border-top:1px solid #0d1b3d;padding-top:4px">Suna: Ubaida Aliyu</div><div>Matsayi: CEO, IDT Academy</div><div style="margin-top:8px">Date: ' + fmtDate(d.agreement_date) + '</div></div></div>' +
    '<p style="text-align:center;margin-top:26px;color:#5d6a8c;font-size:12px;border-top:3px solid #f6b800;padding-top:10px">IDT Academy – Learn Beyond the Limit &nbsp;|&nbsp; https://idtacademy.com.ng</p>';
  return node;
}

async function makePdf(d) {
  await Promise.all([loadScript(H2C), loadScript(PDF)]);
  const node = buildNode(d);
  document.body.appendChild(node);
  try {
    await Promise.all(Array.from(node.querySelectorAll('img')).map((img) => img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; })));
    const canvas = await window.html2canvas(node, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
    const pdf = new window.jspdf.jsPDF('p', 'mm', 'a4');
    const pageW = 210;
    const pageH = 297;
    const imgH = (canvas.height * pageW) / canvas.width;
    const img = canvas.toDataURL('image/jpeg', 0.92);
    let left = imgH;
    let pos = 0;
    pdf.addImage(img, 'JPEG', 0, pos, pageW, imgH);
    left -= pageH;
    while (left > 0) {
      pos -= pageH;
      pdf.addPage();
      pdf.addImage(img, 'JPEG', 0, pos, pageW, imgH);
      left -= pageH;
    }
    return pdf;
  } finally {
    node.remove();
  }
}

export async function downloadAgreement(d) {
  const pdf = await makePdf(d);
  pdf.save('IDT-Ambassador-Agreement.pdf');
}

export async function viewAgreement(d) {
  const win = window.open('', '_blank');
  const pdf = await makePdf(d);
  const url = pdf.output('bloburl');
  if (win) win.location.href = url;
  else window.location.href = url;
}
