const path = require('path');
const express = require('express');
const repositorio = require('./data/repositorio');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', cursos: repositorio.listar().length });
});

app.use('/cursos', require('./routes/cursos'));
app.use('/habilitados', require('./routes/habilitados'));

// Global error middleware — must be last
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.status === 413 || err.statusCode === 413) {
    return res.status(413).json({ error: 'solicitud demasiado grande' });
  }
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: 'solicitud inválida' });
  }
  console.error(err);
  return res.status(500).json({ error: 'error interno' });
});

module.exports = app;
