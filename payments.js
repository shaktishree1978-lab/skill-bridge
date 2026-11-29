module.exports = function (app, h) {
  const { auth, only, bad, notify, uid, saveDb } = h;
  const FEE = 0.05;
  const METHODS = ['UPI', 'Card', 'Net Banking'];
  const list = () => (h.db.payments = h.db.payments || []);

  app.post('/api/payments/escrow', auth, only('client'), (req, res) => {
    const { projectId, method } = req.body;
    const p = h.db.projects.find(x => x.id === projectId && x.clientId === req.user.id);
    if (!p || p.status !== 'In Progress') return bad(res, 'Accept a proposal first');
    if (!METHODS.includes(method)) return bad(res, 'Choose a payment method');
    if (list().some(x => x.projectId === projectId)) return bad(res, 'Already paid', 409);
    const pr = h.db.proposals.find(x => x.projectId === projectId && x.status === 'Accepted');
    const amount = pr ? pr.amount : p.budget;
    const fee = Math.round(amount * FEE);
    const pay = {
      id: uid(), projectId, projectTitle: p.title,
      clientId: req.user.id, clientName: req.user.name,
      freelancerId: p.hiredId, freelancerName: p.hiredName,
      amount, fee, payout: amount - fee, method,
      txn: 'TXN' + uid().toUpperCase(), status: 'held', time: Date.now()
    };
    list().push(pay);
    notify(p.hiredId, `₹${amount} for "${p.title}" is secured in escrow. You can start work!`);
    saveDb();
    res.status(201).json(pay);
  });

  app.post('/api/payments/release/:projectId', auth, only('client'), (req, res) => {
    const p = h.db.projects.find(x => x.id === req.params.projectId && x.clientId === req.user.id);
    if (!p || p.status !== 'In Progress') return bad(res, 'Project is not in progress');
    const pay = list().find(x => x.projectId === p.id && x.status === 'held');
    if (!pay) return bad(res, 'Fund the escrow first');
    pay.status = 'released';
    pay.releasedAt = Date.now();
    p.status = 'Completed';
    notify(p.hiredId, `₹${pay.payout} was released to you for "${p.title}". Project completed!`);
    saveDb();
    res.json({ payment: pay, project: p });
  });

  app.get('/api/payments', auth, (req, res) => {
    const isClient = req.user.role === 'client';
    const mine = list().filter(x => (isClient ? x.clientId : x.freelancerId) === req.user.id);
    const sum = s => mine.filter(x => x.status === s).reduce((a, x) => a + (isClient ? x.amount : x.payout), 0);
    res.json({ payments: mine.sort((a, b) => b.time - a.time), held: sum('held'), released: sum('released') });
  });
};