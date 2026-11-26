# Implementation Plan: Endpoint POST /habilitados

## Overview

Implementación del endpoint `POST /habilitados` que, dado un array de códigos de cursos aprobados, devuelve los cursos que el alumno ya puede matricular. El flujo de trabajo sigue el orden: configuración de gates de CI → tests (TDD) → implementación del endpoint → correcciones para dejar el pipeline en verde.

## Tasks

- [ ] 1. Bloque 1 — Configurar gates de integración continua
  - [ ] 1.1 Agregar job `sca` en `.github/workflows/ci.yml`
    - Crear un job independiente (sin `needs`) llamado `sca` que ejecute `npm ci` seguido de `npm audit --audit-level=high`.
    - El job debe dispararse en `push` a `main` y en `pull_request` hacia `main`, igual que el resto.
    - No se espera que el gate pase en este punto; se configura para que el hallazgo quede registrado.
    - _Requisitos: Requisito 5.1_

  - [ ] 1.2 Agregar job `secretos` en `.github/workflows/ci.yml`
    - Crear un job independiente (sin `needs`) llamado `secretos`.
    - Usar `actions/checkout@v4` con `fetch-depth: 0` para clonar el historial completo.
    - Instalar y ejecutar `gitleaks CLI` con `gitleaks detect`.
    - El job debe dispararse en `push` a `main` y en `pull_request` hacia `main`.
    - No se espera que el gate pase en este punto; se configura para registrar cualquier hallazgo.
    - _Requisitos: Requisito 5.2_

  - [ ] 1.3 Renombrar el job `build` a `tests` en `.github/workflows/ci.yml`
    - Cambiar el identificador del job de `build` a `tests` para reflejar su propósito real.
    - No modificar ningún otro aspecto del job.
    - _Requisitos: Requisito 5.3_

  - [ ] 1.4 Agregar umbral de cobertura en `jest.config.js`
    - Añadir la clave `coverageThreshold: { global: { lines: 80 } }` al objeto exportado.
    - El job `tests` en CI ya ejecuta `npm test`; se actualizará más adelante para pasar `--coverage`.
    - _Requisitos: Requisito 5.3_

  - [ ] 1.5 Actualizar el job `tests` en `ci.yml` para ejecutar cobertura
    - Cambiar el paso `Ejecutar pruebas` de `npm test` a `npm test -- --coverage`.
    - _Requisitos: Requisito 5.3_

- [ ] 2. Bloque 2 — Tests del endpoint (TDD: escribir antes de implementar)
  - [ ] 2.1 Crear `tests/habilitados.test.js` con los tests del criterio 1.1
    - Enviar `POST /habilitados` con `{ "aprobados": ["1INF25","1INF27","1INF49"] }`.
    - Verificar respuesta 200 con exactamente 27 cursos en el body.
    - Verificar que `1INF29`, `1INF30`, `1INF31` y `1INF32` están presentes en el body.
    - Verificar que `1INF25`, `1INF27` e `1INF49` **no** están en el body.
    - Verificar que cada elemento tiene los campos `id`, `name`, `credits`, `cycle` y `type`, y que no incluye `prerequisites`.
    - _Requisitos: Requisito 1.1_

  - [ ] 2.2 Agregar test del criterio 1.2 en `tests/habilitados.test.js`
    - Enviar `{ "aprobados": [] }`.
    - Verificar respuesta 200 y que todos los cursos del body tienen `prerequisites` vacío en el repositorio.
    - _Requisitos: Requisito 1.2_

  - [ ] 2.3 Agregar test del criterio 1.3 en `tests/habilitados.test.js`
    - Verificar que al menos un curso con `prerequisites: []` cuyo `id` no está en `aprobados` aparece en la respuesta.
    - _Requisitos: Requisito 1.3_

  - [ ] 2.4 Agregar test del criterio 1.4 en `tests/habilitados.test.js`
    - Enviar un código inexistente (p. ej. `"ZZZZZZ"`) mezclado con códigos válidos.
    - Verificar que el resultado es idéntico al obtenido sin el código desconocido.
    - _Requisitos: Requisito 1.4_

  - [ ] 2.5 Agregar test del criterio 1.5 en `tests/habilitados.test.js`
    - Enviar el mismo código dos veces en el array `aprobados`.
    - Verificar que el resultado es idéntico al enviarlo una sola vez.
    - _Requisitos: Requisito 1.5_

  - [ ] 2.6 Agregar test del criterio 2.1 en `tests/habilitados.test.js`
    - Enviar body `"esto no es json"` con `Content-Type: application/json`.
    - Verificar respuesta 400, presencia del campo `error`, y ausencia de stack trace o rutas del servidor.
    - _Requisitos: Requisito 2.1_

  - [ ] 2.7 Agregar test del criterio 2.2 en `tests/habilitados.test.js`
    - Enviar `{}` (body sin el campo `aprobados`).
    - Verificar respuesta 400 con campo `error`.
    - _Requisitos: Requisito 2.2_

  - [ ] 2.8 Agregar tests del criterio 2.3 en `tests/habilitados.test.js`
    - Enviar `{ "aprobados": "1INF25" }` (string), `{ "aprobados": 42 }` (número) y `{ "aprobados": {} }` (objeto).
    - Verificar respuesta 400 con campo `error` en cada caso.
    - _Requisitos: Requisito 2.3_

  - [ ] 2.9 Agregar test del criterio 2.4 en `tests/habilitados.test.js`
    - Enviar `{ "aprobados": [123, true, null] }`.
    - Verificar respuesta 400 con campo `error`.
    - _Requisitos: Requisito 2.4_

  - [ ] 2.10 Agregar tests del criterio 2.5 en `tests/habilitados.test.js`
    - Enviar códigos con 5 caracteres, 7 caracteres, con guion y con espacio.
    - Verificar respuesta 400 con campo `error` que **no** incluye el valor inválido recibido.
    - _Requisitos: Requisito 2.5_

  - [ ] 2.11 Agregar tests del criterio 3.1 en `tests/habilitados.test.js`
    - Enviar array de 101 strings válidos → verificar 400.
    - Enviar array de exactamente 100 strings válidos → verificar 200.
    - _Requisitos: Requisito 3.1_

  - [ ] 2.12 Agregar test del criterio 4.1 en `tests/habilitados.test.js`
    - Mockear `repositorio.listar` para que lance un error en tiempo de ejecución.
    - Verificar respuesta 500 con campo `error` y sin stack trace ni rutas del servidor.
    - _Requisitos: Requisito 4.1_

- [ ] 3. Punto de verificación — Confirmar que los tests fallan correctamente
  - Ejecutar la suite con `npm test -- --testPathPattern=habilitados --run` (o equivalente) y confirmar que todos los tests del bloque 2 fallan porque el endpoint aún no existe.
  - Preguntar al usuario si hay ajustes antes de continuar con la implementación.

- [ ] 4. Bloque 3 — Implementación del endpoint
  - [ ] 4.1 Agregar middleware de errores global en `src/app.js`
    - Registrar un middleware de cuatro parámetros `(err, req, res, next)` **después** de todos los routers.
    - Si `err.status` o `err.statusCode` es un valor 4xx (p. ej. 400 de `express.json()`), responder con ese mismo código y `{ "error": "solicitud inválida" }`.
    - Si `err.status === 413`, responder 413 con `{ "error": "solicitud demasiado grande" }`.
    - Para cualquier otro error, responder 500 con `{ "error": "error interno" }`.
    - Nunca incluir `err.stack`, rutas de archivos ni el mensaje original del error en la respuesta al cliente.
    - _Requisitos: Requisito 2.1, Requisito 4.1_

  - [ ] 4.2 Crear `src/routes/habilitados.js` con el handler de `POST /habilitados`
    - Validar en orden: presencia y tipo de `aprobados` (array), límite de 100 elementos, tipo string y formato `^[A-Za-z0-9]{6}$` de cada elemento.
    - Deduplicar `aprobados` con `new Set(aprobados)`.
    - Llamar a `repositorio.listar()` y filtrar los cursos habilitados: `id` no está en el set **y** todos los elementos de `prerequisites` están en el set.
    - Responder 200 con el array de objetos `{ id, name, credits, cycle, type }` (sin `prerequisites`).
    - Propagar errores inesperados con `next(err)`.
    - _Requisitos: Requisito 1.1, Requisito 1.2, Requisito 1.3, Requisito 1.4, Requisito 1.5, Requisito 2.2, Requisito 2.3, Requisito 2.4, Requisito 2.5, Requisito 3.1_

  - [ ] 4.3 Montar el router en `src/app.js`
    - Agregar `app.use('/habilitados', require('./routes/habilitados'))` antes del middleware de errores global.
    - _Requisitos: Requisito 1.1_

- [ ] 5. Punto de verificación — Confirmar que todos los tests pasan
  - Ejecutar `npm test -- --run` y confirmar que la suite completa pasa (incluidos los tests existentes de `/cursos` y `/health`).
  - Preguntar al usuario si hay ajustes antes de continuar con las correcciones del pipeline.

- [ ] 6. Bloque 4 — Correcciones para dejar el pipeline en verde
  - [ ] 6.1 Eliminar `lodash` del proyecto
    - Quitar `lodash` de `dependencies` en `package.json`.
    - Verificar que ningún archivo en `src/` importa `lodash` tras eliminar `src/util/formato.js`.
    - _Requisitos: Requisito 5.1_

  - [ ] 6.2 Eliminar `src/util/formato.js`
    - Borrar el archivo `src/util/formato.js` que introducía la dependencia de `lodash`.
    - _Requisitos: Requisito 5.1_

  - [ ] 6.3 Registrar el hallazgo histórico en `.gitleaksignore`
    - Crear el archivo `.gitleaksignore` en la raíz del repositorio.
    - Añadir una entrada con el SHA del commit donde se detecta el secreto y la razón: "secreto histórico revocado, ya no activo".
    - _Requisitos: Requisito 5.2_

- [ ] 7. Punto de verificación final — Pipeline en verde
  - Ejecutar `npm test -- --coverage --run` y verificar que la cobertura de líneas supera el 80 %.
  - Verificar que `npm audit --audit-level=high` no reporta vulnerabilidades altas ni críticas.
  - Preguntar al usuario si quedan ajustes pendientes antes de cerrar la feature.

## Notes

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido.
- No se usa property-based testing porque todos los criterios de aceptación se verifican con ejemplos concretos.
- No se agregan dependencias nuevas al proyecto.
- El orden de los bloques es: gates → tests (TDD) → implementación → correcciones de pipeline.
- El límite de 100 elementos se verifica antes de iterar sobre los elementos del array.
- La deduplicación con `Set` garantiza que los duplicados no afecten el cálculo (Requisito 1.5).
- Los códigos desconocidos se conservan en el `Set` y simplemente no coinciden con ningún curso (Requisito 1.4).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4"] },
    { "id": 1, "tasks": ["1.5"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.4", "2.5"] },
    { "id": 4, "tasks": ["2.6", "2.7", "2.8", "2.9", "2.10", "2.11", "2.12"] },
    { "id": 5, "tasks": ["3"] },
    { "id": 6, "tasks": ["4.1"] },
    { "id": 7, "tasks": ["4.2"] },
    { "id": 8, "tasks": ["4.3"] },
    { "id": 9, "tasks": ["5"] },
    { "id": 10, "tasks": ["6.1", "6.2", "6.3"] },
    { "id": 11, "tasks": ["7"] }
  ]
}
```
