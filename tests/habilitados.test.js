const request = require('supertest');
const app = require('../src/app');
const repositorio = require('../src/data/repositorio');

// ─── Criterio 1.1 — Requisito 1.1 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 1.1 (Requisito 1.1)', () => {
  const APROBADOS = ['1INF25', '1INF27', '1INF49'];

  test('responde 200 con exactamente 27 cursos', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: APROBADOS });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(27);
  });

  test('incluye 1INF29, 1INF30, 1INF31 y 1INF32 en el resultado', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: APROBADOS });

    const ids = res.body.map((c) => c.id);
    expect(ids).toContain('1INF29');
    expect(ids).toContain('1INF30');
    expect(ids).toContain('1INF31');
    expect(ids).toContain('1INF32');
  });

  test('no incluye los cursos aprobados en el resultado', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: APROBADOS });

    const ids = res.body.map((c) => c.id);
    expect(ids).not.toContain('1INF25');
    expect(ids).not.toContain('1INF27');
    expect(ids).not.toContain('1INF49');
  });

  test('cada curso tiene id, name, credits, cycle y type, sin prerequisites', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: APROBADOS });

    for (const curso of res.body) {
      expect(curso).toMatchObject({
        id: expect.any(String),
        name: expect.any(String),
        credits: expect.any(Number),
        type: expect.stringMatching(/^(obligatorio|electivo)$/),
      });
      expect(curso).toHaveProperty('cycle');
      expect(curso).not.toHaveProperty('prerequisites');
    }
  });
});

// ─── Criterio 1.2 — Requisito 1.2 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 1.2 (Requisito 1.2)', () => {
  test('con aprobados vacío responde 200 y todos los cursos devueltos no tienen requisitos', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(200);

    const catalogo = repositorio.listar();
    const porId = new Map(catalogo.map((c) => [c.id, c]));

    for (const curso of res.body) {
      const enRepo = porId.get(curso.id);
      expect(enRepo).toBeDefined();
      expect(enRepo.prerequisites).toHaveLength(0);
    }
  });
});

// ─── Criterio 1.3 — Requisito 1.3 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 1.3 (Requisito 1.3)', () => {
  test('cursos con prerequisites vacío y no aprobados aparecen en la respuesta', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [] });

    expect(res.status).toBe(200);

    const catalogo = repositorio.listar();
    const cursosConReqVacio = catalogo.filter((c) => c.prerequisites.length === 0);
    expect(cursosConReqVacio.length).toBeGreaterThan(0);

    const idsRespuesta = new Set(res.body.map((c) => c.id));
    const aparece = cursosConReqVacio.some((c) => idsRespuesta.has(c.id));
    expect(aparece).toBe(true);
  });
});

// ─── Criterio 1.4 — Requisito 1.4 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 1.4 (Requisito 1.4)', () => {
  test('un código desconocido no altera el resultado', async () => {
    const base = ['1INF25', '1INF27', '1INF49'];

    const resA = await request(app)
      .post('/habilitados')
      .send({ aprobados: base });

    const resB = await request(app)
      .post('/habilitados')
      .send({ aprobados: [...base, 'ZZZZZZ'] });

    expect(resA.status).toBe(200);
    expect(resB.status).toBe(200);
    expect(resB.body).toHaveLength(resA.body.length);

    const idsA = new Set(resA.body.map((c) => c.id));
    const idsB = new Set(resB.body.map((c) => c.id));
    expect([...idsA].sort()).toEqual([...idsB].sort());
  });
});

// ─── Criterio 1.5 — Requisito 1.5 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 1.5 (Requisito 1.5)', () => {
  test('códigos duplicados en aprobados no alteran el resultado', async () => {
    const base = ['1INF25', '1INF27', '1INF49'];

    const resA = await request(app)
      .post('/habilitados')
      .send({ aprobados: base });

    const resB = await request(app)
      .post('/habilitados')
      .send({ aprobados: [...base, '1INF25'] });

    expect(resA.status).toBe(200);
    expect(resB.status).toBe(200);
    expect(resB.body).toHaveLength(resA.body.length);

    const idsA = new Set(resA.body.map((c) => c.id));
    const idsB = new Set(resB.body.map((c) => c.id));
    expect([...idsA].sort()).toEqual([...idsB].sort());
  });
});

// ─── Criterio 2.1 — Requisito 2.1 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 2.1 (Requisito 2.1)', () => {
  test('body no-JSON con Content-Type application/json devuelve 400 con error sin stack trace', async () => {
    const res = await request(app)
      .post('/habilitados')
      .set('Content-Type', 'application/json')
      .send('esto no es json');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
    expect(typeof res.body.error).toBe('string');

    const bodyStr = JSON.stringify(res.body);
    expect(bodyStr).not.toMatch(/[/\\][a-zA-Z]/);
  });
});

// ─── Criterio 2.2 — Requisito 2.2 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 2.2 (Requisito 2.2)', () => {
  test('body sin campo aprobados devuelve 400 con error', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
    expect(typeof res.body.error).toBe('string');
  });
});

// ─── Criterio 2.3 — Requisito 2.3 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 2.3 (Requisito 2.3)', () => {
  test('aprobados como string devuelve 400', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: '1INF25' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('aprobados como número devuelve 400', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: 42 });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('aprobados como objeto devuelve 400', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: {} });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

// ─── Criterio 2.4 — Requisito 2.4 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 2.4 (Requisito 2.4)', () => {
  test('array con elementos no-string devuelve 400', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: [123, true, null] });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

// ─── Criterio 2.5 — Requisito 2.5 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 2.5 (Requisito 2.5)', () => {
  const codigosInvalidos = [
    '1INF2',          // 5 chars
    '1INF250',        // 7 chars
    '1INF-5',         // guion
    '1INF 5',         // espacio
    '1INF30<script>', // caracteres especiales
  ];

  test.each(codigosInvalidos)(
    'código inválido "%s" devuelve 400 sin eco del valor',
    async (codigo) => {
      const res = await request(app)
        .post('/habilitados')
        .send({ aprobados: [codigo] });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');

      const bodyStr = JSON.stringify(res.body);
      expect(bodyStr).not.toContain(codigo);
      expect(bodyStr).not.toMatch(/[/\\][a-zA-Z]/);
    },
  );
});

// ─── Criterio 3.1 — Requisito 3.1 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 3.1 (Requisito 3.1)', () => {
  function generarCodigos(n) {
    return Array.from({ length: n }, (_, i) => {
      const num = String(i + 1).padStart(4, '0');
      return `AA${num}`;
    });
  }

  test('array con 101 elementos válidos devuelve 400', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: generarCodigos(101) });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('array con exactamente 100 elementos válidos devuelve 200', async () => {
    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: generarCodigos(100) });

    expect(res.status).toBe(200);
  });
});

// ─── Criterio 4.1 — Requisito 4.1 ────────────────────────────────────────────
describe('POST /habilitados — Criterio 4.1 (Requisito 4.1)', () => {
  let spy;

  afterEach(() => {
    if (spy) {
      spy.mockRestore();
      spy = null;
    }
  });

  test('error no controlado en repositorio.listar devuelve 500 con error sin stack trace', async () => {
    spy = jest.spyOn(repositorio, 'listar').mockImplementation(() => {
      throw new Error('DB error simulado');
    });

    const res = await request(app)
      .post('/habilitados')
      .send({ aprobados: ['1INF25'] });

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error');
    expect(typeof res.body.error).toBe('string');

    const bodyStr = JSON.stringify(res.body);
    expect(bodyStr).not.toContain('stack');
    expect(bodyStr).not.toMatch(/[/\\][a-zA-Z]/);
  });
});
