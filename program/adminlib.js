import { supabase } from '../supabase.js';

export const $ = (id) => document.getElementById(id);

export function esc(v) {
  const d = document.createElement('div');
  d.textContent = String(v == null ? '' : v);
  return d.innerHTML;
}

export function money(n) {
  return Number(n || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtDate(v) {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d.getTime()) ? d.toLocaleString('en-NG', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Unknown date';
}

export function toast(type, title, msg) {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.innerHTML = '<i class="fa-solid ' + (icons[type] || icons.info) + '"></i><div class="toast-body"><b>' + esc(title) + '</b><p>' + esc(msg) + '</p></div><button class="toast-x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>';
  const close = () => { t.classList.add('out'); setTimeout(() => t.remove(), 300); };
  t.querySelector('.toast-x').onclick = close;
  $('toastWrap').appendChild(t);
  setTimeout(close, 6000);
}

export function toggle(id, open) {
  $(id).classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
}

export function confirmBox(title, msg, label, onYes) {
  $('cfTitle').textContent = title;
  $('cfMsg').textContent = msg;
  const yes = $('cfYes');
  yes.textContent = label;
  yes.onclick = () => { toggle('cfOverlay', false); onYes(); };
  toggle('cfOverlay', true);
}

export async function api(action, extra) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    const e = new Error('auth');
    e.denied = true;
    throw e;
  }
  const res = await fetch('/api/ambadmin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify(Object.assign({ action }, extra || {}))
  });
  const out = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    const e = new Error('denied');
    e.denied = true;
    throw e;
  }
  if (!res.ok || !out.success) throw new Error(out.error || 'Request failed');
  return out;
}

function gateHtml() {
  return '<div class="overlay open" id="gate" style="align-items:center;background:var(--navy)"><form class="card login-card" id="gateForm" novalidate style="margin:16px">' +
    '<img class="logo" src="https://i.imgur.com/pk3ezM5.png" alt="IDT Academy"><h2 style="justify-content:center"><i class="fa-solid fa-user-lock"></i> Admin Login</h2>' +
    '<div class="field"><label for="gEmail">Email</label><input id="gEmail" type="email" autocomplete="email"></div>' +
    '<div class="field"><label for="gPass">Password</label><input id="gPass" type="password" autocomplete="current-password"></div>' +
    '<div class="error-box" id="gErr"></div>' +
    '<button class="btn btn-navy btn-block" id="gBtn" type="submit"><i class="fa-solid fa-right-to-bracket"></i> Login</button></form></div>';
}

export function startAdmin(onReady) {
  const logout = $('logoutBtn');
  if (logout) {
    logout.addEventListener('click', async (e) => {
      e.preventDefault();
      await supabase.auth.signOut();
      window.location.reload();
    });
  }

  const loader = $('loader');
  const done = () => loader && loader.classList.add('off');

  const showGate = (message) => {
    if (!$('gate')) {
      document.body.insertAdjacentHTML('beforeend', gateHtml());
      $('gateForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = $('gBtn');
        btn.disabled = true;
        $('gErr').style.display = 'none';
        const { error } = await supabase.auth.signInWithPassword({ email: $('gEmail').value.trim(), password: $('gPass').value });
        if (error) {
          btn.disabled = false;
          $('gErr').textContent = 'Email ko password ba daidai ba ne.';
          $('gErr').style.display = 'block';
          return;
        }
        try {
          await api('ping');
          $('gate').remove();
          onReady();
        } catch (err) {
          await supabase.auth.signOut();
          btn.disabled = false;
          $('gErr').textContent = err.denied ? 'Wannan account ba shi da izinin Admin.' : 'Akwai matsala. Sake gwadawa.';
          $('gErr').style.display = 'block';
        }
      });
    }
    if (message) {
      $('gErr').textContent = message;
      $('gErr').style.display = 'block';
    }
    done();
  };

  api('ping').then(() => { done(); onReady(); }).catch((err) => showGate(err.denied && err.message === 'denied' ? 'Wannan account ba shi da izinin Admin.' : ''));
}
