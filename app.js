/* SkillBridge - app.js (v4: backend API + escrow payments + UPI withdrawal) */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch { return d; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const initials = n => n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
const hue = n => [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
const badge = s => `<span class="badge b-${s.replace(' ', '').toLowerCase()}">${s}</span>`;
const payBadge = s => `<span class="badge ${s === 'released' ? 'b-completed' : 'b-pending'}">${s === 'released' ? 'Released' : '🔒 In Escrow'}</span>`;
function timeAgo(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
}
function avatar(name, photo) {
  const h = hue(name);
  return `<div class="avatar" style="background:linear-gradient(135deg,hsl(${h},80%,55%),hsl(${(h + 60) % 360},80%,45%))">${esc(initials(name))}${photo ? `<img src="${esc(photo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>`;
}

/* ---------- API ---------- */
const token = () => localStorage.getItem('sb_token');
async function api(path, method = 'GET', body) {
  let r;
  try {
    r = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token() ? { Authorization: 'Bearer ' + token() } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch { throw new Error('Cannot reach server. Is the backend running?'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && token()) { localStorage.removeItem('sb_token'); localStorage.removeItem('sb_session'); }
  if (!r.ok) throw new Error(d.error || 'Something went wrong');
  return d;
}
const currentUser = () => load('sb_session', null);
function logout() { localStorage.removeItem('sb_token'); localStorage.removeItem('sb_session'); location.href = 'index.html'; }

/* ---------- theme ---------- */
function applyTheme(t) { document.documentElement.dataset.theme = t; localStorage.setItem('sb_theme', t); }
applyTheme(localStorage.getItem('sb_theme') || 'dark');

/* ---------- saved freelancers ---------- */
let savedIds = [];
async function loadSaved() {
  const u = currentUser();
  if (u && u.role === 'client' && token()) { try { savedIds = (await api('/saved')).map(f => f.id); } catch { } }
}
async function toggleSave(fid) {
  const u = currentUser();
  if (!u) { toast('Login as a client to save freelancers', 'err'); return null; }
  if (u.role !== 'client') { toast('Only clients can save freelancers', 'err'); return null; }
  const r = await api('/saved/' + fid, 'POST');
  savedIds = r.saved ? [...savedIds, fid] : savedIds.filter(x => x !== fid);
  toast(r.saved ? 'Saved ❤️' : 'Removed from saved');
  return r.saved;
}

/* ---------- toast + modal ---------- */
function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + (type === 'err' ? 'err' : '');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
}
function openModal(html) {
  closeModal();
  const m = document.createElement('div');
  m.className = 'modal'; m.id = 'modal';
  m.innerHTML = `<div class="modal-box"><button class="modal-x" data-close>✕</button>${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.hasAttribute('data-close')) closeModal(); });
  document.body.appendChild(m);
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); }

/* ---------- notifications ---------- */
async function updateBell() {
  const u = currentUser(), d = $('#bellDot'); if (!u || !d || !token()) return;
  try {
    const n = (await api('/notifications')).filter(x => !x.read).length;
    d.textContent = n; d.style.display = n ? 'flex' : 'none';
  } catch { }
}
async function openNotifs() {
  try {
    const list = await api('/notifications');
    openModal(`<h2>🔔 Notifications</h2><div style="margin-top:14px">${list.length ? list.map(n => `<div class="notif ${n.read ? '' : 'unread'}"><span>${esc(n.text)}</span><small class="muted">${timeAgo(n.time)}</small></div>`).join('') : '<p class="muted center">No notifications yet.</p>'}</div>`);
    await api('/notifications/read', 'POST');
    updateBell();
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- navbar + footer ---------- */
function renderNav() {
  const u = currentUser(), page = document.body.dataset.page;
  const link = (h, l, k) => `<a href="${h}" class="${page === k ? 'active' : ''}">${l}</a>`;
  $('#navbar').innerHTML = `<div class="container nav">
    <a href="index.html" class="logo">Skill<span>Bridge</span></a>
    <button class="burger" id="burger" aria-label="Menu">☰</button>
    <nav id="menu">
      ${link('index.html', 'Home', 'home')}
      ${link('freelancers.html', 'Find Freelancers', 'freelancers')}
      ${(!u || u.role === 'client') ? link('post-project.html', 'Post a Project', 'post') : ''}
      ${u ? link('dashboard.html', 'Dashboard', 'dashboard') : ''}
      <button class="icon-btn" id="themeBtn" title="Switch theme">${document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙'}</button>
      ${u ? `<button class="icon-btn" id="bell" title="Notifications">🔔<span class="dot" id="bellDot"></span></button>
      <span class="hello">${esc(u.name.split(' ')[0])} · ${u.role}</span>
      <button class="btn btn-outline btn-sm" id="logout">Logout</button>`
        : `<a href="login.html" class="btn btn-primary btn-sm">Login / Sign up</a>`}
    </nav></div>`;
  $('#burger').onclick = () => $('#menu').classList.toggle('open');
  $('#themeBtn').onclick = () => { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); $('#themeBtn').textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙'; };
  if (u) {
    $('#logout').onclick = logout;
    $('#bell').onclick = openNotifs;
    updateBell();
    setInterval(updateBell, 5000);
  }
}
function renderFooter() {
  $('#footer').innerHTML = `<div class="container"><p><b>SkillBridge</b> – Freelance Service Marketplace</p><p>© 2026 Shakti Singh · Lovely Professional University</p></div>`;
}

/* ---------- visual effects ---------- */
function initBg() {
  const c = document.createElement('canvas'); c.id = 'bg'; document.body.prepend(c);
  const x = c.getContext('2d'); let w, h, pts = [];
  const resize = () => {
    w = c.width = innerWidth; h = c.height = innerHeight;
    pts = Array.from({ length: Math.min(70, Math.floor(w / 18)) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4 }));
  };
  resize(); addEventListener('resize', resize);
  (function loop() {
    x.clearRect(0, 0, w, h);
    const col = document.documentElement.dataset.theme === 'light' ? '108,76,241' : '0,229,255';
    pts.forEach((p, i) => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      x.fillStyle = `rgba(${col},.8)`; x.beginPath(); x.arc(p.x, p.y, 1.6, 0, 6.28); x.fill();
      for (let j = i + 1; j < pts.length; j++) {
        const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 130) { x.strokeStyle = `rgba(${col},${(1 - d / 130) * .25})`; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }
      }
    });
    requestAnimationFrame(loop);
  })();
  const g = document.createElement('div'); g.id = 'glow'; document.body.appendChild(g);
  addEventListener('mousemove', e => { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; });
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
function observeReveal() { $$('.reveal:not([data-obs])').forEach(el => { el.dataset.obs = 1; io.observe(el); }); }
function countUp(el, to) {
  let n = 0; const step = Math.max(1, Math.ceil(to / 40));
  const t = setInterval(() => { n = Math.min(to, n + step); el.textContent = n; if (n >= to) clearInterval(t); }, 35);
}
function addFavicon() {
  const l = document.createElement('link'); l.rel = 'icon';
  l.href = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='%237c5cff'/><text x='32' y='44' font-size='36' text-anchor='middle' fill='white' font-family='Arial' font-weight='bold'>S</text></svg>";
  document.head.appendChild(l);
}

/* ---------- freelancer card + portfolio ---------- */
function freelancerCard(f) {
  const on = savedIds.includes(f.id), isNew = !f.rating;
  return `<div class="card f-card reveal">
    <button class="heart ${on ? 'on' : ''}" data-save="${f.id}" title="Save freelancer">${on ? '♥' : '♡'}</button>
    <div class="f-top">${avatar(f.name, f.photo)}<div><h3>${esc(f.name)}</h3><p class="muted">${esc(f.title)}</p></div></div>
    <div class="stars">${isNew ? '<span class="tag">✨ New</span>' : '★'.repeat(Math.round(f.rating)) + ` <span class="muted">${f.rating} · ${f.reviewCount} reviews</span>`}</div>
    <div class="tags">${f.skills.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
    <div class="f-bottom"><strong>${money(f.rate)}<small>/hr</small></strong>
    <button class="btn btn-primary btn-sm" data-portfolio="${f.id}">View Portfolio</button></div></div>`;
}
function bindCards(root = document, onChange) {
  $$('[data-portfolio]', root).forEach(b => b.onclick = () => showPortfolio(b.dataset.portfolio));
  $$('[data-save]', root).forEach(b => b.onclick = async () => {
    try {
      const on = await toggleSave(b.dataset.save);
      if (on === null) return;
      b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡';
      if (onChange) onChange();
    } catch (e) { toast(e.message, 'err'); }
  });
}
async function showPortfolio(id) {
  try {
    const f = await api('/freelancers/' + id);
    openModal(`<div class="f-top">${avatar(f.name, f.photo)}<div><h2>${esc(f.name)}</h2><p class="muted">${esc(f.title)} · 📍 ${esc(f.location)}</p></div></div>
      <p style="margin:12px 0">${esc(f.bio)}</p>
      <h4>Skills</h4><div class="tags">${f.skills.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
      <h4 style="margin-top:14px">Portfolio</h4>
      <div class="portfolio">${f.portfolio.length ? f.portfolio.map(p => `<div class="p-item"><strong>${esc(p.title)}</strong><p class="muted">${esc(p.desc)}</p></div>`).join('') : '<p class="muted">No portfolio items yet.</p>'}</div>
      ${f.reviews.length ? `<h4 style="margin-top:14px">Client Reviews</h4><div class="portfolio">${f.reviews.map(v => `<div class="p-item"><span class="stars">${'★'.repeat(v.stars)}</span> <strong>${esc(v.clientName)}</strong><p class="muted">${esc(v.comment)}</p></div>`).join('')}</div>` : ''}
      <a class="btn btn-primary" style="margin-top:18px" href="post-project.html?freelancer=${f.id}">Send Project Request</a>`);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- chat ---------- */
function openChat(projectId, title, otherName) {
  const u = currentUser(); let t;
  openModal(`<h2>💬 ${esc(title)}</h2><p class="muted">Chat with ${esc(otherName)}</p>
    <div class="chat" id="chatBox"></div>
    <form class="chat-form" id="chatForm"><input id="chatIn" placeholder="Type a message..." autocomplete="off"><button class="btn btn-primary btn-sm">Send</button></form>`);
  const draw = async () => {
    const box = $('#chatBox'); if (!box) { clearInterval(t); return; }
    try {
      const msgs = await api('/messages/' + projectId);
      box.innerHTML = msgs.length ? msgs.map(m => `<div class="msg ${m.from === u.id ? 'me' : ''}"><small>${esc(m.name)} · ${timeAgo(m.time)}</small><p>${esc(m.text)}</p></div>`).join('') : '<p class="muted center">No messages yet. Say hi 👋</p>';
      box.scrollTop = box.scrollHeight;
    } catch { }
  };
  t = setInterval(draw, 2500); draw();
  $('#chatForm').addEventListener('submit', async e => {
    e.preventDefault();
    const text = $('#chatIn').value.trim(); if (!text) return;
    try { await api('/messages/' + projectId, 'POST', { text }); $('#chatIn').value = ''; draw(); }
    catch (er) { toast(er.message, 'err'); }
  });
}

/* ---------- HOME ---------- */
async function pageHome() {
  const words = ['Developers', 'Designers', 'Writers', 'Marketers', 'Video Editors'];
  let wi = 0, ci = 0, del = false; const el = $('#typed');
  (function type() {
    const w = words[wi];
    el.textContent = w.slice(0, ci);
    if (!del && ci === w.length) { del = true; return setTimeout(type, 1400); }
    if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; }
    ci += del ? -1 : 1;
    setTimeout(type, del ? 45 : 90);
  })();
  $('#cats').innerHTML = CATEGORIES.map(c => `<a class="cat-card reveal" href="freelancers.html?cat=${encodeURIComponent(c.name)}"><div class="cat-icon">${c.icon}</div><h3>${c.name}</h3></a>`).join('');
  try {
    const [st, fl] = await Promise.all([api('/stats'), api('/freelancers?sort=rating')]);
    $('#featured').innerHTML = fl.slice(0, 3).map(freelancerCard).join('');
    bindCards($('#featured'));
    countUp($('#s1'), st.freelancers); countUp($('#s2'), st.projects); countUp($('#s3'), st.users);
  } catch (e) { toast(e.message, 'err'); }
}

/* ---------- FIND FREELANCERS ---------- */
function pageFreelancers() {
  const q = $('#q'), cat = $('#cat'), sort = $('#sort'), box = $('#results'), count = $('#count');
  cat.innerHTML = '<option value="">All Categories</option>' + CATEGORIES.map(c => `<option>${c.name}</option>`).join('');
  const p = new URLSearchParams(location.search);
  if (p.get('cat')) cat.value = p.get('cat');
  if (p.get('q')) q.value = p.get('q');
  async function draw() {
    try {
      const qs = new URLSearchParams({ q: q.value.trim(), cat: cat.value, sort: sort.value });
      const list = await api('/freelancers?' + qs);
      count.textContent = `${list.length} freelancer(s) found`;
      box.innerHTML = list.length ? list.map(freelancerCard).join('') : '<p class="empty">No freelancers found. Try another keyword.</p>';
      bindCards(box);
    } catch (e) { box.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  }
  let tm; const run = () => { clearTimeout(tm); tm = setTimeout(draw, 200); };
  [q, cat, sort].forEach(el => el.addEventListener('input', run));
  draw();
}

/* ---------- POST PROJECT ---------- */
async function pagePost() {
  const u = currentUser(), wrap = $('#postWrap');
  if (!u || u.role !== 'client') {
    wrap.innerHTML = `<div class="form-card center"><h2>${!u ? 'Please login first' : 'Clients only'}</h2>
      <p class="muted" style="margin:10px 0 18px">${!u ? 'Login as a Client to post a project.' : 'Only client accounts can post projects.'}</p>
      <a class="btn btn-primary" href="login.html?next=post-project.html">Go to Login</a></div>`;
    return;
  }
  $('#category').innerHTML = CATEGORIES.map(c => `<option>${c.name}</option>`).join('');
  const fid = new URLSearchParams(location.search).get('freelancer');
  let fr = null;
  if (fid) { try { fr = await api('/freelancers/' + fid); $('#reqNote').innerHTML = `📩 This request is for <strong>${esc(fr.name)}</strong> (${esc(fr.title)})`; } catch { } }
  $('#deadline').min = new Date().toISOString().split('T')[0];
  $('#postForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const r = await api('/projects', 'POST', {
        title: $('#title').value, category: $('#category').value, description: $('#desc').value,
        budget: Number($('#budget').value), deadline: $('#deadline').value, requestedFreelancer: fr ? fr.name : ''
      });
      openModal(`<h2>🚀 Project posted!</h2><p class="muted" style="margin-bottom:12px">Smart Match found top ${esc(r.project.category)} freelancers for you:</p>
        ${r.matches.length ? r.matches.map(m => `<div class="match">${avatar(m.name, m.photo)}<div><strong>${esc(m.name)}</strong><p class="muted">${esc(m.title)} · ${money(m.rate)}/hr</p></div></div>`).join('') : '<p class="muted">No matches yet.</p>'}
        <a class="btn btn-primary" style="margin-top:16px" href="dashboard.html">Go to Dashboard</a>`);
      $('#postForm').reset();
    } catch (er) { toast(er.message, 'err'); }
  });
}

/* ---------- DASHBOARD ---------- */
function pageDashboard() {
  const u = currentUser();
  if (!u || !token()) { location.href = 'login.html?next=dashboard.html'; return; }
  u.role === 'client' ? clientDash(u) : freelancerDash(u);
}

function payHistory(pays, who) {
  return pays.payments.length ? pays.payments.map(x => `<div class="card proj">
    <div class="proj-top"><div><h3>${esc(x.projectTitle)}</h3><p class="muted">${who === 'client' ? 'Paid to ' + esc(x.freelancerName) : 'From ' + esc(x.clientName)} · ${esc(x.method)} · ${timeAgo(x.time)}</p></div>${payBadge(x.status)}</div>
    <div class="meta"><span>💰 Amount ${money(x.amount)}</span><span>🏷 Fee ${money(x.fee)}</span><span>👤 Freelancer gets ${money(x.payout)}</span><span>🧾 ${x.txn}</span></div></div>`).join('')
    : '<div class="card center"><p class="muted">No payments yet.</p></div>';
}

async function clientDash(u) {
  const root = $('#dash'); let S = {};
  async function draw() {
    try {
      const [projects, props, saved, pays] = await Promise.all([api('/projects'), api('/proposals'), api('/saved'), api('/payments')]);
      S = { projects, props, pays };
      savedIds = saved.map(f => f.id);
      const n = s => projects.filter(p => p.status === s).length;
      const payOf = id => pays.payments.find(x => x.projectId === id);
      root.innerHTML = `
        <div class="dash-head"><div><h1>Welcome, ${esc(u.name)} 👋</h1><p class="muted">Manage your project requests, proposals and payments</p></div>
        <a class="btn btn-primary" href="post-project.html">+ New Project</a></div>
        <div class="stats">
          <div class="stat"><h2>${projects.length}</h2><p class="muted">Total Requests</p></div>
          <div class="stat"><h2>${n('In Progress')}</h2><p class="muted">In Progress</p></div>
          <div class="stat"><h2>${money(pays.held)}</h2><p class="muted">In Escrow</p></div>
          <div class="stat"><h2>${money(pays.released)}</h2><p class="muted">Paid Out</p></div></div>
        ${projects.length ? projects.map(p => {
          const ps = props.filter(x => x.projectId === p.id), pay = payOf(p.id);
          return `<div class="card proj">
            <div class="proj-top"><div><h3>${esc(p.title)}</h3><p class="muted">${p.category}</p></div>${badge(p.status)}</div>
            <p>${esc(p.description)}</p>
            <div class="meta"><span>💰 ${money(p.budget)}</span><span>📅 ${p.deadline}</span>
            ${p.hiredName ? `<span>👤 Hired: ${esc(p.hiredName)}</span>` : ''}${pay ? `<span>${payBadge(pay.status)}</span>` : ''}</div>
            <h4>Proposals (${ps.length})</h4>
            ${ps.length ? ps.map(x => `<div class="prop">
              <div class="prop-top"><strong>${esc(x.freelancerName)}</strong><span>${money(x.amount)} · ${x.days} days</span>${badge(x.status)}</div>
              <p class="muted">${esc(x.message)}</p>
              ${p.status === 'Open' && x.status === 'Pending' ? `<div class="actions">
                <button class="btn btn-success btn-sm" data-act="accept" data-id="${x.id}">Accept</button>
                <button class="btn btn-danger btn-sm" data-act="reject" data-id="${x.id}">Reject</button></div>` : ''}
            </div>`).join('') : '<p class="muted">No proposals yet.</p>'}
            <div class="actions">
              ${p.hiredId ? `<button class="btn btn-outline btn-sm" data-act="chat" data-id="${p.id}" data-title="${esc(p.title)}" data-name="${esc(p.hiredName)}">💬 Chat</button>` : ''}
              ${p.status === 'In Progress' && !pay ? `<button class="btn btn-primary btn-sm" data-act="pay" data-id="${p.id}">💳 Pay &amp; Fund Escrow</button>` : ''}
              ${p.status === 'In Progress' && pay ? `<button class="btn btn-success btn-sm" data-act="release" data-id="${p.id}">✅ Release Payment &amp; Complete</button>` : ''}
              ${p.status === 'Completed' && p.hiredId && !p.reviewed ? `<button class="btn btn-primary btn-sm" data-act="rate" data-id="${p.id}">⭐ Rate Freelancer</button>` : ''}
              ${p.reviewed ? '<span class="tag">✅ Reviewed</span>' : ''}
              <button class="btn btn-outline btn-sm" data-act="delete" data-id="${p.id}">Delete Request</button></div>
          </div>`;
        }).join('') : '<div class="card center"><p>No projects yet. Click “+ New Project” to start.</p></div>'}
        <h2 style="margin:34px 0 14px">💳 Payment History</h2>
        ${payHistory(pays, 'client')}
        <h2 style="margin:34px 0 14px">❤️ Saved Freelancers</h2>
        ${saved.length ? `<div class="grid grid-3" id="savedBox">${saved.map(freelancerCard).join('')}</div>` : '<div class="card center"><p class="muted">Tap the ♡ on any freelancer card to save them here.</p></div>'}`;
      if (saved.length) bindCards($('#savedBox'), draw);
    } catch (e) { root.innerHTML = `<div class="card center"><p>${esc(e.message)}</p></div>`; }
  }

  root.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.dataset.id, act = b.dataset.act;
    try {
      if (act === 'chat') return openChat(id, b.dataset.title, b.dataset.name);

      if (act === 'pay') {
        const p = S.projects.find(x => x.id === id), pr = S.props.find(x => x.projectId === id && x.status === 'Accepted');
        const amt = pr ? pr.amount : p.budget, fee = Math.round(amt * 0.05);
        openModal(`<h2>💳 Fund Escrow</h2><p class="muted" style="margin-bottom:10px">${esc(p.title)}</p>
          <div class="note">Demo mode: no real money is charged.</div>
          <div class="prop"><div class="prop-top"><span>Project amount</span><strong>${money(amt)}</strong></div>
          <div class="prop-top"><span>Platform fee (5%)</span><span>${money(fee)}</span></div>
          <div class="prop-top"><span>Freelancer receives</span><span>${money(amt - fee)}</span></div></div>
          <div class="form-group" style="margin-top:14px"><label>Payment method</label>
          <select id="payMethod"><option>UPI</option><option>Card</option><option>Net Banking</option></select></div>
          <button class="btn btn-primary" id="payGo" style="width:100%">Pay ${money(amt)} (Demo)</button>`);
        $('#payGo').onclick = async () => {
          const btn = $('#payGo'); btn.disabled = true; btn.textContent = 'Processing payment...';
          setTimeout(async () => {
            try { await api('/payments/escrow', 'POST', { projectId: id, method: $('#payMethod').value }); closeModal(); toast('Payment secured in escrow 🔒'); draw(); }
            catch (er) { toast(er.message, 'err'); btn.disabled = false; btn.textContent = 'Try again'; }
          }, 1200);
        };
        return;
      }

      if (act === 'release') {
        if (!confirm('Release the payment to the freelancer and mark this project completed?')) return;
        await api('/payments/release/' + id, 'POST'); toast('Payment released. Project completed! 🎉'); return draw();
      }

      if (act === 'rate') {
        const p = S.projects.find(x => x.id === id); let stars = 5;
        openModal(`<h2>⭐ Rate ${esc(p.hiredName)}</h2><div class="starpick" id="starpick">${[1, 2, 3, 4, 5].map(i => `<span data-s="${i}">★</span>`).join('')}</div>
          <div class="form-group"><label>Your review</label><textarea id="rvText" rows="3" placeholder="How was the work?"></textarea></div>
          <button class="btn btn-primary" id="rvSend" style="width:100%">Submit Review</button>`);
        const paint = () => $$('#starpick span').forEach(sp => sp.classList.toggle('on', +sp.dataset.s <= stars));
        paint();
        $('#starpick').onclick = ev => { if (ev.target.dataset.s) { stars = +ev.target.dataset.s; paint(); } };
        $('#rvSend').onclick = async () => {
          try { await api('/reviews', 'POST', { projectId: id, stars, comment: $('#rvText').value }); closeModal(); toast('Review submitted!'); draw(); }
          catch (er) { toast(er.message, 'err'); }
        };
        return;
      }

      if (act === 'accept' || act === 'reject') {
        await api(`/proposals/${id}/${act}`, 'POST');
        toast(act === 'accept' ? 'Proposal accepted! Now fund the escrow.' : 'Proposal rejected');
      }
      if (act === 'delete') {
        if (!confirm('Delete this request?')) return;
        await api('/projects/' + id, 'DELETE'); toast('Request deleted');
      }
      draw();
    } catch (er) { toast(er.message, 'err'); }
  };
  draw();
}

async function freelancerDash(u) {
  const root = $('#dash'); let tab = 'open', S = {};
  async function draw() {
    try {
      const [open, mine, prof, pays] = await Promise.all([api('/projects'), api('/proposals'), api('/profile'), api('/payments')]);
      S = { open, mine, prof, pays };
    } catch (e) { root.innerHTML = `<div class="card center"><p>${esc(e.message)}</p></div>`; return; }
    const { open, mine, prof, pays } = S;
    const sent = id => mine.some(x => x.projectId === id);
    const tabBtn = (k, l) => `<button class="tab ${tab === k ? 'active' : ''}" data-tab="${k}">${l}</button>`;
    let body = '';
    if (tab === 'open') {
      body = open.length ? open.map(p => `<div class="card proj">
        <div class="proj-top"><div><h3>${esc(p.title)}</h3><p class="muted">${p.category} · by ${esc(p.clientName)}</p></div>${badge(p.status)}</div>
        <p>${esc(p.description)}</p>
        <div class="meta"><span>💰 Budget ${money(p.budget)}</span><span>📅 ${p.deadline}</span></div>
        ${sent(p.id) ? '<button class="btn btn-outline btn-sm" disabled>Proposal Sent ✓</button>'
          : `<button class="btn btn-primary btn-sm" data-bid="${p.id}">Submit Proposal</button>`}</div>`).join('')
        : '<div class="card center"><p>No open projects right now.</p></div>';
    } else if (tab === 'mine') {
      body = mine.length ? mine.map(x => {
        const pay = pays.payments.find(y => y.projectId === x.projectId);
        return `<div class="card proj"><div class="proj-top"><h3>${esc(x.projectTitle)}</h3>${badge(x.status)}</div>
        <div class="meta"><span>💰 ${money(x.amount)}</span><span>⏱ ${x.days} days</span>${pay ? `<span>${payBadge(pay.status)}</span>` : ''}</div><p class="muted">${esc(x.message)}</p>
        ${x.status === 'Accepted' ? `<p class="muted" style="margin-bottom:8px">${pay ? (pay.status === 'held' ? '🔒 Client has secured the payment. Start work!' : '💰 Payment released to you.') : '⏳ Waiting for the client to fund escrow.'}</p>
        <button class="btn btn-outline btn-sm" data-chat="${x.projectId}" data-title="${esc(x.projectTitle)}">💬 Chat with client</button>` : ''}</div>`;
      }).join('') : '<div class="card center"><p>You have not sent any proposals yet.</p></div>';
    } else if (tab === 'earn') {
      const ws = pays.withdrawals || [];
      body = `<div class="stats">
        <div class="stat"><h2>${money(pays.available)}</h2><p class="muted">Available to Withdraw</p></div>
        <div class="stat"><h2>${money(pays.held)}</h2><p class="muted">In Escrow</p></div>
        <div class="stat"><h2>${money(pays.withdrawn)}</h2><p class="muted">Withdrawn</p></div></div>
        <div class="form-card" style="margin:0 auto 24px"><h2 style="margin-bottom:6px">💸 Withdraw to UPI</h2>
          <div class="note">Demo mode: no real money is transferred.</div>
          <form id="withdrawForm" novalidate>
            <div class="row"><div class="form-group"><label>UPI ID</label><input id="wUpi" placeholder="name@upi"></div>
            <div class="form-group"><label>Amount (₹)</label><input type="number" id="wAmount" min="100" max="${pays.available || 0}" placeholder="Min 100"></div></div>
            <button class="btn btn-primary" style="width:100%" ${pays.available >= 100 ? '' : 'disabled'}>Withdraw ${pays.available >= 100 ? '' : '(balance too low)'}</button>
          </form></div>
        <h2 style="margin:10px 0 14px">🏦 Withdrawals</h2>
        ${ws.length ? ws.map(w => `<div class="card proj"><div class="proj-top"><div><h3>${money(w.amount)} → ${esc(w.upi)}</h3><p class="muted">${timeAgo(w.time)} · UTR ${w.utr}</p></div><span class="badge b-completed">Paid</span></div></div>`).join('') : '<div class="card center"><p class="muted">No withdrawals yet.</p></div>'}
        <h2 style="margin:30px 0 14px">💳 Payments Received</h2>${payHistory(pays, 'freelancer')}`;
    } else {
      const pf = prof || {};
      body = `<div class="form-card" style="margin:0 auto"><h2 style="margin-bottom:6px">My Public Profile</h2>
        <p class="muted" style="margin-bottom:16px">${prof ? 'Your profile is live in Find Freelancers ✅' : 'Fill this to appear in Find Freelancers'}</p>
        <form id="profileForm" novalidate>
          <div class="form-group"><label>Professional Title</label><input id="pTitle" value="${esc(pf.title || '')}" placeholder="e.g. Full-Stack Developer"></div>
          <div class="row"><div class="form-group"><label>Category</label><select id="pCat">${CATEGORIES.map(c => `<option ${pf.category === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
          <div class="form-group"><label>Rate (₹/hour)</label><input type="number" id="pRate" value="${pf.rate || ''}" placeholder="500"></div></div>
          <div class="form-group"><label>Skills (comma separated)</label><input id="pSkills" value="${esc((pf.skills || []).join(', '))}" placeholder="HTML, CSS, JavaScript"></div>
          <div class="row"><div class="form-group"><label>Location</label><input id="pLoc" value="${esc(pf.location || '')}" placeholder="Amritsar, India"></div>
          <div class="form-group"><label>Photo link (optional)</label><input id="pPhoto" value="${esc(pf.photo || '')}" placeholder="https://..."></div></div>
          <div class="form-group"><label>About you</label><textarea id="pBio" rows="3">${esc(pf.bio || '')}</textarea></div>
          <div class="form-group"><label>Portfolio item 1</label><input id="pt1" value="${esc((pf.portfolio || [])[0]?.title || '')}" placeholder="Title"><textarea id="pd1" rows="2" style="margin-top:6px" placeholder="Short description">${esc((pf.portfolio || [])[0]?.desc || '')}</textarea></div>
          <div class="form-group"><label>Portfolio item 2</label><input id="pt2" value="${esc((pf.portfolio || [])[1]?.title || '')}" placeholder="Title"><textarea id="pd2" rows="2" style="margin-top:6px" placeholder="Short description">${esc((pf.portfolio || [])[1]?.desc || '')}</textarea></div>
          <button class="btn btn-primary" style="width:100%">Save Profile</button></form></div>`;
    }
    root.innerHTML = `
      <div class="dash-head"><div><h1>Welcome, ${esc(u.name)} 👋</h1><p class="muted">Find projects, send proposals and track your earnings</p></div></div>
      <div class="stats">
        <div class="stat"><h2>${open.length}</h2><p class="muted">Open Projects</p></div>
        <div class="stat"><h2>${mine.length}</h2><p class="muted">Proposals Sent</p></div>
        <div class="stat"><h2>${mine.filter(x => x.status === 'Accepted').length}</h2><p class="muted">Accepted</p></div>
        <div class="stat"><h2>${money(pays.released)}</h2><p class="muted">Earned</p></div></div>
      <div class="tabs">${tabBtn('open', 'Open Projects')}${tabBtn('mine', 'My Proposals')}${tabBtn('earn', 'Earnings')}${tabBtn('profile', 'My Profile')}</div>${body}`;
  }

  root.onclick = e => {
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; draw(); return; }
    const c = e.target.closest('[data-chat]');
    if (c) return openChat(c.dataset.chat, c.dataset.title, 'Client');
    const b = e.target.closest('[data-bid]'); if (!b) return;
    const p = S.open.find(x => x.id === b.dataset.bid);
    openModal(`<h2>Submit Proposal</h2><p class="muted" style="margin-bottom:14px">${esc(p.title)} · Client budget ${money(p.budget)}</p>
      <form id="bidForm" novalidate>
        <div class="row"><div class="form-group"><label>Your Bid (₹)</label><input type="number" id="bAmount" min="100"></div>
        <div class="form-group"><label>Delivery (days)</label><input type="number" id="bDays" min="1"></div></div>
        <div class="form-group"><label>Cover Message</label><textarea id="bMsg" rows="4" placeholder="Why are you the best fit?"></textarea></div>
        <button class="btn btn-primary" style="width:100%">Send Proposal</button></form>`);
    $('#bidForm').addEventListener('submit', async ev => {
      ev.preventDefault();
      try {
        await api('/proposals', 'POST', { projectId: p.id, amount: Number($('#bAmount').value), days: Number($('#bDays').value), message: $('#bMsg').value });
        closeModal(); toast('Proposal sent!'); draw();
      } catch (er) { toast(er.message, 'err'); }
    });
  };

  root.onsubmit = async e => {
    if (e.target.id === 'withdrawForm') {
      e.preventDefault();
      try {
        await api('/payments/withdraw', 'POST', { amount: Number($('#wAmount').value), upi: $('#wUpi').value.trim() });
        toast('Withdrawal successful! (demo)'); draw();
      } catch (er) { toast(er.message, 'err'); }
      return;
    }
    if (e.target.id !== 'profileForm') return;
    e.preventDefault();
    try {
      const portfolio = [[$('#pt1').value, $('#pd1').value], [$('#pt2').value, $('#pd2').value]].map(x => ({ title: x[0], desc: x[1] }));
      await api('/profile', 'PUT', {
        title: $('#pTitle').value, category: $('#pCat').value, rate: Number($('#pRate').value), skills: $('#pSkills').value,
        location: $('#pLoc').value, photo: $('#pPhoto').value.trim(), bio: $('#pBio').value, portfolio
      });
      toast('Profile saved! Now visible in Find Freelancers'); draw();
    } catch (er) { toast(er.message, 'err'); }
  };
  draw();
}

/* ---------- LOGIN / SIGNUP ---------- */
function pageLogin() {
  let next = new URLSearchParams(location.search).get('next') || 'dashboard.html';
  if (!/^[\w-]+\.html$/.test(next)) next = 'dashboard.html';
  if (currentUser() && token()) { location.href = next; return; }
  const forms = { login: $('#loginForm'), signup: $('#signupForm') };
  $$('[data-tab]').forEach(t => t.onclick = () => {
    $$('[data-tab]').forEach(x => x.classList.toggle('active', x === t));
    forms.login.style.display = t.dataset.tab === 'login' ? 'block' : 'none';
    forms.signup.style.display = t.dataset.tab === 'signup' ? 'block' : 'none';
  });
  const startSession = r => {
    localStorage.setItem('sb_token', r.token);
    localStorage.setItem('sb_session', JSON.stringify(r.user));
    location.href = next;
  };
  forms.login.addEventListener('submit', async e => {
    e.preventDefault();
    try { startSession(await api('/auth/login', 'POST', { email: $('#lEmail').value.trim(), password: $('#lPass').value })); }
    catch (er) { toast(er.message, 'err'); }
  });
  forms.signup.addEventListener('submit', async e => {
    e.preventDefault();
    const pass = $('#sPass').value;
    if (pass !== $('#sPass2').value) return toast('Passwords do not match', 'err');
    try {
      const r = await api('/auth/signup', 'POST', { name: $('#sName').value, email: $('#sEmail').value.trim(), password: pass, role: $('input[name=role]:checked').value });
      toast('Account created!'); setTimeout(() => startSession(r), 700);
    } catch (er) { toast(er.message, 'err'); }
  });
}

/* ---------- router ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  addFavicon(); initBg(); renderNav(); renderFooter();
  await loadSaved();
  const pages = { home: pageHome, freelancers: pageFreelancers, post: pagePost, dashboard: pageDashboard, login: pageLogin };
  (pages[document.body.dataset.page] || (() => { }))();
  observeReveal();
  new MutationObserver(observeReveal).observe(document.body, { childList: true, subtree: true });
});
document.head.appendChild(Object.assign(document.createElement('script'), { src: 'js/futuristic.js' }));