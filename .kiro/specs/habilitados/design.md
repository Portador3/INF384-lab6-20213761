# Diseño: Endpoint POST /habilitados

## Overview

El endpoint `POST /habilitados` recibe en el cuerpo un objeto JSON con la clave `aprobados` (array de códigos de curso) y devuelve el subconjunto de cursos del repositorio que el alumno puede matricular: aquellos cuyo `id` no está en `aprobados` y cuyo array `prerequisites` está completamente contenido en `aprobados`.

**Flujo de datos:**

```
Cliente
  │  POST /habilitados  { "aprobados": ["1INF25", "1MAT21", ...] }
  ▼
src/routes/habilitados.js
  │  1. Validar cuerpo (JSON, campo, tipo, elementos, regex, límite)
  │  2. Deduplicar aprobados
  │  3. Llamar repositorio.listar()
  │  4. Filtrar cursos habilitados
  │  5. Proyectar campos de salida
  ▼
src/data/repositorio.js  (listar())
  │  Map en memoria ← data/cursos.json (cargado al arranque)
  ▼
Cliente  200 [ { id, name, credits, cycle, type }, ... ]
```

Los errores de validación (4xx) se resuelven dentro del mismo router antes de llamar al repositorio. Los errores no controlados se propagan al middleware de errores global que hay que crear en `app.js`.

---

## Architecture

La arquitectura sigue el mismo patrón de capas que los endpoints existentes del proyecto:

```
┌──────────────────────────────────────────────────────┐
│  HTTP Layer  (express.json middleware)               │
│    - Parseo del body JSON                            │
│    - Rechazo automático de JSON mal formado (400)    │
├──────────────────────────────────────────────────────┤
│  Route Handler  (src/routes/habilitados.js)          │
│    - Validación de la entrada                        │
│    - Algoritmo de habilitación (lógica de negocio)   │
│    - Serialización de la respuesta                   │
├──────────────────────────────────────────────────────┤
│  Repositorio  (src/data/repositorio.js)              │
│    - Map en memoria indexado por código de curso     │
│    - listar() devuelve todos los cursos con prereqs  │
├──────────────────────────────────────────────────────┤
│  Datos  (data/cursos.json)                           │
│    - 87 cursos; cargados una vez al arranque         │
└──────────────────────────────────────────────────────┘
```

**Decisiones arquitectónicas:**

- No se crea una capa de servicio separada: la lógica es una función de filtro pura y no justifica un módulo adicional en este tamaño de proyecto.
- El middleware de errores global (que hay que crear en `app.js`) normalizará los errores 4xx de Express y los 500 inesperados, garantizando que ningún stack trace llegue al cliente.

---

## Components and Interfaces

| Componente | Tipo | Responsabilidad |
|---|---|---|
| `src/routes/habilitados.js` | Nuevo | Valida el cuerpo, ejecuta el algoritmo de habilitación y serializa la respuesta. |
| `src/app.js` | Modificado — agrega el router `/habilitados` **y crea el middleware de errores global** | Monta el nuevo router con `app.use('/habilitados', require('./routes/habilitados'))` y registra el middleware de errores global (aún no existe en el código actual). |
| `src/data/repositorio.js` | Sin cambios | Expone `listar()` para obtener todos los cursos con sus `prerequisites`. |
| `tests/habilitados.test.js` | Nuevo | Tests de integración con supertest, uno por criterio de aceptación. |
| `.github/workflows/ci.yml` | Modificado | Agrega los jobs de gates (SCA, secretos, cobertura). |

### Contrato del endpoint

**Request:**

```
POST /habilitados
Content-Type: application/json

{
  "aprobados": ["1INF25", "1MAT21"]
}
```

**Response `200 OK` — caso exitoso:**

```json
[
  {
    "id": "1INF30",
    "name": "Programación 3",
    "credits": 5.0,
    "cycle": 6,
    "type": "obligatorio"
  }
]
```

El array puede estar vacío (`[]`) si ningún curso queda habilitado con la lista de aprobados recibida.

**Respuestas de error:**

| Situación | Código | Cuerpo |
|---|---|---|
| Body no es JSON válido | `400` | `{ "error": "solicitud inválida" }` |
| Body sin campo `aprobados` | `400` | `{ "error": "el campo aprobados es requerido" }` |
| `aprobados` no es un array | `400` | `{ "error": "aprobados debe ser un array" }` |
| Algún elemento no es string | `400` | `{ "error": "cada elemento de aprobados debe ser un string" }` |
| Algún elemento no cumple `^[A-Za-z0-9]{6}$` | `400` | `{ "error": "formato de código inválido" }` |
| Array con más de 100 elementos | `400` | `{ "error": "aprobados no puede superar los 100 elementos" }` |
| Error no controlado en el servidor | `500` | `{ "error": "error interno" }` |

Ninguna respuesta de error incluye el stack trace, rutas absolutas del servidor ni el valor recibido que causó el fallo.

### Algoritmo de habilitación

```
función calcularHabilitados(aprobados, cursos):
    aprobadosSet ← new Set(aprobados)          // 1. deduplicar

    habilitados ← []
    para cada curso en cursos:
        si curso.id ∈ aprobadosSet:            // 2. ya aprobado → omitir
            continuar

        todosReqAprobados ← verdadero
        para cada req en curso.prerequisites:
            si req ∉ aprobadosSet:
                todosReqAprobados ← falso
                romper

        si todosReqAprobados:                  // 3. incluir (también cuando prerequisites = [])
            habilitados.agregar(curso)

    retornar habilitados
```

**Notas sobre el algoritmo:**

- El paso 1 convierte el array `aprobados` en un `Set` antes de iterar, garantizando que los duplicados se traten como una sola aparición y que la complejidad de cada búsqueda sea O(1).
- En el paso 2, un curso ya aprobado nunca aparece en la respuesta aunque todos sus requisitos estén satisfechos.
- En el paso 3, si `prerequisites` es un array vacío, el bucle interior no ejecuta ninguna iteración, por lo que `todosReqAprobados` permanece `true` y el curso queda habilitado (siempre que no esté aprobado).
- Los códigos desconocidos en `aprobados` se conservan en el `Set`; simplemente nunca coincidirán con el `id` de ningún curso ni con ningún elemento de `prerequisites`, por lo que no afectan el resultado.

---

## Data Models

### Curso (entrada del repositorio)

```ts
{
  id: string;            // código alfanumérico de 6 caracteres, p. ej. "1INF30"
  name: string;          // nombre del curso
  credits: number;       // créditos (p. ej. 5.0)
  cycle: number | null;  // ciclo de la malla (5–10) o null para electivos sin ciclo
  type: "obligatorio" | "electivo";
  prerequisites: string[]; // array de códigos; puede estar vacío
}
```

### Cuerpo de la petición (entrada del cliente)

```ts
{
  aprobados: string[];   // array de códigos de cursos aprobados por el alumno
                         // - máximo 100 elementos
                         // - cada elemento debe cumplir /^[A-Za-z0-9]{6}$/
                         // - los duplicados se toleran (se deduplicarán)
                         // - los códigos desconocidos se toleran (se ignoran)
}
```

### Elemento del array de respuesta (salida)

```ts
{
  id: string;
  name: string;
  credits: number;
  cycle: number | null;
  type: "obligatorio" | "electivo";
  // 'prerequisites' NO se incluye en la respuesta
}
```

---

## Error Handling

| Caso | Respuesta HTTP | Cuerpo JSON | Notas |
|---|---|---|---|
| Body vacío / `Content-Type` distinto de `application/json` | `400` | `{ "error": "el campo aprobados es requerido" }` | `express.json()` no rechaza la petición; `req.body` queda como `{}`. La validación de campo ausente en el router produce la respuesta. |
| Body JSON mayor de 100 kB (límite por defecto de `express.json()`) | `413` | `{ "error": "solicitud demasiado grande" }` | El middleware de errores detecta `err.status === 413` y responde con este cuerpo. |
| JSON mal formado | `400` | `{ "error": "solicitud inválida" }` | Mismo flujo que el caso anterior. |
| Campo `aprobados` ausente | `400` | `{ "error": "el campo aprobados es requerido" }` | Validación explícita en el router. |
| `aprobados` no es array | `400` | `{ "error": "aprobados debe ser un array" }` | Validación explícita en el router. |
| Elemento no es string | `400` | `{ "error": "cada elemento de aprobados debe ser un string" }` | Validación explícita en el router. |
| Elemento no cumple regex | `400` | `{ "error": "formato de código inválido" }` | El valor inválido no se incluye en el mensaje. |
| Array supera 100 elementos | `400` | `{ "error": "aprobados no puede superar los 100 elementos" }` | El límite se verifica antes de iterar sobre los elementos. |
| Error no controlado (`throw` en repositorio u otro) | `500` | `{ "error": "error interno" }` | El middleware global captura la excepción; el detalle va solo al log del servidor. |

**Orden de las validaciones en el router** (de más temprana a más tardía):

1. Presencia y tipo de `aprobados` (array).
2. Límite de 100 elementos.
3. Tipo y formato de cada elemento (string + regex).
4. Ejecución del algoritmo.

---

## Testing Strategy

Todos los tests utilizan **supertest** sobre la app Express, sin dependencias nuevas. No se usa property-based testing porque todos los criterios de aceptación se verifican de forma precisa con ejemplos concretos (pares de entrada/salida esperada con datos del catálogo real).

### Cobertura por criterio de aceptación

| Criterio | Descripción del test |
|---|---|
| **1.1** | Enviar `{ "aprobados": ["1INF25", "1INF27", "1INF49"] }`; verificar `200`, exactamente **27 cursos** en el body, que `1INF29`, `1INF30`, `1INF31` y `1INF32` están presentes, y que `1INF25`, `1INF27` e `1INF49` no están. |
| **1.2** | Enviar `aprobados: []`; verificar `200` y que todos los cursos del body tienen `prerequisites` vacío en el repositorio. |
| **1.3** | Verificar que al menos un curso con `prerequisites: []` aparece cuando no está en `aprobados`. |
| **1.4** | Enviar un código inexistente mezclado con válidos; verificar que el resultado es idéntico al obtenido sin el código desconocido. |
| **1.5** | Enviar el mismo código dos veces; verificar que el resultado es idéntico al enviarlo una sola vez. |
| **2.1** | Enviar body `"esto no es json"` con `Content-Type: application/json`; verificar `400`, campo `error` sin stack trace ni rutas. |
| **2.2** | Enviar `{}` (sin `aprobados`); verificar `400` con campo `error`. |
| **2.3** | Enviar `{ "aprobados": "1INF25" }` (string), `{ "aprobados": 42 }` (número), `{ "aprobados": {} }` (objeto); verificar `400` en cada caso. |
| **2.4** | Enviar `{ "aprobados": [123, true, null] }`; verificar `400`. |
| **2.5** | Enviar códigos con 5 caracteres, 7 caracteres, con guion, con espacio; verificar `400` sin incluir el valor inválido en el body de respuesta. |
| **3.1** | Enviar array con 101 strings válidos; verificar `400`. Enviar array con exactamente 100 strings válidos; verificar `200`. |
| **4.1** | Mockear `repositorio.listar` para que lance un error; verificar `500` con campo `error` y sin stack trace. |

### Estructura de archivos de test

```
tests/
  habilitados.test.js   ← tests del endpoint (supertest)
```

### Equilibrio entre tests unitarios e integración

Los tests de ruta con supertest ejercen el handler completo (validación + algoritmo + serialización), lo que aporta alta confianza con pocos archivos. Se puede añadir un test unitario de la función `calcularHabilitados` si se extrae como función pura en un módulo separado; esto facilita probar la lógica sin levantar el servidor.

---

## Gates

Cada gate corre en su propio job independiente (sin `needs` entre ellos) y pueden ejecutarse en paralelo. Si un job falla, los demás continúan y el PR o push queda bloqueado si cualquiera de los jobs falla.

### Gate 1 — Análisis de composición de software (SCA)

| Gate | Umbral | Bloquea / Avisa | Etapa | Razón |
|---|---|---|---|---|
| `npm audit --audit-level=high` | Vulnerabilidad de severidad alta o crítica | **Bloquea** | PR hacia `main` y push a `main` | Detectar vulnerabilidades antes del merge evita introducirlas en la rama principal. |

**Inclusión de devDependencies en la auditoría:**
`npm audit` escanea todo el árbol de `node_modules`, incluyendo `devDependencies`, salvo que se pase la opción `--omit=dev`. Se elige **incluir las devDependencies** porque `jest` y `supertest` se ejecutan en el entorno CI con el mismo código del repositorio; una vulnerabilidad en ellos podría comprometer el pipeline. El riesgo de incluirlas es un falso positivo ocasional; el riesgo de excluirlas es dejar una superficie de ataque en CI sin monitoreo.

---

### Gate 2 — Detección de secretos (Gitleaks)

| Gate | Umbral | Bloquea / Avisa | Etapa | Razón |
|---|---|---|---|---|
| `gitleaks CLI (detect)` | Secreto o credencial detectado | **Bloquea** | PR hacia `main` y push a `main` | Un secreto confirmado en el repositorio debe detenerse antes de llegar a `main`, donde sería visible en el historial permanente. |

**Decisión de alcance de escaneo — comparación de opciones:**

| Opción | Qué escanea | Ventajas | Desventajas | ¿Elegida? |
|---|---|---|---|---|
| a) Solo commits del evento | Commits nuevos del PR o del push | Rápido; no reprocesa historial ya revisado | **No detecta secretos en commits anteriores**; incumple la política de "ningún secreto en el repo" | No |
| **b) Todo el historial (`fetch-depth: 0`)** | Todos los commits desde el inicio del repo | Cobertura total; garantiza que el historial completo no contiene secretos | Más lento en repos con historial largo | **Sí** |
| c) Solo árbol de trabajo actual | Archivos presentes en la rama | Detecta secretos en archivos aunque no estén en el diff | No detecta secretos en commits eliminados del árbol pero presentes en el historial | No |

Se elige la opción **b** con `gitleaks CLI` (`gitleaks detect`) y `actions/checkout@v4` configurado con `fetch-depth: 0` para clonar el historial completo. La política exige que no haya ningún secreto en el repositorio; escanear solo los commits del evento (opción a) no detecta secretos introducidos en commits anteriores que siguen presentes en el historial.

**Excepciones:** los falsos positivos o secretos históricos invalidados se registran en `.gitleaksignore` junto con el SHA del commit y la razón del hallazgo, para que futuros scans no bloqueen por un secreto que ya fue neutralizado (ver Decisiones de Diseño, punto 12).

---

### Gate 3 — Cobertura de código (Jest)

| Gate | Umbral | Bloquea / Avisa | Etapa | Razón |
|---|---|---|---|---|
| Jest `--coverage` + threshold de líneas | 80 % de líneas | **Bloquea** | PR hacia `main` y push a `main` | Cumple la política del Requisito 5.3 y detecta regresiones de cobertura antes de que lleguen a `main`. |

La configuración del threshold se establece en `jest.config.js` bajo la clave `coverageThreshold`:

```js
coverageThreshold: {
  global: { lines: 80 }
}
```

El job de CI ejecuta `npm test -- --coverage`; Jest devuelve exit code distinto de 0 si no se alcanza el umbral, lo que hace fallar el job.

---

## Decisiones de Diseño

| # | Punto | Decisión | Razón |
|---|---|---|---|
| 1 | **Body ausente** | Responder `400` con `{ "error": "el campo aprobados es requerido" }` | Si no se envía cuerpo, `express.json()` **no rechaza la petición**: simplemente no parsea nada y `req.body` queda como `{}` (objeto vacío). La validación de `aprobados` lo detecta como campo ausente y retorna `400`, coherente con el Requisito 2.2. |
| 2 | **Content-Type distinto de `application/json`** | Responder `400` con `{ "error": "el campo aprobados es requerido" }` | Cuando el Content-Type es distinto de `application/json`, `express.json()` **no rechaza la petición**: no parsea el cuerpo y `req.body` queda como `{}`. La validación de campo ausente produce el `400`. No se agrega un middleware adicional para esta situación. |
| 3 | **JSON mal formado** | El middleware `express.json()` lanza un error con `status 400`; el middleware de errores global lo captura y responde `400 { "error": "solicitud inválida" }` | Centralizar el manejo en el middleware de errores evita repetir lógica y garantiza que el stack trace nunca llegue al cliente (Requisito 2.1 y 4.1). |
| 4 | **Campos extra en el body** | Se permiten; solo se lee `aprobados` | No hay requisito que los prohíba y rechazarlos añadiría complejidad sin beneficio. Esta es una API de bajo acoplamiento: propiedades desconocidas se ignoran. |
| 5 | **Lista vacía `[]`** | Se trata como entrada válida y devuelve `200` con los cursos sin requisitos | El Requisito 1.2 lo especifica explícitamente. Es un caso de uso legítimo (alumno que aún no ha aprobado ningún curso). |
| 6 | **Códigos duplicados en `aprobados`** | Se normalizan con `new Set(aprobados)` antes del cálculo | El Requisito 1.5 lo exige. Usar un `Set` es O(n) en tiempo y garantiza búsquedas O(1). |
| 7 | **Códigos desconocidos en `aprobados`** | Se ignoran silenciosamente | El Requisito 1.4 lo especifica. Rechazarlos obligaría al cliente a conocer el catálogo completo antes de hacer la consulta, lo que invierte la responsabilidad. |
| 8 | **Códigos en minúsculas (p. ej. `1inf25`)** | Se tratan como válidos en formato pero se ignoran como desconocidos | La regex `^[A-Za-z0-9]{6}$` acepta letras minúsculas, por lo que un código como `1inf25` pasa la validación de formato. Sin embargo, la comparación con el catálogo es exacta (el `Set` de aprobados se usa directamente). Un código en minúsculas nunca coincidirá con ningún identificador del repositorio (que están en mayúsculas), por lo que se ignorará silenciosamente como código desconocido (Requisito 1.4). Costo: el cliente no recibe aviso de que su código no fue reconocido. |
| 9 | **Límite de 100 elementos** | Se establece en 100 | El catálogo tiene 87 cursos en total. Enviar más de 87 códigos distintos y válidos es siempre redundante. Se elige 100 como margen razonable por encima del máximo semántico para tolerar duplicados, pero lejos de tamaños que provoquen latencia problemática (una lista de 5 000 elementos demora ~40 s). El Requisito 3.1 fija este valor. |
| 10 | **Código HTTP al exceder el límite** | `400 Bad Request` | El límite es una restricción de negocio sobre la entrada: el cliente envió una petición que el servidor no está dispuesto a procesar tal como está formulada. `413 Payload Too Large` refiere al tamaño en bytes del body, no a la cardinalidad del array; usarlo aquí sería semánticamente incorrecto. |
| 11 | **Orden de la respuesta** | El orden es el de inserción del `Map` en `repositorio.js`, que refleja el orden del archivo `cursos.json`; no se garantiza ni se documenta como estable | No hay requisito de orden. Definir un orden concreto añadiría un `sort` y un acuerdo contractual que habría que mantener. Los clientes que necesiten orden deben ordenar por su cuenta. |
| 12 | **Proceso de remediación tras runs fallidos de gitleaks** | Revocar, limpiar y registrar en `.gitleaksignore` | Cuando gitleaks detecte un secreto histórico (por ejemplo, una API key expuesta en un commit anterior), el proceso de remediación es: (1) revocar el secreto en el proveedor correspondiente, (2) eliminar la dependencia innecesaria que lo introdujo (p. ej. `lodash`) y los archivos asociados (p. ej. `src/util/formato.js`) si ya no son necesarios, (3) retirar el secreto del código o de las variables de entorno del repositorio, y (4) registrar el hallazgo en `.gitleaksignore` con el SHA del commit y la razón ("secreto histórico revocado, ya no activo") para que futuros scans no bloqueen por un secreto que ya fue neutralizado. |
