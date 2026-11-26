const express = require('express');
const repositorio = require('../data/repositorio');

const router = express.Router();

const CODIGO_REGEX = /^[A-Za-z0-9]{6}$/;
const MAX_APROBADOS = 100;

router.post('/', (req, res, next) => {
  try {
    const { aprobados } = req.body ?? {};

    // 1. Presencia y tipo
    if (aprobados === undefined || aprobados === null) {
      return res.status(400).json({ error: 'el campo aprobados es requerido' });
    }
    if (!Array.isArray(aprobados)) {
      return res.status(400).json({ error: 'aprobados debe ser un array' });
    }

    // 2. Límite de elementos
    if (aprobados.length > MAX_APROBADOS) {
      return res.status(400).json({ error: 'aprobados no puede superar los 100 elementos' });
    }

    // 3. Tipo y formato de cada elemento
    for (const elemento of aprobados) {
      if (typeof elemento !== 'string') {
        return res.status(400).json({ error: 'cada elemento de aprobados debe ser un string' });
      }
      if (!CODIGO_REGEX.test(elemento)) {
        return res.status(400).json({ error: 'formato de código inválido' });
      }
    }

    // 4. Algoritmo de habilitación
    const aprobadosSet = new Set(aprobados);
    const cursos = repositorio.listar();

    const habilitados = cursos
      .filter((curso) => {
        if (aprobadosSet.has(curso.id)) return false;
        return curso.prerequisites.every((req) => aprobadosSet.has(req));
      })
      .map(({ id, name, credits, cycle, type }) => ({ id, name, credits, cycle, type }));

    return res.status(200).json(habilitados);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
