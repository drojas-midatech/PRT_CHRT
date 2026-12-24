# Proposal

## Why

Caja ya registra las atenciones en midatech_chrt_v2_pnl y genera el ticket de kilometraje. Se necesita un servicio de distribución que devuelva una línea instrumental compatible y reparta uniformemente la carga.

## What Changes

- Crear API de asignación que reciba la referencia de atención existente y determine 4x4 con datos de prt_atencion y prt_atencion_detalle.
- Asignar 4x4 a línea 4 y distribuir 4x2/otros entre 1, 2 y 3; si ninguna línea común está habilitada, permitir que la línea 4 reciba esos vehículos como respaldo. Desempatar por antigüedad de última asignación.
- Devolver la línea al sistema de caja, responsable de imprimir y reimprimir el ticket.
- Mantener control de asignaciones, deduplicación, carga y eventos de salida EUROSYSTEM, sin gestionar revisión completa.
- Incluir API administrativa para habilitar/deshabilitar líneas, consultar colas y ver la carga de vehículos asignados por línea.
- Mantener simulador visual aislado, con cuatro líneas, entradas y salidas gráficas y métricas de distribución.

## Capabilities

### New Capabilities

- `asignacion-lineas`: reparto compatible y control de carga.
- `api-ingresos-tickets`: integración de atenciones existentes con respuesta para el ticket de caja y eventos EUROSYSTEM.
- `simulacion-visual`: demostración gráfica aislada del reparto.

### Modified Capabilities

Ninguna; aún no hay especificaciones archivadas.

## Impact

Persistencia limitada a midatech_chrt_dist, usuario existente midatech_dist_cons y cuatro tablas ds_ con columnas prefijadas por iniciales. No se modifica ni duplica la atención de midatech_chrt_v2_pnl. No se crean tickets, etapas, estaciones, revisiones ni operadores en dist. El cierre por Evaluación y las demás etapas, incluida gases 3 exclusiva para 4x4, corresponden al sistema de revisión existente.

Origen confirmado y catálogos verificados en Workbench: ID_ATENCION INT; tracción 2 = 4X4 y 1 = 4X2; tipos instrumentales 3 y 4 requieren instrumental. Las cuatro tablas ds_ y las líneas 1 a 4 ya fueron creadas en midatech_chrt_dist después de conceder REFERENCES.
