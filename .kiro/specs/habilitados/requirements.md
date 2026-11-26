# Requirements Document

## Introduction

Esta funcionalidad expone el endpoint `POST /habilitados`, que recibe la lista de cursos que un alumno ya aprobó y devuelve los cursos de la malla cuyo conjunto completo de requisitos está contenido en esa lista. Un curso sin requisitos siempre queda habilitado. El endpoint debe rechazar entradas malformadas, limitar el tamaño de la lista para evitar denegación de servicio, y nunca exponer información interna del servidor en las respuestas de error.

## Glossary

- **Sistema**: la API REST desarrollada con Node.js / Express.
- **Repositorio**: el módulo `repositorio.js` que expone `listar()` y `obtener(codigo)`.
- **Curso**: registro con campos `id`, `name`, `credits`, `cycle`, `type` y `prerequisites`.
- **Código de curso**: identificador alfanumérico de un curso (p. ej. `1INF25`).
- **aprobados**: array JSON de códigos de curso que el alumno ya aprobó, recibido en el cuerpo de la petición.
- **Curso habilitado**: curso cuyo array `prerequisites` está completamente contenido en `aprobados`.
- **Pipeline**: flujo de integración continua configurado en `.github/workflows/ci.yml`.

---

## Requirements

### Requisito 1: Calcular los cursos habilitados

**Historia de usuario:** Como alumno, quiero enviar la lista de cursos que aprobé y recibir los cursos que ya puedo matricular, para planificar mi matrícula con exactitud.

#### Criterios de aceptación

1.1 CUANDO se reciba `POST /habilitados` con un cuerpo `{"aprobados": [...]}` válido, EL Sistema DEBE responder 200 con el array de cursos cuyo `prerequisites` esté completamente contenido en `aprobados`, incluyendo los campos `id`, `name`, `credits`, `cycle` y `type` de cada curso.

1.2 CUANDO el array `aprobados` esté vacío (`[]`), EL Sistema DEBE responder 200 con el array de cursos que no tienen requisitos.

1.3 CUANDO un curso tenga `prerequisites` vacío, EL Sistema DEBE incluirlo siempre en la respuesta, independientemente del contenido de `aprobados`.

1.4 CUANDO el array `aprobados` contenga códigos que no correspondan a ningún curso registrado en el Repositorio, EL Sistema DEBE ignorar dichos códigos y calcular el resultado usando solo los códigos reconocidos.

1.5 CUANDO el array `aprobados` contenga códigos duplicados, EL Sistema DEBE tratar el conjunto de aprobados como si cada código apareciera una sola vez.

---

### Requisito 2: Validación del cuerpo de la petición

**Historia de usuario:** Como operador de la API, quiero que las peticiones malformadas sean rechazadas con un error claro, para garantizar la integridad del procesamiento.

#### Criterios de aceptación

2.1 SI el cuerpo de la petición no es JSON válido, ENTONCES EL Sistema DEBE responder 400 con un mensaje de error descriptivo y sin exponer el stack trace ni rutas de archivos del servidor.

2.2 SI el campo `aprobados` está ausente en el cuerpo, ENTONCES EL Sistema DEBE responder 400 con un mensaje de error descriptivo.

2.3 SI el campo `aprobados` no es un array JSON (por ejemplo, es un string, número u objeto), ENTONCES EL Sistema DEBE responder 400 con un mensaje de error descriptivo.

2.4 SI algún elemento del array `aprobados` no es un string, ENTONCES EL Sistema DEBE responder 400 con un mensaje de error descriptivo.

2.5 SI algún elemento del array `aprobados` contiene caracteres fuera del conjunto alfanumérico y el guion (`[A-Za-z0-9\-]`), ENTONCES EL Sistema DEBE responder 400 con un mensaje de error que indique qué valor es inválido, sin incluir el valor literal en trazas internas.

---

### Requisito 3: Protección contra denegación de servicio

**Historia de usuario:** Como operador de la API, quiero que el endpoint rechace listas excesivamente grandes, para mantener tiempos de respuesta aceptables y evitar que el servicio quede sin responder.

#### Criterios de aceptación

3.1 SI el array `aprobados` contiene más de 500 elementos, ENTONCES EL Sistema DEBE responder 400 con el mensaje `"aprobados no puede superar 500 elementos"` sin procesar la lista.

3.2 MIENTRAS el array `aprobados` tenga 500 elementos o menos, EL Sistema DEBE completar el procesamiento y devolver la respuesta en menos de 500 ms bajo carga normal.

---

### Requisito 4: Seguridad en las respuestas de error

**Historia de usuario:** Como operador de la API, quiero que los errores no revelen información interna del servidor, para reducir la superficie de ataque.

#### Criterios de aceptación

4.1 SI ocurre un error no controlado durante el procesamiento, ENTONCES EL Sistema DEBE responder 500 con un mensaje genérico de error sin incluir el stack trace ni rutas absolutas del sistema de archivos del servidor.

4.2 CUANDO el Sistema responda con cualquier código de error HTTP (4xx o 5xx), EL Sistema DEBE incluir un campo `error` con un mensaje legible en la respuesta JSON y omitir cualquier detalle de implementación interna.

---

### Requisito 5: Calidad del pipeline de integración continua

**Historia de usuario:** Como equipo de desarrollo, quiero que el pipeline verifique la calidad del código antes de fusionar a `main`, para mantener un nivel de seguridad y cobertura aceptable.

#### Criterios de aceptación

5.1 CUANDO se ejecute el pipeline sobre la rama `main`, EL Pipeline DEBE fallar si existe alguna dependencia con vulnerabilidad de severidad alta o crítica registrada en la base de datos de vulnerabilidades de npm.

5.2 CUANDO se ejecute el pipeline sobre la rama `main`, EL Pipeline DEBE fallar si se detecta algún secreto o credencial incluida en el repositorio.

5.3 SI la cobertura de líneas del conjunto de pruebas es menor al 80 %, ENTONCES EL Pipeline DEBE fallar y reportar el porcentaje de cobertura alcanzado.

---

### Requisito 6: Propiedades de corrección (property-based testing)

**Historia de usuario:** Como equipo de desarrollo, quiero verificar propiedades invariantes del algoritmo de habilitación, para detectar regresiones ante cualquier combinación de entrada.

#### Criterios de aceptación

6.1 PARA TODO subconjunto válido `aprobados` de códigos de curso, EL Sistema DEBE devolver únicamente cursos cuyo array `prerequisites` sea subconjunto de `aprobados` (propiedad de corrección: ningún curso habilitado tiene un requisito no aprobado).

6.2 PARA TODO subconjunto válido `aprobados` de códigos de curso, EL Sistema DEBE devolver TODOS los cursos cuyo `prerequisites` sea subconjunto de `aprobados` (propiedad de completitud: ningún curso habilitado es omitido).

6.3 CUANDO se llame a `POST /habilitados` dos veces con el mismo array `aprobados` (incluidos los mismos duplicados), EL Sistema DEBE devolver exactamente el mismo conjunto de cursos en ambas llamadas (propiedad de idempotencia).

6.4 CUANDO el array `aprobados` sea igual a la lista completa de identificadores de todos los cursos del Repositorio, EL Sistema DEBE devolver exactamente el mismo conjunto de cursos que `GET /cursos` (propiedad de cobertura total: aprobar todo habilita todo).

6.5 PARA TODO par de arrays `aprobados_A` y `aprobados_B` donde `aprobados_A` sea subconjunto de `aprobados_B`, EL Sistema DEBE devolver para `aprobados_A` un conjunto de cursos habilitados que sea subconjunto o igual al devuelto para `aprobados_B` (propiedad metamórfica: más aprobados nunca reduce los habilitados).
