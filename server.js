const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || 'change-this-secret-in-production';
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const EMPTY = { users: [], profiles: [], projects: [], proposals: [], messages: [], notifs: [], reviews: [], saved: {}, payments: [] };
let db;
function loadDb() {
  try { db = { ...EMPTY, ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) }; }
  catch { db = JSON.parse(JSON.stringify(EMPTY)); }
}
function saveDb() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
loadDb();

function seed() {
  if (db.users.length) return;
  const h = bcrypt.hashSync('123456', 10);
  db.users.push(
    { id: 'u1', name: 'Demo Client', email: 'client@demo.com', password: h, role: 'client' },
    { id: 'u2', name: 'Demo Freelancer', email: 'freelancer@demo.com', password: h, role: 'freelancer' }
  );
  const f = (id, name, title, category, skills, rate, rating, jobs, location, bio, userId) =>
    ({ id, userId: userId || id, name, title, category, skills, rate, rating, jobs, location, bio, photo: '', portfolio: [] });
  db.profiles.push(
    f('f1', 'Aarav Sharma', 'Full-Stack Web Developer', 'Web Development', ['HTML', 'CSS', 'JavaScript', 'React'], 600, 4.9, 48, 'Delhi, India', 'I build fast, responsive websites.'),
    f('f2', 'Priya Verma', 'UI/UX & Graphic Designer', 'Graphic Design', ['Figma', 'Logo Design', 'Branding'], 450, 4.8, 62, 'Mumbai, India', 'Brand identities and clean interfaces.'),
    f('f3', 'Rohan Das', 'Android App Developer', 'App Development', ['Flutter', 'Kotlin', 'Firebase'], 700, 4.7, 31, 'Kolkata, India', 'Cross-platform mobile apps.'),
    f('f4', 'Sneha Kapoor', 'Content & SEO Writer', 'Content Writing', ['Blogs', 'SEO', 'Copywriting'], 300, 4.6, 85, 'Jaipur, India', 'Articles that rank and convert.'),
    f('f5', 'Imran Khan', 'Digital Marketing Expert', 'Digital Marketing', ['Google Ads', 'Instagram', 'Analytics'], 500, 4.5, 40, 'Hyderabad, India', 'Data-driven campaigns.'),
    f('f6', 'Neha Singh', 'Video Editor & Motion Artist', 'Video Editing', ['Premiere Pro', 'After Effects', 'Reels'], 550, 4.9, 57, 'Pune, India', 'Cinematic edits and reels.'),
    f('f7', 'Demo Freelancer', 'Frontend Developer', 'Web Development', ['HTML', 'CSS', 'JavaScript'], 400, 4.4, 12, 'Amritsar, India', 'Demo account freelancer.', 'u2')
  );
  db.projects.push(
    { id: 'p1', title: 'Portfolio website for photographer', category: 'Web Development', description: 'Need a modern 5-page responsive portfolio website with a gallery and contact form.', budget: 8000, deadline: '2026-12-20', clientId: 'seed', clientName: 'Rahul M.', status: 'Open' },
    { id: 'p2', title: 'Logo and brand kit for a cafe', category: 'Graphic Design', description: 'Looking for a creative logo, color palette and menu card design for a new cafe.', budget: 5000, deadline: '2026-12-15', clientId: 'seed', clientName: 'Anita K.', status: 'Open' },
    { id: 'p3', title: 'Product video for Instagram', category: 'Video Editing', description: 'Edit 5 short product reels with music, captions and smooth transitions.', budget: 6000, deadline: '2026-12-25', clientId: 'seed', clientName: 'Vikas T.', status: 'Open' }
  );
  saveDb();
}
seed();

const CATEGORIES = ['Web Development', 'App Development', 'Graphic Design', 'Content Writing', 'Digital Marketing', 'Video Editing'];
const clean = u => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const sign = u => jwt.sign(clean(u), SECRET, { expiresIn: '7d' });
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

function notify(userId, text) {
  if (!userId || userId === 'seed') return;
  db.notifs.unshift({ id: uid(), userId, text, time: Date.now(), read: false });
  db.notifs = db.notifs.slice(0, 500);
}
function auth(req, res, next) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  try { req.user = jwt.verify(t, SECRET); next(); }
  catch { bad(res, 'Please login first', 401); }
}
const only = role => (req, res, next) =>
  req.user.role === role ? next() : bad(res, `Only ${role}s can do this`, 403);

function ratingOf(p) {
  const rv = db.reviews.filter(r => r.freelancerId === p.userId);
  if (rv.length) return { avg: +(rv.reduce((a, r) => a + r.stars, 0) / rv.length).toFixed(1), count: rv.length, reviews: rv };
  return { avg: p.rating || 0, count: p.jobs || 0, reviews: [] };
}
const withRating = p => ({ ...p, rating: ratingOf(p).avg, reviewCount: ratingOf(p).count });

app.post('/api/auth/signup', (req, res) => {
  const { name = '', email = '', password = '', role } = req.body;
  if (name.trim().length < 3) return bad(res, 'Enter your full name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res, 'Enter a valid email');
  if (password.length < 6) return bad(res, 'Password must be at least 6 characters');
  if (!['client', 'freelancer'].includes(role)) return bad(res, 'Choose a role');
  if (db.users.some(u => u.email === email.toLowerCase())) return bad(res, 'Email already registered', 409);
  const u = { id: uid(), name: name.trim(), email: email.toLowerCase(), password: bcrypt.hashSync(password, 10), role };
  db.users.push(u); saveDb();
  res.status(201).json({ token: sign(u), user: clean(u) });
});

app.post('/api/auth/login', (req, res) => {
  const { email = '', password = '' } = req.body;
  const u = db.users.find(x => x.email === email.toLowerCase());
  if (!u || !bcrypt.compareSync(password, u.password)) return bad(res, 'Wrong email or password', 401);
  res.json({ token: sign(u), user: clean(u) });
});

app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.user }));

app.get('/api/stats', (req, res) =>
  res.json({ freelancers: db.profiles.length, projects: db.projects.length, users: db.users.length }));

app.get('/api/categories', (req, res) => res.json(CATEGORIES));

app.get('/api/freelancers', (req, res) => {
  const { q = '', cat = '', sort = '' } = req.query;
  const t = q.toLowerCase();
  let list = db.profiles
    .filter(f => (!cat || f.category === cat) && (!t || (f.name + ' ' + f.title + ' ' + f.skills.join(' ')).toLowerCase().includes(t)))
    .map(withRating);
  if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  if (sort === 'low') list.sort((a, b) => a.rate - b.rate);
  if (sort === 'high') list.sort((a, b) => b.rate - a.rate);
  res.json(list);
});

app.get('/api/freelancers/:id', (req, res) => {
  const p = db.profiles.find(x => x.id === req.params.id);
  if (!p) return bad(res, 'Freelancer not found', 404);
  res.json({ ...withRating(p), reviews: ratingOf(p).reviews });
});

app.get('/api/profile', auth, only('freelancer'), (req, res) =>
  res.json(db.profiles.find(p => p.userId === req.user.id) || null));

app.put('/api/profile', auth, only('freelancer'), (req, res) => {
  const { title = '', category, skills = [], rate, location = '', photo = '', bio = '', portfolio = [] } = req.body;
  if (title.trim().length < 3) return bad(res, 'Enter your professional title');
  if (!CATEGORIES.includes(category)) return bad(res, 'Choose a valid category');
  const sk = (Array.isArray(skills) ? skills : String(skills).split(',')).map(s => s.trim()).filter(Boolean).slice(0, 8);
  if (!sk.length) return bad(res, 'Add at least one skill');
  if (!(Number(rate) >= 100)) return bad(res, 'Rate must be at least 100 per hour');
  if (bio.trim().length < 20) return bad(res, 'Write at least 20 characters about yourself');
  if (photo && !/^https?:\/\//.test(photo)) return bad(res, 'Photo link must start with https://');
  const old = db.profiles.find(p => p.userId === req.user.id);
  const prof = {
    id: old ? old.id : 'p_' + req.user.id, userId: req.user.id, name: req.user.name,
    title: title.trim(), category, skills: sk, rate: Number(rate), rating: old ? old.rating : 0, jobs: old ? old.jobs : 0,
    location: location.trim() || 'India', bio: bio.trim(), photo,
    portfolio: portfolio.filter(x => x && x.title && x.title.trim()).slice(0, 6).map(x => ({ title: x.title.trim(), desc: (x.desc || '').trim() }))
  };
  db.profiles = db.profiles.filter(p => p.userId !== req.user.id).concat(prof);
  saveDb(); res.json(prof);
});

app.get('/api/saved', auth, only('client'), (req, res) => {
  const ids = db.saved[req.user.id] || [];
  res.json(db.profiles.filter(p => ids.includes(p.id)).map(withRating));
});

app.post('/api/saved/:fid', auth, only('client'), (req, res) => {
  if (!db.profiles.some(p => p.id === req.params.fid)) return bad(res, 'Freelancer not found', 404);
  const cur = db.saved[req.user.id] || [];
  const saved = !cur.includes(req.params.fid);
  db.saved[req.user.id] = saved ? [...cur, req.params.fid] : cur.filter(x => x !== req.params.fid);
  saveDb(); res.json({ saved });
});

app.get('/api/projects', auth, (req, res) => {
  const list = req.user.role === 'client'
    ? db.projects.filter(p => p.clientId === req.user.id)
    : db.projects.filter(p => p.status === 'Open');
  res.json(list);
});

app.post('/api/projects', auth, only('client'), (req, res) => {
  const { title = '', category, description = '', budget, deadline, requestedFreelancer = '' } = req.body;
  if (title.trim().length < 5) return bad(res, 'Title must be at least 5 characters');
  if (!CATEGORIES.includes(category)) return bad(res, 'Choose a valid category');
  if (description.trim().length < 20) return bad(res, 'Description must be at least 20 characters');
  if (!(Number(budget) >= 500)) return bad(res, 'Minimum budget is 500');
  if (!deadline) return bad(res, 'Please select a deadline');
  const p = { id: uid(), title: title.trim(), category, description: description.trim(), budget: Number(budget), deadline,
    clientId: req.user.id, clientName: req.user.name, requestedFreelancer, status: 'Open' };
  db.projects.unshift(p);
  const matches = db.profiles.filter(f => f.category === category).map(withRating).sort((a, b) => b.rating - a.rating).slice(0, 3);
  matches.forEach(m => notify(m.userId, `New ${category} project: "${p.title}" (₹${p.budget})`));
  saveDb(); res.status(201).json({ project: p, matches });
});

app.delete('/api/projects/:id', auth, only('client'), (req, res) => {
  const p = db.projects.find(x => x.id === req.params.id && x.clientId === req.user.id);
  if (!p) return bad(res, 'Project not found', 404);
  db.projects = db.projects.filter(x => x.id !== p.id);
  db.proposals = db.proposals.filter(x => x.projectId !== p.id);
  db.messages = db.messages.filter(x => x.projectId !== p.id);
  saveDb(); res.json({ ok: true });
});

app.get('/api/proposals', auth, (req, res) => {
  if (req.user.role === 'freelancer') return res.json(db.proposals.filter(x => x.freelancerId === req.user.id));
  const mine = db.projects.filter(p => p.clientId === req.user.id).map(p => p.id);
  res.json(db.proposals.filter(x => mine.includes(x.projectId)));
});

app.post('/api/proposals', auth, only('freelancer'), (req, res) => {
  const { projectId, amount, days, message = '' } = req.body;
  const p = db.projects.find(x => x.id === projectId);
  if (!p || p.status !== 'Open') return bad(res, 'Project is not open', 404);
  if (db.proposals.some(x => x.projectId === projectId && x.freelancerId === req.user.id)) return bad(res, 'Proposal already sent', 409);
  if (!(Number(amount) >= 100)) return bad(res, 'Enter a valid bid amount');
  if (!(Number(days) >= 1)) return bad(res, 'Enter delivery days');
  if (message.trim().length < 15) return bad(res, 'Message must be at least 15 characters');
  const pr = { id: uid(), projectId, projectTitle: p.title, freelancerId: req.user.id, freelancerName: req.user.name,
    amount: Number(amount), days: Number(days), message: message.trim(), status: 'Pending' };
  db.proposals.push(pr);
  notify(p.clientId, `New proposal from ${req.user.name} on "${p.title}"`);
  saveDb(); res.status(201).json(pr);
});

function decide(accept) {
  return (req, res) => {
    const pr = db.proposals.find(x => x.id === req.params.id);
    const pj = pr && db.projects.find(x => x.id === pr.projectId && x.clientId === req.user.id);
    if (!pj) return bad(res, 'Proposal not found', 404);
    if (pj.status !== 'Open' || pr.status !== 'Pending') return bad(res, 'Proposal can no longer be changed');
    if (!accept) {
      pr.status = 'Rejected';
      notify(pr.freelancerId, `Your proposal for "${pj.title}" was rejected`);
    } else {
      db.proposals.filter(x => x.projectId === pj.id).forEach(x => {
        x.status = x.id === pr.id ? 'Accepted' : 'Rejected';
        notify(x.freelancerId, x.id === pr.id ? `Your proposal for "${pj.title}" was accepted!` : `Another proposal was selected for "${pj.title}"`);
      });
      pj.status = 'In Progress'; pj.hiredId = pr.freelancerId; pj.hiredName = pr.freelancerName;
    }
    saveDb(); res.json({ proposal: pr, project: pj });
  };
}
app.post('/api/proposals/:id/accept', auth, only('client'), decide(true));
app.post('/api/proposals/:id/reject', auth, only('client'), decide(false));

function chatProject(req) {
  const p = db.projects.find(x => x.id === req.params.projectId);
  if (!p || !p.hiredId) return null;
  return (req.user.id === p.clientId || req.user.id === p.hiredId) ? p : null;
}
app.get('/api/messages/:projectId', auth, (req, res) => {
  if (!chatProject(req)) return bad(res, 'Chat not available', 403);
  res.json(db.messages.filter(m => m.projectId === req.params.projectId));
});
app.post('/api/messages/:projectId', auth, (req, res) => {
  const p = chatProject(req);
  if (!p) return bad(res, 'Chat not available', 403);
  const text = (req.body.text || '').trim();
  if (!text) return bad(res, 'Message is empty');
  const m = { id: uid(), projectId: p.id, from: req.user.id, name: req.user.name, text: text.slice(0, 1000), time: Date.now() };
  db.messages.push(m);
  notify(req.user.id === p.clientId ? p.hiredId : p.clientId, `New message from ${req.user.name} on "${p.title}"`);
  saveDb(); res.status(201).json(m);
});

app.post('/api/reviews', auth, only('client'), (req, res) => {
  const { projectId, stars, comment = '' } = req.body;
  const p = db.projects.find(x => x.id === projectId && x.clientId === req.user.id);
  if (!p || p.status !== 'Completed' || !p.hiredId) return bad(res, 'Project must be completed first');
  if (p.reviewed) return bad(res, 'Already reviewed', 409);
  if (!(stars >= 1 && stars <= 5)) return bad(res, 'Stars must be 1 to 5');
  if (comment.trim().length < 5) return bad(res, 'Write a short review');
  db.reviews.push({ id: uid(), freelancerId: p.hiredId, projectId, stars: Number(stars), comment: comment.trim(), clientName: req.user.name, time: Date.now() });
  p.reviewed = true;
  notify(p.hiredId, `${req.user.name} gave you ${stars} stars for "${p.title}"`);
  saveDb(); res.status(201).json({ ok: true });
});

app.get('/api/notifications', auth, (req, res) => res.json(db.notifs.filter(n => n.userId === req.user.id)));
app.post('/api/notifications/read', auth, (req, res) => {
  db.notifs.forEach(n => { if (n.userId === req.user.id) n.read = true; });
  saveDb(); res.json({ ok: true });
});

require('./payments')(app, { get db() { return db; }, saveDb, auth, only, bad, notify, uid });

app.use((req, res) => bad(res, 'Route not found', 404));
app.listen(PORT, () => console.log(`SkillBridge API running on http://localhost:${PORT}`));