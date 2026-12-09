import { supabase } from '../supabase.js';

export { supabase };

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
  setTimeout(close, 7000);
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

export async function fetchAll(make) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await make().range(from, from + 999);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

export async function currentEmail() {
  const { data: { session } } = await supabase.auth.getSession();
  return session && session.user && session.user.email ? session.user.email : 'admin';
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

  const showGate = () => {
    if (!$('gate')) {
      document.body.insertAdjacentHTML('beforeend', gateHtml());
      $('gateForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = $('gBtn');
        const err = $('gErr');
        err.style.display = 'none';
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';
        try {
          const { data, error } = await supabase.auth.signInWithPassword({ email: $('gEmail').value.trim(), password: $('gPass').value });
          if (error || !data || !data.user) {
            err.textContent = 'Incorrect email or password.';
            err.style.display = 'block';
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Login';
            return;
          }
          $('gate').remove();
          onReady();
        } catch (ex) {
          err.textContent = 'Something went wrong. Check your connection and try again.';
          err.style.display = 'block';
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Login';
        }
      });
    }
    done();
  };

  supabase.auth.getSession().then(({ data: { session } }) => {
    if (session) {
      done();
      onReady();
    } else {
      showGate();
    }
  }).catch(showGate);
}
