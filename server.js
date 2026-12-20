const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '246810';
const DB_FILE = path.join(__dirname, 'requests.json');
const RECEIVING_NUMBER = '01867556298';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

function readRequests() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = [
      {
        id: 'REQ-101',
        user: 'User Demo',
        method: 'bKash',
        receivingNumber: RECEIVING_NUMBER,
        amount: 500,
        trxId: 'TRX998877',
        status: 'pending'
      }
    ];
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeRequests(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function checkPin(req, res, next) {
  const pin = req.header('x-admin-pin');
  if (pin !== ADMIN_PIN) {
    return res.status(401).json({ error: 'Invalid admin PIN' });
  }
  next();
}

app.get('/api/requests', checkPin, (req, res) => {
  res.json(readRequests());
});

app.post('/api/requests', (req, res) => {
  const { user, method, amount, trxId } = req.body || {};
  const list = readRequests();
  const item = {
    id: 'REQ-' + Date.now().toString().slice(-6),
    user: user || 'Guest',
    method: method || 'bKash',
    receivingNumber: RECEIVING_NUMBER,
    amount: Number(amount) || 0,
    trxId: trxId || '',
    status: 'pending'
  };
  list.unshift(item);
  writeRequests(list);
  res.status(201).json(item);
});

app.post('/api/requests/:id', checkPin, (req, res) => {
  const { status } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const list = readRequests();
  const idx = list.findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  list[idx].status = status;
  writeRequests(list);
  res.json(list[idx]);
});

app.listen(PORT, () => {
  console.log(`Nec Money 24 server running at http://localhost:${PORT}`);
});
