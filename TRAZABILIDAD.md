# Trazabilidad

## Requisito → gate → evidencia

| Requisito | Gate (herramienta y umbral) | Bloquea / avisa | Etapa | Run fallido | Run corregido |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## Cambios a la propuesta de Kiro

| Documento | Qué propuso Kiro | Qué cambiaste | Por qué |
| --- | --- | --- | --- |
| requirements.md 1.1, 1.3 | Devolver cursos con requisitos cumplidos, incluidos los aprobados | Excluir los aprobados | El pedido exige no aprobados; el ejemplo daba 30 y no 27 |
| requirements.md 3.2 | Responder en menos de 500 ms "bajo carga normal" | Eliminado | La carga no está definida y no se puede reproducir en un test |
| design.md Gate 2 | Escanear con gitleaks solo los commits del evento | Escanear todo el historial | La key ya versionada podía no detectarse y el gate saldría verde |
| design.md minúsculas | Afirmó que la regex las rechaza | Se aceptan y se ignoran como desconocidas | La regex incluye a-z; la decisión contradecía el requisito 2.5 |
| 5.1 Dependencias | npm audit, high o critical | Bloquea | PR y main | https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45904762214 | pendiente |
| 5.2 Secretos | gitleaks, historial completo, 1 hallazgo | Bloquea | PR y main | https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45904762214 | pendiente |
| 5.3 Cobertura | Jest, 80 % de líneas (falló con 67.79 %) | Bloquea | PR y main | https://github.com/Portador3/INF384-lab6-20213761/actions/runs/45904762214 | pendiente |
