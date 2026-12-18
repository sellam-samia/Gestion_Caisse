'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — les routes se branchent seules (voir src/routes/index.js)
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { AppError, ERR } = require('./utils/result');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, data: { status: 'up' } }));
app.use('/api', routes);

app.use((req, res) => res.status(404).json({ ok: false, code: ERR.NOT_FOUND, message: `Route inconnue : ${req.method} ${req.originalUrl}` }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof AppError) return res.status(400).json({ ok: false, code: err.code, message: err.message });
  console.error(err);
  res.status(500).json({ ok: false, code: 'INTERNAL', message: 'Erreur interne du serveur' });
});

module.exports = app;
