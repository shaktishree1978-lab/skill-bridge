/* SkillBridge - futuristic.js : "Synthwave Sunset" theme + new features */
(() => {
  const css = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap');
:root{--bg:#0a0510;--bg2:#160a26;--nav:rgba(10,5,16,.7);--card:rgba(255,255,255,.05);--border:rgba(255,140,170,.2);--text:#e8d9f2;--muted:#a592b8;--primary:#ff4d8d;--accent:#5cffc4;--pink:#ffb347;--grad:linear-gradient(135deg,#ff4d8d,#ff9a3c)}
[data-theme=light]{--bg:#fff3ee;--bg2:#ffffff;--nav:rgba(255,255,255,.82);--card:rgba(255,255,255,.88);--border:rgba(255,77,141,.22);--text:#4a3550;--muted:#85718f;--dark:#2a1233}
body{font-family:'Space Grotesk',Inter,sans-serif}
h1,h2,.logo{font-family:'Space Grotesk',sans-serif;letter-spacing:-.5px}
body::before{background:radial-gradient(600px 400px at 10% 0%,rgba(255,77,141,.28),transparent 60%),radial-gradient(500px 400px at 95% 25%,rgba(92,255,196,.15),transparent 60%),radial-gradient(500px 400px at 40% 100%,rgba(255,154,60,.18),transparent 60%)}
#bg{filter:hue-rotate(150deg)}
#glow{background:radial-gradient(circle,rgba(255,77,141,.2),transparent 65%)}
.btn-primary{box-shadow:0 0 22px rgba(255,77,141,.45)}
.btn-primary:hover{box-shadow:0 0 32px rgba(255,154,60,.7)}
.card:hover,.stat:hover,.feat:hover{border-color:var(--primary)!important;box-shadow:0 0 34px rgba(255,77,141,.3)!important}
.hero h1 span{background:linear-gradient(90deg,#5cffc4,#ff4d8d,#ff9a3c,#5cffc4);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent}
.tag{background:rgba(255,77,141,.16)}
.tab.active{box-shadow:0 0 16px rgba(255,77,141,.5)}
.cta{box-shadow:0 0 60px rgba(255,77,141,.4)}
::-webkit-scrollbar-thumb{background:var(--primary)}
#sbProg{position:fixed;top:0;left:0;height:3px;width:0;background:var(--grad);z-index:300}
#cmdFab{position:fixed;right:18px;bottom:18px;z-index:90;padding:10px 16px;border-radius:999px;border:1px solid var(--border);background:var(--nav);backdrop-filter:blur(12px);color:var(--accent);cursor:pointer;font:600 .85rem 'Space Grotesk',sans-serif}
#cmdFab:hover{box-shadow:0 0 20px rgba(92,255,196,.5)}
`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  /* 1. scroll progress bar */
  const bar = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'sbProg' }));
  addEventListener('scroll', () => {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / ((h.scrollHeight - h.clientHeight) || 1) * 100) + '%';
  });

  /* 2. 3D tilt on cards */
  document.addEventListener('mousemove', e => {
    const c = e.target.closest && e.target.closest('.f-card,.cat-card,.stat,.feat');
    document.querySelectorAll('[data-tilt]').forEach(x => {
      if (x !== c) { x.style.transform = ''; x.style.transition = ''; delete x.dataset.tilt; }
    });
    if (!c || !c.classList.contains('in')) return;
    const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
    c.dataset.tilt = 1; c.style.transition = 'transform .1s';
    c.style.transform = `perspective(700px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg) translateY(-4px)`;
  });

  /* 3. confetti on success toasts (payment, accept, proposal...) */
  function confetti() {
    const c = Object.assign(document.createElement('canvas'), { width: innerWidth, height: innerHeight });
    c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:400';
    document.body.appendChild(c);
    const x = c.getContext('2d'), cols = ['#ff4d8d', '#ff9a3c', '#5cffc4', '#ffffff'];
    const p = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * .6, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, s: 5 + Math.random() * 5, c: cols[Math.random() * 4 | 0], r: Math.random() * 6 }));
    let t = 0;
    (function f() {
      x.clearRect(0, 0, c.width, c.height);
      p.forEach(a => { a.vy += .35; a.x += a.vx; a.y += a.vy; a.r += .2; x.save(); x.translate(a.x, a.y); x.rotate(a.r); x.fillStyle = a.c; x.fillRect(0, 0, a.s, a.s * .6); x.restore(); });
      if (++t < 110) requestAnimationFrame(f); else c.remove();
    })();
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.classList && n.classList.contains('toast') && !n.classList.contains('err') && /released|secured|accepted|submitted|successful|sent/i.test(n.textContent)) confetti();
  }))).observe(document.body, { childList: true });

  /* 4. command palette (Ctrl + K) */
  const pages = [['🏠 Home', 'index.html'], ['🔎 Find Freelancers', 'freelancers.html'], ['📝 Post a Project', 'post-project.html'], ['📊 Dashboard', 'dashboard.html'], ['🔐 Login / Sign up', 'login.html']];
  function palette() {
    if (document.getElementById('cmdk')) return;
    const m = document.createElement('div'); m.id = 'cmdk'; m.className = 'modal';
    m.innerHTML = `<div class="modal-box"><input id="cmdIn" placeholder="Type a command or search freelancers... (Esc to close)" autocomplete="off"><div id="cmdList" style="margin-top:12px"></div></div>`;
    document.body.appendChild(m);
    m.onclick = e => { if (e.target === m) m.remove(); };
    const inp = m.querySelector('#cmdIn'), list = m.querySelector('#cmdList');
    const acts = [...pages.map(([l, h]) => [l, () => location.href = h]),
      ['🌓 Toggle dark / light', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')],
      ['🚪 Logout', () => logout()]];
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      const items = acts.filter(a => a[0].toLowerCase().includes(q)).slice(0, 6);
      if (q.length > 1) items.push([`🔎 Search freelancers: ${q}`, () => location.href = 'freelancers.html?q=' + encodeURIComponent(q)]);
      list.innerHTML = '';
      items.forEach(a => {
        const d = document.createElement('div'); d.className = 'notif'; d.style.cursor = 'pointer'; d.textContent = a[0];
        d.onclick = () => { m.remove(); a[1](); }; list.appendChild(d);
      });
    };
    inp.oninput = draw;
    inp.onkeydown = e => { if (e.key === 'Enter') { const f = list.firstChild; if (f) f.click(); } };
    draw(); inp.focus();
  }
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); }
    if (e.key === 'Escape') { const m = document.getElementById('cmdk'); if (m) m.remove(); }
  });
  const fab = Object.assign(document.createElement('button'), { id: 'cmdFab', textContent: '⌘ Ctrl+K' });
  fab.onclick = palette; document.body.appendChild(fab);
})();