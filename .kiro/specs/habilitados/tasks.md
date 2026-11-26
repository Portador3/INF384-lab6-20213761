# Implementation Plan: Endpoint POST /habilitados

## Overview

Orden: gates de CI → tests → implementación → correcciones para dejar el pipeline en verde.

## Tasks

- [ ] 1. Configurar gates de integración continua (sin corregir hallazgos)
  - [ ] 1.1 Agregar job `sca` en `.github/workflows/ci.yml`
    - Job independiente, sin `needs`: `npm ci` y `npm audit --audit-level=high`.
    - _Requisitos: Requisito 5.1_

  - [ ] 1.2 Agregar job `secretos` en `.github/workflows/ci.yml`
    - Job independiente, sin `needs`, con `actions/checkout@v4` y `fetch-depth: 0`.
    - Instalar gitleaks CLI y ejecutar `gitleaks detect --verbose --redact`.
    - _Requisitos: Requisito 5.2_

  - [ ] 1.3 Renombrar el job `build` a `tests`
    - No modificar otro aspecto del job.
    - _Requisitos: Requisito 5.3_

  - [ ] 1.4 Agregar umbral de cobertura en `jest.config.js`
    - `coverageThreshold: { global: { lines: 80 } }`
    - _Requisitos: Requisito 5.3_

  - [ ] 1.5 Ejecutar cobertura en el job `tests`
    - Cambiar `npm test` por `npm test -- --coverage`.
    - _Requisitos: Requisito 5.3_

- [ ] 2. Tests del endpoint (antes de implementar), en `tests/habilitados.test.js`
  - [ ] 2.1 Criterio 1.1
    - Con `["1INF25","1INF27","1INF49"]`: 200 y exactamente 27 cursos, incluidos `1INF29`, `1INF30`, `1INF31` y `1INF32`, sin los aprobados.
    - Cada elemento tiene `id`, `name`, `credits`, `cycle` y `type`, sin `prerequisites`.
    - _Requisitos: Requisito 1.1_

  - [ ] 2.2 Criterio 1.2
    - Con `[]`: 200 y todos los cursos devueltos no tienen requisitos.
    - _Requisitos: Requisito 1.2_

  - [ ] 2.3 Criterio 1.3
    - Un curso sin requisitos y no aprobado aparece en la respuesta.
    - _Requisitos: Requisito 1.3_

  - [ ] 2.4 Criterio 1.4
    - Agregar `"ZZZZZZ"` a códigos válidos no cambia el resultado.
    - _Requisitos: Requisito 1.4_

  - [ ] 2.5 Criterio 1.5
    - Repetir un código no cambia el resultado.
    - _Requisitos: Requisito 1.5_

  - [ ] 2.6 Criterio 2.1
    - Body no JSON con `Content-Type: application/json`: 400, campo `error`, sin stack trace ni rutas.
    - _Requisitos: Requisito 2.1_

  - [ ] 2.7 Criterio 2.2
    - Con `{}`: 400 y campo `error`.
    - _Requisitos: Requisito 2.2_

  - [ ] 2.8 Criterio 2.3
    - `aprobados` como string, número y objeto: 400 y campo `error`.
    - _Requisitos: Requisito 2.3_

  - [ ] 2.9 Criterio 2.4
    - Con `[123, true, null]`: 400 y campo `error`.
    - _Requisitos: Requisito 2.4_

  - [ ] 2.10 Criterio 2.5
    - Códigos de 5 y 7 caracteres, con guion, con espacio y `1INF30<script>`: 400, campo `error`, sin el valor recibido, stack trace ni rutas.
    - _Requisitos: Requisito 2.5_

  - [ ] 2.11 Criterio 3.1
    - 101 códigos válidos: 400. Exactamente 100: 200.
    - _Requisitos: Requisito 3.1_

  - [ ] 2.12 Criterio 4.1
    - Simular un error en `repositorio.listar`: 500, campo `error`, sin stack trace ni rutas.
    - _Requisitos: Requisito 4.1_

- [ ] 3. Verificar que los tests fallan
  - Ejecutar `npx jest habilitados` y confirmar que fallan porque el endpoint no existe.

- [ ] 4. Implementación del endpoint
  - [ ] 4.1 Middleware de errores en `src/app.js`, después de todos los routers
    - Primero: si el estado es 413, responder 413 `{ "error": "solicitud demasiado grande" }`.
    - Luego: cualquier otro 4xx conserva su código con `{ "error": "solicitud inválida" }`.
    - El resto: 500 `{ "error": "error interno" }`, con el detalle solo en el log.
    - _Requisitos: Requisito 2.1, Requisito 4.1_

  - [ ] 4.2 Crear `src/routes/habilitados.js` con `POST /`
    - Validar en orden: `aprobados` es array, máximo 100 elementos, cada elemento es string y cumple `^[A-Za-z0-9]{6}$`.
    - Usar un `Set` y devolver los cursos no aprobados cuyos requisitos estén todos en el set.
    - Responder 200 con `{ id, name, credits, cycle, type }`.
    - _Requisitos: Requisito 1.1, Requisito 1.2, Requisito 1.3, Requisito 1.4, Requisito 1.5, Requisito 2.2, Requisito 2.3, Requisito 2.4, Requisito 2.5, Requisito 3.1_

  - [ ] 4.3 Montar el router en `src/app.js`
    - `app.use('/habilitados', require('./routes/habilitados'))` antes del middleware de errores.
    - _Requisitos: Requisito 1.1_

- [ ] 5. Verificar que todos los tests pasan
  - Ejecutar `npm test`.

- [ ] 6. Correcciones para dejar el pipeline en verde (después de guardar los runs fallidos)
  - [ ] 6.1 Eliminar `src/util/formato.js`
    - _Requisitos: Requisito 5.1, Requisito 5.3_

  - [ ] 6.2 Eliminar `lodash`
    - Ejecutar `npm uninstall lodash`, que actualiza `package.json` y `package-lock.json`.
    - _Requisitos: Requisito 5.1_

  - [ ] 6.3 Corregir el secreto
    - Retirar el valor de `CATALOGO_API_KEY` en `config/ejemplo.env`.
    - Crear `.gitleaksignore` con el fingerprint que reporte gitleaks, precedido de un comentario `#` con la razón real.
    - _Requisitos: Requisito 5.2_

- [ ] 7. Verificación final
  - `npm test -- --coverage` con 80 % o más, `npm audit --audit-level=high` sin hallazgos y run de `main` en verde.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["1.4"] },
    { "id": 4, "tasks": ["1.5"] },
    { "id": 5, "tasks": ["2.1"] },
    { "id": 6, "tasks": ["2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "2.8", "2.9", "2.10", "2.11", "2.12"] },
    { "id": 7, "tasks": ["3"] },
    { "id": 8, "tasks": ["4.1"] },
    { "id": 9, "tasks": ["4.2"] },
    { "id": 10, "tasks": ["4.3"] },
    { "id": 11, "tasks": ["5"] },
    { "id": 12, "tasks": ["6.1"] },
    { "id": 13, "tasks": ["6.2"] },
    { "id": 14, "tasks": ["6.3"] },
    { "id": 15, "tasks": ["7"] }
  ]
}
```