const request = require('supertest');
const app = require('../src/app');
const repositorio = require('../src/data/repositorio');

// ─── Requisito 1.1 ────────────────────────────────────────────────────────────
describe('GET /cursos (sin filtro) — Requisito 1.1', () => {
  test('responde 200 con los 87 cursos', async () => {
    const res = await request(app).get('/cursos');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(87);
  });

  test('cada curso tiene id, name, credits, cycle y type', async () => {
    const res = await request(app).get('/cursos');

    for (const curso of res.body) {
      expect(curso).toMatchObject({
        id: expect.any(String),
        name: expect.any(String),
        credits: expect.any(Number),
        type: expect.stringMatching(/^(obligatorio|electivo)$/),
      });
      // cycle puede ser número o null
      expect(curso).toHaveProperty('cycle');
    }
  });

  test('no incluye el campo prerequisites en el listado', async () => {
    const res = await request(app).get('/cursos');

    for (const curso of res.body) {
      expect(curso).not.toHaveProperty('prerequisites');
    }
  });
});

// ─── Requisito 1.2 ────────────────────────────────────────────────────────────
describe('GET /cursos?ciclo=N — Requisito 1.2', () => {
  test.each([5, 6, 7, 8, 9, 10])(
    'ciclo=%i devuelve solo cursos de ese ciclo',
    async (n) => {
      const res = await request(app).get(`/cursos?ciclo=${n}`);

      expect(res.status).toBe(200);
      // Should match the repository count
      const esperados = repositorio.listarPorCiclo(n);
      expect(res.body).toHaveLength(esperados.length);
      expect(res.body.every((c) => c.cycle === n)).toBe(true);
    },
  );

  test('ciclo=5 devuelve 7 cursos', async () => {
    const res = await request(app).get('/cursos?ciclo=5');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(7);
  });

  test('ciclo=10 devuelve 3 cursos', async () => {
    const res = await request(app).get('/cursos?ciclo=10');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
  });
});

// ─── Requisito 1.3 ────────────────────────────────────────────────────────────
describe('GET /cursos?ciclo=inválido — Requisito 1.3', () => {
  const ERROR_MSG = 'ciclo debe ser un entero entre 5 y 10';

  test('ciclo fuera de rango (4) → 400', async () => {
    const res = await request(app).get('/cursos?ciclo=4');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: ERROR_MSG });
  });

  test('ciclo fuera de rango (11) → 400', async () => {
    const res = await request(app).get('/cursos?ciclo=11');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: ERROR_MSG });
  });

  test('ciclo vacío (?ciclo=) → 400', async () => {
    const res = await request(app).get('/cursos?ciclo=');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: ERROR_MSG });
  });

  test('ciclo decimal (5.5) → 400', async () => {
    const res = await request(app).get('/cursos?ciclo=5.5');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: ERROR_MSG });
  });

  test('ciclo con texto (abc) → 400', async () => {
    const res = await request(app).get('/cursos?ciclo=abc');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: ERROR_MSG });
  });

  test('ciclo repetido (?ciclo=5&ciclo=6) → 400', async () => {
    const res = await request(app).get('/cursos?ciclo=5&ciclo=6');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: ERROR_MSG });
  });

  test('ciclo con texto mixto (5abc) → 400', async () => {
    const res = await request(app).get('/cursos?ciclo=5abc');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: ERROR_MSG });
  });
});
