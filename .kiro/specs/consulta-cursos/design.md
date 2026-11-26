# Diseño: Consulta de cursos

## Visión general

API REST de solo lectura sobre los datos de `data/cursos.json`, cargados en memoria al iniciar.

## Componentes

| Componente | Responsabilidad |
| --- | --- |
| `src/data/repositorio.js` | Carga el JSON una vez y expone `listar()`, `listarPorCiclo(ciclo)` y `obtener(codigo)`. Usa un `Map` por código. |
| `src/routes/cursos.js` | Define `GET /cursos` y `GET /cursos/:codigo`. Valida parámetros y traduce resultados a respuestas HTTP. |
| `src/app.js` | Crea la app Express, sirve `public/`, monta el router en `/cursos` y registra el middleware de errores. |

## Contratos

`GET /cursos` y `GET /cursos?ciclo=N` → `200` con un arreglo de cursos:

```json
[{ "id": "1INF30", "name": "Programación 3", "credits": 5.0, "cycle": 6, "type": "obligatorio" }]
```

`GET /cursos/:codigo` → `200`:

```json
{
  "id": "1INF30",
  "name": "Programación 3",
  "credits": 5.0,
  "cycle": 6,
  "type": "obligatorio",
  "prerequisites": [{ "id": "1INF25", "name": "Programación 2" }]
}
```

## Manejo de errores

| Caso | Respuesta |
| --- | --- |
| `ciclo` inválido | `400 { "error": "ciclo debe ser un entero entre 5 y 10" }` |
| Código inexistente | `404 { "error": "curso no encontrado" }` |
| Error no controlado | `500 { "error": "error interno" }`; el detalle va solo al log |
| Error 4xx de Express (ej. JSON mal formado) | Mismo código 4xx, `{ "error": "solicitud inválida" }` |

## Estrategia de pruebas

- Tests de rutas con supertest, uno o más por criterio de aceptación.
- Tests de `repositorio.js` con los datos reales de `data/cursos.json`.
- 3.1: test que fuerza un fallo del repositorio.
- 3.2: gate de cobertura en el pipeline.

## Gates

| Gate | Umbral | Bloquea / avisa | Etapa | Por qué |
| --- | --- | --- | --- | --- |
| Cobertura (Jest) | 80 % de líneas | Bloquea | PR y main | La política exige 80 %; en PR se detecta antes del merge y en main se verifica el resultado integrado |

## Decisiones

| Decisión | Razón |
| --- | --- |
| Quitar "responder rápido" de 3.1 | No tiene un umbral que se pueda probar |
| Un solo middleware de errores | Evita exponer el stack trace y mantiene el formato `{ "error" }` |
| Conservar el código en errores 4xx | Un error del cliente no debe reportarse como 500 |