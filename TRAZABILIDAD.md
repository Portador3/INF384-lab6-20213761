# Trazabilidad

## Requisito → gate → evidencia

| Requisito | Gate (herramienta y umbral) | Bloquea / avisa | Etapa | Run fallido | Run corregido |
| --- | --- | --- | --- | --- | --- |
| 2.1 JSON inválido | Jest, tests/habilitados.test.js (criterio 2.1), 0 fallos | Bloquea | PR y main | [run #2](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45905325019) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 2.2 aprobados ausente | Jest, tests/habilitados.test.js (criterio 2.2), 0 fallos | Bloquea | PR y main | [run #2](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45905325019) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 2.3 aprobados no es lista (hallazgo 3) | Jest, tests/habilitados.test.js (criterio 2.3), 0 fallos | Bloquea | PR y main | [run #2](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45905325019) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 2.4 Elemento no es texto | Jest, tests/habilitados.test.js (criterio 2.4), 0 fallos | Bloquea | PR y main | [run #2](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45905325019) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 2.5 Código malicioso (hallazgo 2) | Jest, tests/habilitados.test.js (criterio 2.5), 0 fallos | Bloquea | PR y main | [run #2](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45905325019) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 3.1 Lista excesiva (hallazgo 1) | Jest, tests/habilitados.test.js (criterio 3.1), 0 fallos | Bloquea | PR y main | [run #2](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45905325019) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 4.1 Error sin detalles internos | Jest, tests/habilitados.test.js (criterio 4.1), 0 fallos | Bloquea | PR y main | [run #2](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45905325019) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 5.1 Dependencias | npm audit, high o critical | Bloquea | PR y main | [run #1](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45904762214) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 5.2 Secretos | gitleaks, historial completo, 1 hallazgo | Bloquea | PR y main | [run #1](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45904762214) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |
| 5.3 Cobertura | Jest, 80 % de líneas (falló con 67.79 %) | Bloquea | PR y main | [run #1](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45904762214) | [run #4](https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45906117436) |

## Cambios a la propuesta de Kiro

| Documento | Qué propuso Kiro | Qué cambiaste | Por qué |
| --- | --- | --- | --- |
| requirements.md 1.1, 1.3 | Devolver cursos con requisitos cumplidos, incluidos los aprobados | Excluir los aprobados | El pedido exige no aprobados; el ejemplo daba 30 y no 27 |
| requirements.md 3.2 | Responder en menos de 500 ms "bajo carga normal" | Eliminado | La carga no está definida y no se puede reproducir en un test |
| design.md Gate 2 | Escanear con gitleaks solo los commits del evento | Escanear todo el historial | La key ya versionada podía no detectarse y el gate saldría verde |
| design.md minúsculas | Afirmó que la regex las rechaza | Se aceptan y se ignoran como desconocidas | La regex incluye a-z; la decisión contradecía el requisito 2.5 |

## Notas

- 5.2: la clave se retiró de `config/ejemplo.env`, pero sigue en el historial (commit 7506fec). Por eso su fingerprint está en `.gitleaksignore`. Es una clave de práctica sin proveedor real; la rotación es simulada.