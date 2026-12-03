import { supabase } from './supabase.js';

const VIDEO_LINKS = {
  promo: 'https://youtu.be/-zyW9mzwAkM?si=FJ13206GZ3MnKctO',
  teaching: 'https://youtu.be/-zyW9mzwAkM?si=FJ13206GZ3MnKctO',
  orientation: 'https://youtu.be/-zyW9mzwAkM?si=FJ13206GZ3MnKctO'
};

const CATEGORIES = {
  '1': 'Technology & Computing',
  '2': 'Vocational & Agricultural Skills',
  '3': 'Health & Community Wellness',
  '4': '2-Year Diploma Program'
};

const PLACEHOLDER_IMG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs><rect width="600" height="420" fill="url(#g)"/><circle cx="300" cy="180" r="64" fill="rgba(255,255,255,.18)"/><text x="300" y="300" fill="#ffffff" font-family="Arial, sans-serif" font-size="34" font-weight="bold" text-anchor="middle">IDT Academy</text></svg>');

const IMG_ERR = "if(this.dataset.o&&!this.dataset.d){this.dataset.d=1;this.removeAttribute('srcset');this.src=this.dataset.o}else{this.onerror=null;this.src='" + PLACEHOLDER_IMG + "'}";

const state = {
  courses: [],
  coursesDone: false,
  windowLoaded: false,
  currentCourse: null,
  loaderHidden: false
};

const $ = (id) => document.getElementById(id);

function safe(fn) {
  try {
    const r = fn();
    if (r && typeof r.catch === 'function') r.catch(() => {});
  } catch (e) {}
}

function onReady(fn) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => safe(fn), { once: true });
  else safe(fn);
}

const store = {
  get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  sget(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } },
  sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
};

function escapeHtml(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function formatNaira(n) {
  const num = Number(n);
  return isNaN(num) ? '0' : num.toLocaleString('en-NG');
}

function imgurSized(url, size) {
  const m = /^https:\/\/i\.imgur\.com\/([A-Za-z0-9]{7})\.(jpe?g|png)$/i.exec(String(url || ''));
  return m ? 'https://i.imgur.com/' + m[1] + size + '.' + m[2] : '';
}

function cssUrl(u) {
  return "url('" + String(u).replace(/[\\'"()\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase()) + "')";
}

function loadLateStyles() {
  ['https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&display=swap'].forEach((href) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  });
}

let loaderTimer = 0;
let loaderSafety = 0;

function startLoader() {
  const loader = $('idt-loader-2');
  if (loader) loader.classList.remove('idt-hide');
  const n = $('i2num');
  let c = 0;
  clearInterval(loaderTimer);
  loaderTimer = setInterval(() => {
    c = Math.min(c + 3, 99);
    if (n) n.textContent = String(c);
    if (c >= 99) clearInterval(loaderTimer);
  }, 84);
  loaderSafety = setTimeout(hideLoader, 6000);
}

function hideLoader() {
  if (state.loaderHidden) return;
  state.loaderHidden = true;
  clearInterval(loaderTimer);
  clearTimeout(loaderSafety);
  const n = $('i2num');
  if (n) n.textContent = '100';
  const loader = $('idt-loader-2');
  if (loader) loader.classList.add('idt-hide');
}

function maybeHideLoader() {
  if (state.loaderHidden || !state.coursesDone) return;
  if (state.windowLoaded) setTimeout(hideLoader, 400);
  else setTimeout(hideLoader, 3500);
}

function showToast(title, message, type) {
  const wrap = $('toastWrap');
  if (!wrap) return;
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = '<i class="fa-solid ' + (icons[type] || icons.info) + '"></i><div><b>' + escapeHtml(title) + '</b><p>' + escapeHtml(message) + '</p></div>';
  wrap.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 320);
  }, 4200);
}

function getRefFromUrl() {
  const m = window.location.href.match(/\/ref\/([A-Za-z0-9_-]+)/);
  if (m && m[1]) return m[1];
  try {
    const q = (new URLSearchParams(window.location.search).get('ref') || '').trim();
    if (q) return q;
    const hm = (window.location.hash || '').match(/ref[=\/]([A-Za-z0-9_-]+)/);
    if (hm && hm[1]) return hm[1];
  } catch (e) {}
  return '';
}

function savedRef() {
  return store.get('idt_ref') || store.sget('idt_ref_session');
}

function handleRefCode() {
  const ref = getRefFromUrl();
  if (ref) {
    store.set('idt_ref', ref);
    store.sset('idt_ref_session', ref);
    try {
      const u = new URL(window.location.href);
      window.history.replaceState({}, document.title, u.origin + u.pathname.split('/ref/')[0].replace(/\/+$/, '') + '/');
    } catch (e) {}
  }
}

function buildRegisterUrl(course) {
  let url = 'register.html?' +
    'course_id=' + encodeURIComponent(course.id || '') +
    '&course_number=' + encodeURIComponent(course.course_number || '') +
    '&course_name=' + encodeURIComponent(course.course_name || '') +
    '&price=' + encodeURIComponent(course.price || '') +
    '&info=' + encodeURIComponent(course.info_text || '') +
    '&image=' + encodeURIComponent(course.image_url || '');
  const ref = savedRef();
  if (ref) url += '&ref=' + encodeURIComponent(ref);
  return url;
}

function cardHTML(course) {
  const catName = CATEGORIES[String(course.category)] || 'Course';
  const desc = String(course.info_text || '').replace(/\s+/g, ' ').trim();
  const shortDesc = desc.length > 110 ? desc.slice(0, 110) + '...' : desc;
  const priceTag = String(course.category) === '4' ? 'Per Year' : 'One-time';
  const full = course.image_url || '';
  const large = imgurSized(full, 'l');
  const medium = imgurSized(full, 'm');
  const imgSrc = large || full || PLACEHOLDER_IMG;
  const srcset = large ? ' srcset="' + escapeHtml(medium) + ' 320w, ' + escapeHtml(large) + ' 640w" sizes="290px"' : '';
  const dataO = large ? ' data-o="' + escapeHtml(full) + '"' : '';
  const bg = medium || full;
  const bgStyle = bg ? ' style="--bg:' + escapeHtml(cssUrl(bg)) + '"' : '';
  return '<div class="course-card" data-id="' + escapeHtml(course.id) + '">' +
    '<div class="c-img"' + bgStyle + '>' +
      '<img src="' + escapeHtml(imgSrc) + '"' + srcset + dataO + ' width="290" height="218" alt="' + escapeHtml(course.course_name || 'Course') + '" loading="lazy" decoding="async" onerror="' + IMG_ERR + '">' +
    '</div>' +
    '<div class="c-meta">' +
      '<span class="c-badge"><i class="fa-solid fa-layer-group"></i> ' + escapeHtml(catName) + '</span>' +
      '<span class="c-num">#' + escapeHtml(course.course_number || '') + '</span>' +
    '</div>' +
    '<div class="c-body">' +
      '<h4>' + escapeHtml(course.course_name || 'Untitled Course') + '</h4>' +
      '<p class="c-desc">' + escapeHtml(shortDesc) + '</p>' +
      '<div class="c-price">' +
        '<b><i class="fa-solid fa-naira-sign"></i>' + formatNaira(course.price) + '</b>' +
        '<span>' + priceTag + '</span>' +
      '</div>' +
      '<div class="c-actions">' +
        '<button class="btn btn-view" data-action="view"><i class="fa-solid fa-eye"></i> View</button>' +
        '<button class="btn btn-start" data-action="start"><i class="fa-solid fa-rocket"></i> Start</button>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function emptyBlock() {
  let el = $('allEmpty');
  if (el) return el;
  const head = document.querySelector('#courses .section-head') || document.body;
  el = document.createElement('div');
  el.id = 'allEmpty';
  el.className = 'all-empty';
  el.innerHTML = '<i class="fa-solid fa-hourglass-half"></i><h3>Courses Coming Soon</h3><p>We are preparing our courses right now. Check back soon — new courses will appear here automatically.</p>';
  head.parentNode.appendChild(el);
  return el;
}

function parseCourses(rows) {
  const list = (rows || []).map((row) => {
    let data = row.course_data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) {}
    }
    return data || {};
  }).filter((c) => c && c.id);
  list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  return list;
}

function fetchCourses() {
  return Promise.resolve(supabase.from('courses').select('*'));
}

function renderCourses(list) {
  state.courses = list;
  const grouped = { '1': [], '2': [], '3': [], '4': [] };
  list.forEach((c) => {
    const cat = String(c.category || '1');
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(c);
  });
  let any = false;
  ['1', '2', '3', '4'].forEach((cat) => {
    const sec = document.querySelector('.ps-' + cat);
    const row = $('row-' + cat);
    const empty = $('empty-' + cat);
    const count = $('count-' + cat);
    const items = grouped[cat] || [];
    if (!items.length) {
      if (sec) sec.classList.add('hidden');
      if (row) row.innerHTML = '';
      if (empty) empty.classList.add('hidden');
      if (count) count.textContent = '0 courses';
      return;
    }
    any = true;
    if (sec) sec.classList.remove('hidden');
    if (count) count.textContent = items.length + (items.length === 1 ? ' course' : ' courses');
    if (row) row.innerHTML = items.map(cardHTML).join('');
    if (empty) empty.classList.add('hidden');
  });
  const block = $('allEmpty');
  if (!any) emptyBlock().classList.remove('hidden');
  else if (block) block.classList.add('hidden');
  if (list.length) bindRows();
}

function renderCoursesFailed(err) {
  showToast('Load Failed', (err && err.message) || 'Could not load courses. Please check your connection.', 'error');
  ['1', '2', '3', '4'].forEach((cat) => {
    const sec = document.querySelector('.ps-' + cat);
    if (sec) sec.classList.add('hidden');
  });
  const el = emptyBlock();
  const p = el.querySelector('p');
  if (p) p.textContent = 'Courses could not be loaded right now. Please refresh the page.';
  el.classList.remove('hidden');
}

let resolveCourses = () => {};
const coursesReady = new Promise((resolve) => { resolveCourses = resolve; });

async function loadCourses(pending) {
  try {
    const res = await pending;
    if (res.error) throw res.error;
    renderCourses(parseCourses(res.data));
  } catch (err) {
    safe(() => renderCoursesFailed(err));
  } finally {
    state.coursesDone = true;
    resolveCourses(state.courses.slice());
    maybeHideLoader();
  }
}

function bindRows() {
  document.querySelectorAll('.h-row').forEach((row) => {
    if (row.dataset.bound) return;
    row.dataset.bound = '1';
    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;
    row.addEventListener('mousedown', (e) => {
      if (e.target.closest('.btn')) return;
      isDown = true;
      moved = false;
      startX = e.pageX - row.offsetLeft;
      startScroll = row.scrollLeft;
      row.classList.add('dragging');
    });
    row.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      const walk = (e.pageX - row.offsetLeft - startX) * 1.2;
      if (Math.abs(walk) > 6) moved = true;
      row.scrollLeft = startScroll - walk;
    });
    const stop = () => {
      isDown = false;
      row.classList.remove('dragging');
    };
    row.addEventListener('mouseup', stop);
    row.addEventListener('mouseleave', stop);
    row.addEventListener('touchstart', () => row.classList.remove('dragging'), { passive: true });
    row.addEventListener('click', (e) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
        return;
      }
      const btn = e.target.closest('.btn');
      const card = e.target.closest('.course-card');
      if (!btn || !card) return;
      const course = state.courses.find((c) => String(c.id) === String(card.dataset.id));
      if (!course) return;
      if (btn.dataset.action === 'view') openCourseModal(course);
      else if (btn.dataset.action === 'start') window.location.href = buildRegisterUrl(course);
    });
  });
  document.querySelectorAll('.scroll-btn').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      const row = $(btn.dataset.target);
      if (row) row.scrollBy({ left: Number(btn.dataset.scroll || 1) * 320, behavior: 'smooth' });
    });
  });
}

function openCourseModal(course) {
  const modal = $('courseModal');
  const img = $('mImg');
  state.currentCourse = course;
  const cat = $('mCatText');
  if (cat) cat.textContent = CATEGORIES[String(course.category)] || 'Course';
  if (img) {
    const big = imgurSized(course.image_url, 'h');
    let triedFull = false;
    img.onerror = function () {
      if (!triedFull && big && course.image_url) {
        triedFull = true;
        this.src = course.image_url;
        return;
      }
      this.onerror = null;
      this.src = PLACEHOLDER_IMG;
    };
    img.src = big || course.image_url || PLACEHOLDER_IMG;
  }
  const num = $('mNum');
  if (num) num.textContent = '#' + (course.course_number || '');
  const name = $('mName');
  if (name) name.textContent = course.course_name || 'Untitled Course';
  const info = $('mInfo');
  if (info) {
    info.textContent = course.info_text || '';
    info.classList.remove('hidden');
  }
  const price = $('mPrice');
  if (price) price.textContent = formatNaira(course.price);
  if (modal) modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCourseModal() {
  const modal = $('courseModal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
  state.currentCourse = null;
}

function setupCourseSearch() {
  const head = document.querySelector('#courses .section-head');
  if (!head) return;
  let input = $('courseSearch');
  let box = $('courseSearchResults');
  if (!input || !box) {
    const old = document.querySelector('.course-search-wrap');
    if (old) old.remove();
    const wrap = document.createElement('div');
    wrap.className = 'course-search-wrap';
    wrap.innerHTML = '<div class="course-search-box">' +
      '<i class="fa-solid fa-magnifying-glass srch-ico"></i>' +
      '<input type="text" id="courseSearch" class="course-search-input" placeholder="Search for a course... e.g. Web Development" autocomplete="off">' +
      '<button type="button" class="course-search-clear" id="courseSearchClear" aria-label="Clear search"><i class="fa-solid fa-xmark"></i></button>' +
      '</div>' +
      '<div class="course-search-results" id="courseSearchResults"></div>';
    head.insertAdjacentElement('afterend', wrap);
    input = $('courseSearch');
    box = $('courseSearchResults');
  }
  if (!input || !box) return;
  const clear = $('courseSearchClear');
  let timer = 0;
  const hide = () => box.classList.remove('open');
  const go = (course) => { window.location.href = buildRegisterUrl(course); };
  const note = (icon, text) => {
    box.innerHTML = '<div class="csr-empty"><i class="fa-solid ' + icon + '"></i>' + text + '</div>';
    box.classList.add('open');
  };

  function render(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) {
      box.classList.remove('open');
      box.innerHTML = '';
      return;
    }
    if (!state.coursesDone) return note('fa-hourglass-half', 'Courses are still loading. Please try again in a moment.');
    if (!state.courses.length) return note('fa-magnifying-glass-minus', 'No courses available right now. Check back soon.');
    const matches = state.courses.filter((c) =>
      String(c.course_name || '').toLowerCase().includes(q) ||
      String(c.info_text || '').toLowerCase().includes(q) ||
      String(c.course_number || '').toLowerCase().includes(q) ||
      String(CATEGORIES[String(c.category)] || '').toLowerCase().includes(q)
    ).slice(0, 8);
    if (!matches.length) return note('fa-magnifying-glass-minus', 'No courses found for "' + escapeHtml(query.trim()) + '". Try a different course name.');
    box.innerHTML = matches.map((c) => {
      const medium = imgurSized(c.image_url, 'm');
      const priceTag = String(c.category) === '4' ? 'Per Year' : 'One-time';
      return '<div class="csr-item" data-id="' + escapeHtml(c.id) + '">' +
        '<img class="csr-img" src="' + escapeHtml(medium || c.image_url || PLACEHOLDER_IMG) + '"' + (medium ? ' data-o="' + escapeHtml(c.image_url) + '"' : '') + ' alt="' + escapeHtml(c.course_name || 'Course') + '" loading="lazy" decoding="async" onerror="' + IMG_ERR + '">' +
        '<div class="csr-body"><h5>' + escapeHtml(c.course_name || 'Untitled Course') + '</h5><span>' + escapeHtml(CATEGORIES[String(c.category)] || 'Course') + '</span></div>' +
        '<span class="csr-price"><i class="fa-solid fa-naira-sign"></i>' + formatNaira(c.price) + ' <small style="font-weight:500;color:#8b84a8">/ ' + priceTag + '</small></span>' +
        '<i class="fa-solid fa-arrow-right csr-arrow"></i>' +
      '</div>';
    }).join('');
    box.classList.add('open');
    box.querySelectorAll('.csr-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const c = state.courses.find((x) => String(x.id) === String(item.dataset.id));
        if (c) go(c);
      });
    });
  }

  input.addEventListener('input', () => {
    if (clear) clear.classList.toggle('show', !!input.value);
    clearTimeout(timer);
    timer = setTimeout(() => render(input.value), 180);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = input.value.trim().toLowerCase();
      if (!q) return;
      const first = state.courses.find((c) => String(c.course_name || '').toLowerCase().includes(q));
      if (first) go(first);
    } else if (e.key === 'Escape') {
      hide();
      input.blur();
    }
  });
  input.addEventListener('focus', () => {
    if (input.value.trim()) render(input.value);
  });
  if (clear) {
    clear.addEventListener('click', () => {
      input.value = '';
      clear.classList.remove('show');
      hide();
      input.focus();
    });
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.course-search-wrap')) hide();
  });
}

function setupMenu() {
  const burger = $('burgerBtn');
  const menu = $('spanMenu');
  const close = $('spanClose');
  const openMenu = () => {
    if (menu) menu.classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  const closeMenu = () => {
    if (menu) menu.classList.remove('open');
    document.body.style.overflow = '';
    if (burger) burger.classList.remove('open');
  };
  if (burger) {
    burger.addEventListener('click', () => {
      if (menu && menu.classList.contains('open')) closeMenu();
      else {
        openMenu();
        burger.classList.add('open');
      }
    });
  }
  if (close) close.addEventListener('click', closeMenu);
  if (menu) menu.querySelectorAll('.span-links a').forEach((a) => a.addEventListener('click', closeMenu));

  const modal = $('courseModal');
  const modalClose = $('modalClose');
  const start = $('mStart');
  if (modalClose) modalClose.addEventListener('click', closeCourseModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeCourseModal(); });
  if (start) {
    start.addEventListener('click', () => {
      if (state.currentCourse) window.location.href = buildRegisterUrl(state.currentCourse);
    });
  }
  const bannerClose = $('refBannerClose');
  if (bannerClose) {
    bannerClose.addEventListener('click', () => {
      const b = $('refBanner');
      if (b) b.classList.remove('show');
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (modal && modal.classList.contains('open')) closeCourseModal();
    if (menu && menu.classList.contains('open')) closeMenu();
  });
}

function setupPage() {
  const topbar = $('topbar');
  if (topbar) {
    window.addEventListener('scroll', () => {
      topbar.classList.toggle('scrolled', window.scrollY > 30);
    }, { passive: true });
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      let target = null;
      try { target = document.querySelector(id); } catch (err) {}
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
  const brand = document.querySelector('.topbar .brand');
  if (brand) {
    const goHome = () => { location.href = brand.getAttribute('data-href') || 'index.html'; };
    brand.addEventListener('click', goHome);
    brand.addEventListener('keydown', (e) => { if (e.key === 'Enter') goHome(); });
  }
  const here = window.location.href;
  const c1 = document.querySelector('link[rel="canonical"]');
  const c2 = document.querySelector('meta[property="og:url"]');
  const c3 = document.querySelector('meta[name="twitter:url"]');
  if (c1) c1.setAttribute('href', here);
  if (c2) c2.setAttribute('content', here);
  if (c3) c3.setAttribute('content', here);
}

function setupInstall() {
  const LOGO = 'https://i.imgur.com/oyqM5oF.png';
  const HIDE_KEY = 'idt_pwa_installed';
  let deferred = null;
  let btn = null;
  const ua = navigator.userAgent || '';
  const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const isIos = () => /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = () => /android/i.test(ua);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  function create() {
    if (btn) return btn;
    btn = document.createElement('button');
    btn.className = 'idt-pwa-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Install IDT Academy App');
    btn.innerHTML = '<i class="fa-solid fa-mobile-screen-button"></i><span>Install App</span>';
    btn.addEventListener('click', onClick);
    const burger = $('burgerBtn');
    if (burger && burger.parentNode) burger.parentNode.insertBefore(btn, burger);
    else {
      btn.classList.add('idt-pwa-float');
      document.body.appendChild(btn);
    }
    return btn;
  }

  function show() {
    if (isStandalone()) {
      store.set(HIDE_KEY, '1');
      return;
    }
    if (store.get(HIDE_KEY) === '1') return;
    create();
    requestAnimationFrame(() => { if (btn) btn.classList.remove('idt-pwa-hide'); });
  }

  function hide() {
    if (btn) btn.classList.add('idt-pwa-hide');
  }

  const step = (icon, title, text) => '<div class="idt-pwa-step"><i class="fa-solid ' + icon + '"></i><div><b>' + title + '</b><span>' + text + '</span></div></div>';

  function modal(kind) {
    const old = document.querySelector('.idt-pwa-back');
    if (old) old.remove();
    const back = document.createElement('div');
    back.className = 'idt-pwa-back';
    let body;
    if (kind === 'ios') {
      body = step('fa-share-nodes', 'Step 1', 'Tap the Share button (the square with an arrow pointing up) at the bottom of Safari.') +
        step('fa-plus', 'Step 2', 'Scroll down and tap "Add to Home Screen".') +
        step('fa-circle-check', 'Step 3', 'Tap "Add". The IDT Academy app will appear on your home screen.');
    } else if (kind === 'android') {
      body = step('fa-bars', 'Step 1', 'Tap the three-dot menu (⋮) at the top right corner of your browser.') +
        step('fa-mobile-screen', 'Step 2', 'Tap "Add to Home screen" or "Install app".') +
        step('fa-circle-check', 'Step 3', 'Tap "Install". The IDT Academy app will appear on your home screen.');
    } else {
      body = step('fa-circle-down', 'Step 1', 'Look for the install icon (a screen with a down arrow) at the right side of your browser address bar and click it.') +
        step('fa-bars', 'Step 2', 'Or open the browser menu (three dots) and click "Install IDT Academy" or "Save and install".') +
        step('fa-circle-check', 'Step 3', 'The IDT Academy app will be installed on your device.');
    }
    back.innerHTML = '<div class="idt-pwa-modal"><div class="idt-pwa-modal-head"><img src="' + LOGO + '" alt="IDT Academy"><div><b>Install IDT Academy App</b><small>Add the app to your device home screen</small></div></div>' +
      '<div class="idt-pwa-modal-body">' + body + '</div><div class="idt-pwa-modal-foot"><button type="button" class="idt-pwa-close-btn">Got It</button></div></div>';
    back.addEventListener('click', (e) => { if (e.target === back) back.classList.remove('open'); });
    back.querySelector('.idt-pwa-close-btn').addEventListener('click', () => back.classList.remove('open'));
    document.body.appendChild(back);
    return back;
  }

  function onClick() {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then((choice) => {
        if (choice && choice.outcome === 'accepted') hide();
        deferred = null;
      }).catch(() => { deferred = null; });
      return;
    }
    modal(isIos() ? 'ios' : isAndroid() ? 'android' : 'desktop').classList.add('open');
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    show();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    hide();
    store.set(HIDE_KEY, '1');
  });
  show();
}

function setupSkillsLab() {
  const lab = $('skLab');
  if (!lab) return;
  const tabs = Array.from(lab.querySelectorAll('.sk-tab'));
  const panels = Array.from(lab.querySelectorAll('.sk-panel'));
  if (!tabs.length) return;
  let cur = 0;
  let idle = 0;
  function show(i) {
    cur = (i + tabs.length) % tabs.length;
    panels.forEach((p, k) => p.classList.toggle('on', k === cur));
    tabs.forEach((t, k) => {
      t.classList.remove('on');
      t.setAttribute('aria-selected', k === cur ? 'true' : 'false');
    });
    void lab.offsetWidth;
    tabs[cur].classList.add('on');
  }
  function hold(ms) {
    lab.classList.add('paused');
    clearTimeout(idle);
    idle = setTimeout(() => {
      lab.classList.remove('paused');
      show(cur);
    }, ms);
  }
  lab.classList.add('js');
  show(0);
  tabs.forEach((t, k) => t.addEventListener('click', () => {
    show(k);
    hold(10000);
  }));
  lab.addEventListener('animationend', (e) => {
    if (e.animationName === 'skProg' && !lab.classList.contains('paused')) show(cur + 1);
  });
  lab.addEventListener('mouseenter', () => {
    lab.classList.add('paused');
    clearTimeout(idle);
  });
  lab.addEventListener('mouseleave', () => hold(1200));
  lab.addEventListener('touchstart', () => hold(9000), { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => {
      en.forEach((x) => {
        if (x.isIntersecting) {
          if (!lab.classList.contains('live')) {
            lab.classList.add('live');
            show(cur);
          }
        } else {
          lab.classList.remove('live');
        }
      });
    }, { threshold: 0.25 }).observe(lab);
  } else {
    lab.classList.add('live');
  }
}

const PV_CATS = {
  '1': 'Technology & Computing',
  '2': 'Vocational & Agricultural',
  '3': 'Health & Wellness',
  '4': '2-Year Diploma'
};

const FALLBACK_POSTER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c1d95"/><stop offset="1" stop-color="#0e7490"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><text x="320" y="190" fill="#fff" font-family="Arial,sans-serif" font-size="30" font-weight="bold" text-anchor="middle">IDT Academy</text></svg>'
);

function setDeviceClass() {
  const ua = navigator.userAgent || '';
  const mobile = /android|iphone|ipad|ipod|mobile/i.test(ua) || (window.matchMedia && matchMedia('(pointer:coarse) and (max-width:900px)').matches);
  document.documentElement.classList.add(mobile ? 'idt-mob' : 'idt-desk');
  if (/android/i.test(ua)) document.documentElement.classList.add('idt-android');
}

function ytId(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  const ok = (v) => (/^[\w-]{11}$/.test(v || '') ? v : '');
  if (ok(s)) return s;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
    const h = u.hostname.replace(/^(www|m|music)\./, '');
    if (h === 'youtu.be') return ok(u.pathname.slice(1).split('/')[0]);
    if (h.endsWith('youtube.com') || h.endsWith('youtube-nocookie.com')) {
      const v = ok(u.searchParams.get('v'));
      if (v) return v;
      const m = u.pathname.match(/\/(embed|shorts|live|v)\/([\w-]{11})/);
      if (m) return ok(m[2]);
    }
  } catch (e) {}
  return '';
}

const posterUrl = (id, small) => 'https://i.ytimg.com/vi/' + id + (small ? '/mqdefault.jpg' : '/hqdefault.jpg');

function imgFallback(img) {
  if (!img || String(img.src).indexOf('data:') === 0) return;
  const m = /\/vi\/([\w-]{11})\//.exec(img.src);
  if (m && !img.dataset.f && img.src.indexOf('mqdefault') === -1) {
    img.dataset.f = '1';
    img.src = 'https://i.ytimg.com/vi/' + m[1] + '/mqdefault.jpg';
  } else {
    img.src = FALLBACK_POSTER;
  }
}

let ytPromise = null;

function loadYT() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytPromise) return ytPromise;
  ytPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try { if (typeof prev === 'function') prev(); } catch (e) {}
      resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => { ytPromise = null; reject(new Error('yt-load')); };
    document.head.appendChild(s);
    setTimeout(() => {
      if (!(window.YT && window.YT.Player)) {
        ytPromise = null;
        reject(new Error('yt-timeout'));
      }
    }, 15000);
  });
  return ytPromise;
}

let activePlayer = null;

function createPlayer(host, id, opts) {
  opts = opts || {};
  const vp = document.createElement('div');
  vp.className = 'vp';
  vp.innerHTML =
    '<div class="vp-stage"></div>' +
    '<div class="vp-shield"></div>' +
    '<div class="vp-poster"><img alt="" decoding="async"><button type="button" class="vp-play" aria-label="Play video"><i class="fa-solid fa-play"></i></button></div>' +
    '<span class="vp-spin" aria-hidden="true"></span>' +
    '<span class="vp-brand"><i class="fa-solid fa-graduation-cap"></i> IDT ACADEMY</span>' +
    '<div class="vp-bar">' +
      '<button type="button" data-a="toggle" aria-label="Pause"><i class="fa-solid fa-pause"></i></button>' +
      '<button type="button" data-a="mute" aria-label="Mute"><i class="fa-solid fa-volume-high"></i></button>' +
      '<span class="vp-spacer"></span>' +
      '<button type="button" data-a="fs" aria-label="Fullscreen"><i class="fa-solid fa-expand"></i></button>' +
    '</div>' +
    '<div class="vp-msg" hidden></div>';
  const stage = vp.querySelector('.vp-stage');
  const mount = document.createElement('div');
  stage.appendChild(mount);
  const poster = vp.querySelector('.vp-poster img');
  poster.onerror = function () { imgFallback(this); };
  poster.src = posterUrl(id);
  host.appendChild(vp);

  let player = null;
  let ready = false;
  let wantPlay = false;
  let playing = false;
  let destroyed = false;
  let waitTimer = 0;
  const msg = vp.querySelector('.vp-msg');
  const showMsg = (t) => { msg.textContent = t; msg.hidden = false; };

  function startWait() {
    vp.classList.add('vp-wait');
    clearTimeout(waitTimer);
    waitTimer = setTimeout(() => {
      if (!playing && !destroyed) {
        wantPlay = false;
        vp.classList.remove('vp-wait');
        showMsg('Slow connection. Tap the video to try again.');
      }
    }, 30000);
  }

  function stopWait() {
    clearTimeout(waitTimer);
    vp.classList.remove('vp-wait');
  }

  function setIcons() {
    const t = vp.querySelector('[data-a="toggle"] i');
    if (t) t.className = 'fa-solid ' + (playing ? 'fa-pause' : 'fa-play');
    const m = vp.querySelector('[data-a="mute"] i');
    if (m && player && ready) {
      let muted = false;
      try { muted = player.isMuted(); } catch (e) {}
      m.className = 'fa-solid ' + (muted ? 'fa-volume-xmark' : 'fa-volume-high');
    }
  }

  function onState(e) {
    if (destroyed || !window.YT) return;
    const S = window.YT.PlayerState;
    if (e.data === S.PLAYING) {
      playing = true;
      stopWait();
      vp.classList.add('playing');
    } else if (e.data === S.BUFFERING) {
      if (wantPlay) vp.classList.add('vp-wait');
    } else if (e.data === S.PAUSED) {
      playing = false;
      stopWait();
      vp.classList.remove('playing');
    } else if (e.data === S.ENDED) {
      playing = false;
      stopWait();
      vp.classList.remove('playing');
      try { player.seekTo(0, true); player.pauseVideo(); } catch (er) {}
    }
    setIcons();
  }

  async function init() {
    if (player || destroyed) return;
    try {
      const YT = await loadYT();
      if (destroyed) return;
      const vars = { controls: 0, modestbranding: 1, rel: 0, fs: 0, iv_load_policy: 3, playsinline: 1, disablekb: 1, cc_load_policy: 0 };
      if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
      player = new YT.Player(mount, {
        host: 'https://www.youtube-nocookie.com',
        videoId: id,
        width: '100%',
        height: '100%',
        playerVars: vars,
        events: {
          onReady: () => {
            ready = true;
            if (wantPlay) { try { player.playVideo(); } catch (e) {} }
          },
          onStateChange: onState,
          onError: () => {
            playing = false;
            stopWait();
            vp.classList.remove('playing');
            showMsg('This video is not available right now.');
          }
        }
      });
    } catch (e) {
      if (destroyed) return;
      const shield = vp.querySelector('.vp-shield');
      const bar = vp.querySelector('.vp-bar');
      if (shield) shield.remove();
      if (bar) bar.remove();
      stage.innerHTML = '<div class="vp-fb"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1&fs=0" sandbox="allow-scripts allow-same-origin" allow="autoplay; encrypted-media" title="Video"></iframe></div>';
      vp.classList.add('playing');
      vp.classList.add('vp-wait');
      const frame = stage.querySelector('iframe');
      if (frame) frame.addEventListener('load', stopWait);
      setTimeout(stopWait, 12000);
      const ps = vp.querySelector('.vp-poster');
      if (ps) ps.style.display = 'none';
    }
  }

  const api = {
    el: vp,
    play() {
      if (destroyed) return;
      msg.hidden = true;
      if (activePlayer && activePlayer !== api) activePlayer.pause();
      activePlayer = api;
      wantPlay = true;
      startWait();
      if (!player) init();
      else if (ready) { try { player.playVideo(); } catch (e) {} }
    },
    pause() {
      wantPlay = false;
      stopWait();
      if (player && ready) { try { player.pauseVideo(); } catch (e) {} }
    },
    destroy() {
      destroyed = true;
      wantPlay = false;
      clearTimeout(waitTimer);
      if (activePlayer === api) activePlayer = null;
      try { if (player) player.destroy(); } catch (e) {}
      vp.classList.remove('vp-pfs');
      document.body.classList.remove('vp-lock');
      if (vp.parentNode) vp.parentNode.removeChild(vp);
    }
  };

  const toggle = () => { if (playing) api.pause(); else api.play(); };

  function pseudoFullscreen() {
    vp.classList.add('vp-pfs');
    document.body.classList.add('vp-lock');
  }

  function fullscreen() {
    const d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      return;
    }
    if (vp.classList.contains('vp-pfs')) {
      vp.classList.remove('vp-pfs');
      document.body.classList.remove('vp-lock');
      return;
    }
    const rq = vp.requestFullscreen || vp.webkitRequestFullscreen;
    if (rq) {
      try {
        const r = rq.call(vp);
        if (r && r.catch) r.catch(pseudoFullscreen);
        return;
      } catch (e) {}
    }
    pseudoFullscreen();
  }

  vp.querySelector('.vp-poster').addEventListener('pointerdown', () => { loadYT().catch(() => {}); }, { once: true });
  vp.querySelector('.vp-poster').addEventListener('click', () => api.play());
  vp.querySelector('.vp-shield').addEventListener('click', toggle);
  vp.querySelector('.vp-bar').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'toggle') toggle();
    else if (a === 'fs') fullscreen();
    else if (a === 'mute' && player && ready) {
      try {
        if (player.isMuted()) player.unMute();
        else player.mute();
      } catch (er) {}
      setIcons();
    }
  });
  if (opts.autoplay) api.play();
  return api;
}

function setupPlayerEscape() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const p = document.querySelector('.vp.vp-pfs');
    if (p) {
      p.classList.remove('vp-pfs');
      document.body.classList.remove('vp-lock');
    }
  });
}

function lazyPlayer(host, section, url) {
  const id = ytId(url);
  if (!host || !id) {
    if (section) section.hidden = true;
    return;
  }
  if (section) section.hidden = false;
  const go = () => {
    if (host.dataset.on) return;
    host.dataset.on = '1';
    try { createPlayer(host, id); } catch (e) { if (section) section.hidden = true; }
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en, ob) => {
      if (en.some((x) => x.isIntersecting)) {
        go();
        ob.disconnect();
      }
    }, { rootMargin: '400px' }).observe(section || host);
  } else {
    go();
  }
}

function idle(fn) {
  if ('requestIdleCallback' in window) requestIdleCallback(() => safe(fn), { timeout: 2500 });
  else setTimeout(() => safe(fn), 600);
}

async function initPreviews() {
  const sec = $('previews');
  const scroller = $('pvScroller');
  if (!sec || !scroller) return;

  let rows = [];
  let courses = [];
  try {
    const [vr, cs] = await Promise.all([
      supabase.from('video_previews').select('*').order('created_at', { ascending: false }).limit(200),
      Promise.race([coursesReady, new Promise((r) => setTimeout(() => r(state.courses.slice()), 8000))])
    ]);
    if (vr.error) throw vr.error;
    rows = (vr.data || []).filter((r) => ytId(r.video_url));
    courses = cs || [];
  } catch (e) {
    return;
  }
  if (!rows.length) return;

  const byId = new Map(courses.map((c) => [String(c.id), c]));
  rows = rows.map((r) => {
    const c = byId.get(String(r.course_id)) || null;
    if (courses.length && !c) return null;
    return Object.assign({}, r, {
      course: c,
      course_name: (c && c.course_name) || r.course_name || '',
      category: String((c && c.category) || r.category || '1'),
      price: c ? Number(c.price) || 0 : Number(r.price) || 0
    });
  }).filter(Boolean);
  if (!rows.length) return;

  const order = new Map();
  rows.forEach((r) => { if (!order.has(r.course_id)) order.set(r.course_id, order.size); });
  const rank = (r) => (r.kind === 'overview' ? 0 : Number(r.slot) || 9);
  rows.sort((a, b) => (order.get(a.course_id) - order.get(b.course_id)) || (rank(a) - rank(b)));
  rows.forEach((r, i) => { r._i = i; });

  const present = ['1', '2', '3', '4'].filter((c) => rows.some((r) => r.category === c));
  const chips = $('pvChips');
  if (chips) {
    chips.innerHTML = present.length > 1
      ? '<button type="button" class="pv-chip on" data-c="all">All</button>' + present.map((c) => '<button type="button" class="pv-chip" data-c="' + c + '">' + escapeHtml(PV_CATS[c]) + '</button>').join('')
      : '';
  }

  function cardMarkup(r) {
    const id = ytId(r.video_url);
    const ov = r.kind === 'overview';
    const title = ov ? (r.course_name || 'Course') + ' — Overview' : (r.topic_name || r.course_name || 'Lesson');
    const price = Number(r.price) > 0 ? '<span class="pv-price">₦' + formatNaira(r.price) + '</span>' : '';
    return '<article class="pv-card' + (ov ? ' pv-ov' : '') + '" data-i="' + r._i + '" tabindex="0" role="button" aria-label="Play: ' + escapeHtml(title) + '">' +
      '<div class="pv-thumb"><img src="' + posterUrl(id, true) + '" alt="" width="320" height="180" loading="lazy" decoding="async">' +
      '<span class="pv-badge"><i class="fa-solid ' + (ov ? 'fa-bullseye' : 'fa-circle-play') + '"></i> ' + (ov ? 'What you will learn' : 'Preview ' + (Number(r.slot) || '')) + '</span>' + price +
      '<span class="pv-pl"><i class="fa-solid fa-play"></i></span></div>' +
      '<div class="pv-body"><h4>' + escapeHtml(title) + '</h4><p><i class="fa-solid fa-book-open"></i> ' + escapeHtml(r.course_name || '') + '</p></div></article>';
  }

  const eng = {
    pos: 0,
    half: 0,
    paused: false,
    hover: false,
    last: 0,
    raf: 0,
    idle: 0,
    reduce: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
  };
  const SPEED = 0.042;

  function setup() {
    eng.half = 0;
    scroller.classList.remove('static');
    scroller.scrollLeft = 0;
    const track = scroller.querySelector('.pv-track');
    if (!track || !track.children.length) return;
    const n = track.children.length;
    if (n < 2 || track.scrollWidth <= scroller.clientWidth * 1.05) {
      scroller.classList.add('static');
      return;
    }
    const orig = Array.from(track.children);
    for (let k = 0; k < 2; k++) {
      orig.forEach((el) => {
        const c = el.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.tabIndex = -1;
        track.appendChild(c);
      });
    }
    eng.half = track.children[n].offsetLeft - track.children[0].offsetLeft;
    eng.pos = eng.half;
    scroller.scrollLeft = eng.pos;
  }

  function render(cat) {
    const list = cat === 'all' ? rows : rows.filter((r) => r.category === cat);
    scroller.innerHTML = '<div class="pv-track">' + list.map(cardMarkup).join('') + '</div>';
    setup();
  }

  function step(t) {
    eng.raf = requestAnimationFrame(step);
    if (!eng.last) eng.last = t;
    const dt = Math.min(t - eng.last, 64);
    eng.last = t;
    if (eng.paused || eng.reduce || !eng.half || document.hidden) return;
    if (Math.abs(scroller.scrollLeft - eng.pos) > 3) eng.pos = scroller.scrollLeft;
    eng.pos += SPEED * dt;
    if (eng.pos >= eng.half * 2) eng.pos -= eng.half;
    scroller.scrollLeft = eng.pos;
  }

  function startLoop() {
    if (!eng.raf) {
      eng.last = 0;
      eng.raf = requestAnimationFrame(step);
    }
  }

  function stopLoop() {
    if (eng.raf) {
      cancelAnimationFrame(eng.raf);
      eng.raf = 0;
    }
  }

  function hold(ms) {
    eng.paused = true;
    clearTimeout(eng.idle);
    if (!eng.hover) eng.idle = setTimeout(() => { eng.paused = false; }, ms);
  }

  scroller.addEventListener('error', (e) => {
    if (e.target && e.target.tagName === 'IMG') imgFallback(e.target);
  }, true);

  scroller.addEventListener('scroll', () => {
    if (!eng.half) return;
    const x = scroller.scrollLeft;
    if (x >= eng.half * 2) {
      scroller.scrollLeft = x - eng.half;
      eng.pos = scroller.scrollLeft;
    } else if (x < eng.half - 3) {
      scroller.scrollLeft = x + eng.half;
      eng.pos = scroller.scrollLeft;
    }
  }, { passive: true });

  scroller.addEventListener('mouseenter', () => { eng.hover = true; eng.paused = true; });
  scroller.addEventListener('mouseleave', () => { eng.hover = false; hold(700); });
  ['touchstart', 'wheel', 'focusin'].forEach((ev) => scroller.addEventListener(ev, () => hold(2600), { passive: true }));

  let drag = null;
  let moved = false;
  scroller.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    drag = { x: e.clientX, s: scroller.scrollLeft };
    moved = false;
    hold(2600);
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) moved = true;
    if (moved) scroller.scrollLeft = drag.s - dx;
  });
  window.addEventListener('pointerup', () => { drag = null; });

  const pick = (e) => {
    const card = e.target.closest('.pv-card');
    if (!card) return null;
    return rows[Number(card.dataset.i)] || null;
  };

  scroller.addEventListener('click', (e) => {
    if (moved) {
      moved = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const r = pick(e);
    if (r) openPreview(r);
  });

  scroller.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const r = pick(e);
    if (!r) return;
    e.preventDefault();
    openPreview(r);
  });

  sec.querySelectorAll('.pv-arrow').forEach((b) => b.addEventListener('click', () => {
    hold(3200);
    scroller.scrollBy({ left: Number(b.dataset.d) * 320, behavior: 'smooth' });
  }));

  if (chips) {
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('.pv-chip');
      if (!b) return;
      chips.querySelectorAll('.pv-chip').forEach((x) => x.classList.toggle('on', x === b));
      render(b.dataset.c);
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => {
      en.forEach((x) => { if (x.isIntersecting) startLoop(); else stopLoop(); });
    }, { threshold: 0.1 }).observe(sec);
  } else {
    startLoop();
  }

  let lastW = window.innerWidth;
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth !== lastW) {
        lastW = window.innerWidth;
        const on = chips && chips.querySelector('.pv-chip.on');
        render(on ? on.dataset.c : 'all');
      }
    }, 250);
  });

  let modal = null;
  let modalPlayer = null;

  function closePreview() {
    if (!modal) return;
    modal.classList.remove('open');
    if (modalPlayer) {
      modalPlayer.destroy();
      modalPlayer = null;
    }
    document.body.style.overflow = '';
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'pv-modal';
    modal.innerHTML = '<div class="pv-sheet" role="dialog" aria-modal="true"><button type="button" class="pv-x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>' +
      '<div class="pv-player"></div><div class="pv-info"><span class="pv-tag"></span><h3></h3><p class="pv-sub"></p><div class="pv-cta"></div></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closePreview(); });
    modal.querySelector('.pv-x').addEventListener('click', closePreview);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open') && !document.querySelector('.vp.vp-pfs')) closePreview();
    });
    return modal;
  }

  function openPreview(r) {
    const m = ensureModal();
    if (modalPlayer) {
      modalPlayer.destroy();
      modalPlayer = null;
    }
    const ov = r.kind === 'overview';
    m.querySelector('.pv-tag').textContent = ov ? 'Course Overview' : 'Lesson Preview';
    m.querySelector('h3').textContent = ov ? (r.course_name || 'Course') : (r.topic_name || r.course_name || 'Lesson');
    m.querySelector('.pv-sub').textContent = ov ? 'See exactly what you will learn before you pay.' : (r.course_name || '');
    const price = Number(r.price) || 0;
    const target = r.course || { id: r.course_id, course_name: r.course_name, price: r.price };
    m.querySelector('.pv-cta').innerHTML = (r.course || price > 0)
      ? (price > 0 ? '<div class="pv-cprice"><small>Course price</small><b>₦' + formatNaira(price) + '</b></div>' : '') +
        '<a class="btn btn-primary" href="' + escapeHtml(buildRegisterUrl(target)) + '"><i class="fa-solid fa-rocket"></i> Start This Course</a>'
      : '';
    m.classList.add('open');
    document.body.style.overflow = 'hidden';
    modalPlayer = createPlayer(m.querySelector('.pv-player'), ytId(r.video_url), { autoplay: true });
  }

  render('all');
  sec.hidden = false;
  requestAnimationFrame(() => {
    const on = chips && chips.querySelector('.pv-chip.on');
    render(on ? on.dataset.c : 'all');
  });
}

function setupCertZoom() {
  let box = null;
  const close = () => {
    if (!box) return;
    box.classList.remove('open');
    document.body.style.overflow = '';
  };
  document.addEventListener('click', (e) => {
    const im = e.target.closest('.cx-frame img');
    if (!im) return;
    if (!box) {
      box = document.createElement('div');
      box.className = 'lb';
      box.innerHTML = '<button type="button" class="lb-x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button><img alt="">';
      document.body.appendChild(box);
      box.addEventListener('click', close);
    }
    const target = box.querySelector('img');
    target.src = im.src;
    target.alt = im.alt || 'Certificate';
    box.classList.add('open');
    document.body.style.overflow = 'hidden';
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && box && box.classList.contains('open')) close();
  });
}

function setupVideos() {
  safe(setupPlayerEscape);
  safe(() => lazyPlayer($('promoVideoHost'), $('promoVideo'), VIDEO_LINKS.promo));
  safe(() => lazyPlayer($('cnHost'), $('cnSec'), VIDEO_LINKS.teaching));
  safe(() => lazyPlayer($('bbHost'), $('bbSec'), VIDEO_LINKS.orientation));
  safe(setupCertZoom);
  idle(initPreviews);
}

safe(startLoader);
safe(loadLateStyles);
safe(setDeviceClass);

const pendingCourses = (() => {
  try { return fetchCourses(); } catch (e) { return Promise.resolve({ error: e }); }
})();

window.addEventListener('load', () => {
  state.windowLoaded = true;
  setTimeout(maybeHideLoader, 500);
});
if (document.readyState === 'complete') state.windowLoaded = true;

onReady(() => {
  safe(handleRefCode);
  safe(() => loadCourses(pendingCourses));
  safe(setupCourseSearch);
  safe(() => document.documentElement.classList.add('ready'));
  safe(setupMenu);
  safe(setupPage);
  safe(setupInstall);
  safe(setupSkillsLab);
  safe(setupVideos);
});
