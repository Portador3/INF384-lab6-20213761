# Requirements Document

## Introduction

Esta funcionalidad expone el endpoint `POST /habilitados`, que recibe la lista de cursos que un alumno ya aprobó y devuelve los cursos no aprobados cuyo conjunto completo de requisitos está contenido en esa lista. Un curso sin requisitos queda habilitado si no está aprobado. El endpoint debe rechazar entradas malformadas, limitar el tamaño de la lista para evitar denegación de servicio, y nunca exponer información interna del servidor en las respuestas de error.

## Glossary

- **Sistema**: la API REST desarrollada con Node.js / Express.
- **Repositorio**: el módulo `repositorio.js` que expone `listar()` y `obtener(codigo)`.
- **Curso**: registro con campos `id`, `name`, `credits`, `cycle`, `type` y `prerequisites`.
- **Código de curso**: identificador alfanumérico de un curso (p. ej. `1INF25`).
- **aprobados**: array JSON de códigos de curso que el alumno ya aprobó, recibido en el cuerpo de la petición.
- **Curso habilitado**: curso cuyo `id` no está en `aprobados` y cuyo array `prerequisites` está completamente contenido en `aprobados`.
- **Pipeline**: flujo de integración continua configurado en `.github/workflows/ci.yml`.

---

## Requirements

### Requisito 1: Calcular los cursos habilitados

**Historia de usuario:** Como alumno, quiero enviar la lista de cursos que aprobé y recibir los cursos que ya puedo matricular, para planificar mi matrícula con exactitud.

#### Criterios de aceptación

1.1 CUANDO se reciba `POST /habilitados` con un cuerpo `{"aprobados": [...]}` válido, EL Sistema DEBE responder 200 con el array de cursos cuyo `prerequisites` esté completamente contenido en `aprobados` y cuyo `id` no esté en `aprobados`, incluyendo los campos `id`, `name`, `credits`, `cycle` y `type` de cada curso.

1.2 CUANDO el array `aprobados` esté vacío (`[]`), EL Sistema DEBE responder 200 con el array de cursos que no tienen requisitos.

1.3 CUANDO un curso tenga `prerequisites` vacío, EL Sistema DEBE incluirlo en la respuesta siempre que su `id` no esté en `aprobados`.

1.4 CUANDO el array `aprobados` contenga códigos que no correspondan a ningún curso registrado en el Repositorio, EL Sistema DEBE ignorar dichos códigos y calcular el resultado usando solo los códigos reconocidos.

1.5 CUANDO el array `aprobados` contenga códigos duplicados, EL Sistema DEBE tratar el conjunto de aprobados como si cada código apareciera una sola vez.

---

### Requisito 2: Validación del cuerpo de la petición

**Historia de usuario:** Como operador de la API, quiero que las peticiones malformadas sean rechazadas con un error claro, para garantizar la integridad del procesamiento.

#### Criterios de aceptación

2.1 SI el cuerpo de la petición no es JSON válido, ENTONCES EL Sistema DEBE responder 400 con un campo `error`, sin exponer el stack trace ni rutas de archivos del servidor.

2.2 SI el campo `aprobados` está ausente en el cuerpo, ENTONCES EL Sistema DEBE responder 400 con un campo `error`.

2.3 SI el campo `aprobados` no es un array JSON (por ejemplo, es un string, número u objeto), ENTONCES EL Sistema DEBE responder 400 con un campo `error`.

2.4 SI algún elemento del array `aprobados` no es un string, ENTONCES EL Sistema DEBE responder 400 con un campo `error`.

2.5 SI algún elemento del array `aprobados` no cumple la expresión regular `^[A-Za-z0-9]{6}$`, ENTONCES EL Sistema DEBE responder 400 con un campo `error`, sin incluir el valor recibido, el stack trace ni rutas del servidor.

---

### Requisito 3: Protección contra denegación de servicio

**Historia de usuario:** Como operador de la API, quiero que el endpoint rechace listas excesivamente grandes, para mantener tiempos de respuesta aceptables y evitar que el servicio quede sin responder.

#### Criterios de aceptación

3.1 SI el array `aprobados` contiene más de 100 elementos, ENTONCES EL Sistema DEBE responder 400 con un campo `error`, sin procesar la lista.

---

### Requisito 4: Seguridad en las respuestas de error

**Historia de usuario:** Como operador de la API, quiero que los errores no revelen información interna del servidor, para reducir la superficie de ataque.

#### Criterios de aceptación

4.1 SI ocurre un error no controlado durante el procesamiento, ENTONCES EL Sistema DEBE responder 500 con un campo `error`, sin incluir el stack trace ni rutas absolutas del servidor.

---

### Requisito 5: Calidad del pipeline de integración continua

**Historia de usuario:** Como equipo de desarrollo, quiero que el pipeline verifique la calidad del código antes de fusionar a `main`, para mantener un nivel de seguridad y cobertura aceptable.

#### Criterios de aceptación

5.1 SI se introduce un cambio hacia `main` y alguna dependencia tiene vulnerabilidad de severidad alta o crítica registrada en npm, ENTONCES EL Pipeline DEBE fallar.

5.2 SI se introduce un cambio hacia `main` y se detecta algún secreto o credencial en el repositorio, ENTONCES EL Pipeline DEBE fallar.

5.3 SI la cobertura de líneas del conjunto de pruebas es menor al 80 %, ENTONCES EL Pipeline DEBE fallar.
