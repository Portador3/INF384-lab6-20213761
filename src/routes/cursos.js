const { Router } = require('express');
const repositorio = require('../data/repositorio');

const router = Router();

// GET /cursos?ciclo=N
router.get('/', (req, res, next) => {
  try {
    const { ciclo } = req.query;

    if (ciclo !== undefined) {
      // Reject if the value was supplied more than once (array) or is empty string
      if (Array.isArray(ciclo) || ciclo === '') {
        return res
          .status(400)
          .json({ error: 'ciclo debe ser un entero entre 5 y 10' });
      }

      // Must be a whole-number string (no decimal point, no extra text)
      if (!/^\d+$/.test(ciclo)) {
        return res
          .status(400)
          .json({ error: 'ciclo debe ser un entero entre 5 y 10' });
      }

      const n = Number(ciclo);
      if (n < 5 || n > 10) {
        return res
          .status(400)
          .json({ error: 'ciclo debe ser un entero entre 5 y 10' });
      }

      const cursos = repositorio.listarPorCiclo(n);
      return res.json(
        cursos.map(({ id, name, credits, cycle, type }) => ({
          id,
          name,
          credits,
          cycle,
          type,
        })),
      );
    }

    // No filter — return all courses
    const cursos = repositorio.listar();
    return res.json(
      cursos.map(({ id, name, credits, cycle, type }) => ({
        id,
        name,
        credits,
        cycle,
        type,
      })),
    );
  } catch (err) {
    next(err);
  }
});

// GET /cursos/:codigo
router.get('/:codigo', (req, res, next) => {
  try {
    const { codigo } = req.params;
    const curso = repositorio.obtener(codigo);

    if (!curso) {
      return res.status(404).json({ error: 'curso no encontrado' });
    }

    const prerequisites = curso.prerequisites.map((prereqId) => {
      const prereq = repositorio.obtener(prereqId);
      return { id: prereqId, name: prereq ? prereq.name : prereqId };
    });

    return res.json({
      id: curso.id,
      name: curso.name,
      credits: curso.credits,
      cycle: curso.cycle,
      type: curso.type,
      prerequisites,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
