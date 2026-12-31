# Arquitectura de MIDATECH Distribución

## Alcance

El servicio administra la asignación de líneas instrumentales. Caja conserva el registro de atención y la impresión del ticket de kilometraje en `midatech_chrt_v2_pnl`; el módulo Evaluador informa la salida efectiva; SW-MAQUINARIA aporta la integración operacional.

```text
Caja / PNL                         Evaluador
midatech_chrt_v2_pnl               ID_ATENCION + línea + fecha
        │                                      │
        │ POST /api/v1/asignaciones             │ POST /api/v1/integraciones/
        ▼                                      │ sw-maquinaria/salidas
┌──────────────────────────────────────────────▼──────┐
│ API Node.js + TypeScript + Fastify                  │
│ clasificación PNL · reparto · administración        │
└──────────────────────────┬───────────────────────────┘
                           │
                           ▼
                 MySQL midatech_chrt_dist
                 ds_lineas_atencion
                 ds_asignaciones_linea
                 ds_eventos_salida
                 ds_eventos_control
```

## Reglas de asignación

- 4x4: únicamente línea 4.
- 4x2 u otras tracciones: líneas 1, 2, 3 o 4 habilitadas.
- Se selecciona la línea con menor carga; los empates usan antigüedad y número de línea.
- Si no hay una línea habilitada, la atención se asigna igualmente a la línea compatible con menor carga y la API devuelve una alerta de contingencia.
- Un vehículo puede atravesar varias líneas; cada salida se conserva como evento independiente.
- La salida confirmada por Evaluador libera la asignación aunque la línea efectiva sea distinta de la línea asignada; se conserva la línea efectiva para trazabilidad.

## Módulos

| Módulo | Responsabilidad |
|---|---|
| `src/pnl.ts` | Lee PNL y clasifica tracción/requisito instrumental. |
| `src/domain/assignment.ts` | Calcula la línea compatible por carga. |
| `src/server.ts` | Expone API REST, transacciones, idempotencia y auditoría. |
| `simulator/index.html` | Simulación visual aislada, sin escrituras reales. |
| `monitor/index.html` | Monitor operativo de solo lectura conectado a las colas de la API. |
| `database/*.sql` | Creación, inspección y migraciones del esquema de control. |

## API principal

```text
POST  /api/v1/asignaciones
GET   /api/v1/asignaciones/{id}
GET   /api/v1/lineas
GET   /api/v1/lineas/{numero}/cola
PATCH /api/v1/lineas/{numero}
POST  /api/v1/integraciones/sw-maquinaria/salidas
GET   /api/v1/asignaciones/{id}/salidas
GET   /simulador
GET   /monitor
```

## Seguridad y límites

- Las consultas a PNL son únicamente `SELECT`.
- Las escrituras se limitan a `midatech_chrt_dist`.
- `x-api-key` protege la API de servicio.
- `DIST_ADMIN_API_KEY` protege cambios administrativos de líneas.
- Las credenciales se configuran mediante variables de entorno y no deben versionarse.

## Despliegue y revisión

1. Ejecutar `npm ci`.
2. Completar las variables de `.env.example` en un entorno protegido.
3. Ejecutar `npm run build` y luego `npm start`.
4. Aplicar `database/007_allow_non4x4_line4.sql` en instalaciones existentes.
5. Verificar `GET /health`, asignación desde Caja y salida desde Evaluador.
6. Consultar el contrato completo en [`openapi.yaml`](../openapi.yaml).
