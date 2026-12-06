const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'novabank-local-secret-key';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const openApiSpec = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'openapi.json'), 'utf8')
);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get('/api-docs.json', (req, res) => res.json(openApiSpec));

function createInitialState() {
  return {
    users: [
      {
        id: 'u-1',
        email: 'cliente@novabank.com',
        password: 'Cliente123!',
        name: 'Laura Cliente',
        role: 'customer',
        accountNumber: 'NB-1001',
        balance: 2500
      },
      {
        id: 'u-2',
        email: 'admin@novabank.com',
        password: 'Admin123!',
        name: 'Carlos Admin',
        role: 'admin',
        accountNumber: 'NB-9000',
        balance: 10000
      }
    ],
    transfers: [
      {
        id: 'tx-100',
        fromAccount: 'NB-1001',
        toAccount: 'NB-4400',
        amount: 200,
        concept: 'Pago inicial de prueba',
        status: 'COMPLETED',
        createdAt: new Date('2026-12-01T10:00:00Z').toISOString()
      }
    ]
  };
}

let db = createInitialState();
let activeReportRequests = 0;

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado: se requiere rol admin' });
  }
  next();
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'novabank-api' });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.users.find((u) => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, accountNumber: user.accountNumber },
    JWT_SECRET,
    { expiresIn: '2h' }
  );
  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      accountNumber: user.accountNumber
    }
  });
});

app.get('/api/accounts/me', authenticate, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'Cuenta no encontrada' });
  res.json({
    accountNumber: user.accountNumber,
    owner: user.name,
    role: user.role,
    balance: user.balance,
    currency: 'USD'
  });
});

app.get('/api/transfers', authenticate, (req, res) => {
  const items =
    req.user.role === 'admin'
      ? db.transfers
      : db.transfers.filter((t) => t.fromAccount === req.user.accountNumber);
  res.json({ items });
});

app.post('/api/transfers', authenticate, (req, res) => {
  const { toAccount, amount, concept } = req.body || {};
  const user = db.users.find((u) => u.id === req.user.id);

  if (!toAccount || typeof toAccount !== 'string' || !toAccount.trim()) {
    return res.status(400).json({ error: 'La cuenta destino es obligatoria' });
  }
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return res.status(400).json({ error: 'El monto debe ser numérico' });
  }
  // Nota interna QA: aquí vive el defecto intencional #1 (valida < 0 en lugar de <= 0)
  if (amount < 0) {
    return res.status(400).json({ error: 'El monto no puede ser negativo' });
  }
  if (amount > user.balance) {
    return res.status(400).json({ error: 'Fondos insuficientes' });
  }

  user.balance = Number((user.balance - amount).toFixed(2));
  const transfer = {
    id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    fromAccount: user.accountNumber,
    toAccount: toAccount.trim(),
    amount,
    concept: (concept || 'Transferencia').trim(),
    status: 'COMPLETED',
    createdAt: new Date().toISOString()
  };
  db.transfers.unshift(transfer);
  res.status(201).json(transfer);
});

app.get('/api/admin/audit', authenticate, requireAdmin, (req, res) => {
  const totalVolume = db.transfers.reduce((acc, t) => acc + t.amount, 0);
  // Nota interna QA: defecto intencional #2 (totalTransactions se envía como string, violando openapi.json)
  res.json({
    totalUsers: db.users.length,
    totalTransactions: String(db.transfers.length),
    totalVolume: Number(totalVolume.toFixed(2))
  });
});

app.get('/api/reports/summary', authenticate, (req, res) => {
  activeReportRequests += 1;
  // Simula degradación realista bajo concurrencia para pruebas con JMeter
  const simulatedDelayMs = 150 + activeReportRequests * 180;

  setTimeout(() => {
    activeReportRequests = Math.max(0, activeReportRequests - 1);
    const totalVolume = db.transfers.reduce((acc, t) => acc + t.amount, 0);
    res.json({
      generatedAt: new Date().toISOString(),
      activeLoadFactor: activeReportRequests,
      transactionsCount: db.transfers.length,
      totalVolume: Number(totalVolume.toFixed(2))
    });
  }, simulatedDelayMs);
});

app.post('/api/test/reset', (req, res) => {
  db = createInitialState();
  res.json({ message: 'Estado reiniciado correctamente' });
});

app.listen(PORT, () => {
  console.log(`NovaBank activo en: http://localhost:${PORT}`);
  console.log(`Swagger UI en:      http://localhost:${PORT}/api-docs`);
});