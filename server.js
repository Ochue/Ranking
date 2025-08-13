/**
 * Ranking de Asesores en tiempo real
 * Backend: Node.js + Express + Socket.IO
 * Hospedaje: Render (gratis)
 */
const express = require('express');
const http = require('http');
const path = require('path');
const bodyParser = require('body-parser');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

const PORT = process.env.PORT || 3000;

// --- Datos en memoria (rápido para empezar).
// Nota: En Render gratis, si el servicio se reinicia, los datos en memoria se pierden.
const advisors = new Map(); // name -> { name, total, lastUpdate }
const transactions = [];    // { name, amount, at }

const REWARD_AMOUNTS = new Set([5000, 10000, 20000, 30000, 40000]);

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helpers
function getRanking() {
  return Array.from(advisors.values())
    .sort((a, b) => b.total - a.total);
}

function addAdvisorIfNeeded(name) {
  const clean = (name || '').toString().trim();
  if (!clean) return null;
  if (!advisors.has(clean)) {
    advisors.set(clean, { name: clean, total: 0, lastUpdate: new Date().toISOString() });
  }
  return advisors.get(clean);
}

// Rutas API
app.get('/api/asesores', (req, res) => {
  res.json({ ok: true, data: getRanking() });
});

// Agregar/actualizar monto
app.post('/api/ingreso', (req, res) => {
  try {
    let { name, amount } = req.body || {};
    if (!name) return res.status(400).json({ ok: false, error: 'Falta el nombre del asesor.' });

    amount = Number(amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ ok: false, error: 'Monto inválido.' });
    }

    const adv = addAdvisorIfNeeded(name);
    adv.total += amount;
    adv.lastUpdate = new Date().toISOString();

    const tx = { name: adv.name, amount, at: new Date().toISOString() };
    transactions.push(tx);

    // Emitir actualización a todos los clientes conectados
    io.emit('ranking:update', getRanking());

    // Si el monto ingresado coincide con un premio, emitir evento especial
    if (REWARD_AMOUNTS.has(amount)) {
      io.emit('ranking:reward', { name: adv.name, amount });
    }

    res.json({ ok: true, data: adv });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Error en el servidor.' });
  }
});

// Agregar asesor manualmente (sin monto)
app.post('/api/asesor', (req, res) => {
  let { name } = req.body || {};
  if (!name) return res.status(400).json({ ok: false, error: 'Falta el nombre.' });
  const adv = addAdvisorIfNeeded(name);
  res.json({ ok: true, data: adv });
});

// Página de ranking (pantalla TV)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Página de panel para ingresar montos
app.get('/panel', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'panel.html'));
});

// Socket.IO
io.on('connection', (socket) => {
  // Enviar ranking inicial al nuevo cliente
  socket.emit('ranking:update', getRanking());
});

// Iniciar servidor
server.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
