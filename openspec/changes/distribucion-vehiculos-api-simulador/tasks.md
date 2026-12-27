# Tasks

## 1. Integración y modelo mínimo

- [x] 1.1 Obtener DDL de prt_atencion y prt_atencion_detalle, verificar tipos de ID_ATENCION e ID_ATENCION_DETALLE, requisito instrumental y clasificación 4x4; relación por ID_ATENCION confirmada por el usuario; documentar consulta con ejemplos anonimizados y casos ambiguos. Verificado en Workbench sobre midatech_chrt_v2_pnl: tracción 2 = 4X4, 1 = 4X2; instrumental 3 y 4.
- [x] 1.2 Confirmar alcance administrativo solicitado; listado documentado: habilitar/deshabilitar líneas, consultar colas y carga, con consulta autenticada y cambios administrativos. Confirmado por el usuario.
- [x] 1.3 Verificar conexión y objetos existentes en midatech_chrt_dist; ejecutar las cuatro tablas de database/003_control_schema.sql con referencias ajustadas al origen y verificar claves, prefijos y catálogos. Workbench confirmó las cuatro tablas y las líneas 1 a 4 activas.
- [x] 1.4 Documentar permisos de lectura PNL y escritura dist; verificar que el adaptador no modifica las tablas de caja. Documentado en database/README.md y docs/INTEGRACION.md; src/pnl.ts solo consulta PNL.

## 2. API de asignación

- [x] 2.1 Crear API TypeScript y adaptador de lectura PNL; verificar atención inexistente, datos ambiguos y clasificación 4x4. Implementado en src/server.ts y src/pnl.ts con 404/422.
- [ ] 2.2 Implementar reparto transaccional e idempotencia por atención; probar nueve comunes, tres llegadas concurrentes, 4x4 y reimpresión sin duplicados.
- [x] 2.3 Implementar habilitación administrativa, colas paginadas y carga total por línea con auditoría; verificar permisos, conteo independiente de paginación, cola conservada al deshabilitar y reapertura con pendientes. Implementado en PATCH/GET de líneas y ds_eventos_control.
- [x] 2.4 Publicar contrato OpenAPI y ejemplo de integración para el ticket existente; verificar respuesta lineaNumero y recuperación de asignación, sin generar tickets desde dist. Publicado openapi.yaml y documentación de Caja.

## 3. Salidas SW-MAQUINARIA

- [ ] 3.1 Confirmar formato y correlación del evento instrumental con el proveedor; entregar mapeo de atención/asignación y ejemplo anonimizado.
- [x] 3.2 Implementar recepción y consulta de múltiples eventos; verificar reintentos, contenido contradictorio y varias líneas por atención. Implementado con deduplicación por SW-MAQUINARIA/eventoId y 409 contradictorio.
- [x] 3.3 Implementar liberación y conciliación de carga con auditoría; verificar liberación única y protección de asignaciones ajenas sin cierre de revisión. La primera salida correlacionada libera la carga aunque la línea efectiva difiera; el historial conserva todas las líneas.

## 4. Simulador

- [x] 4.1 Implementar estado aislado y generador reproducible con algoritmo compartido; verificar semilla, pausa y reinicio sin cambios en tablas reales. Implementado en src/simulator.ts y simulator/index.html.
- [x] 4.2 Crear vista de cuatro líneas, vehículos, colas, controles y métricas; verificar reglas 4x4, teclado y etiquetas sin depender del color. Publicado en GET /simulador con etiquetas 4x4/Común y controles de semilla, pausa y avance.

## 5. Verificación integrada

- [ ] 5.1 Probar llamada de caja, asignación, uso de línea en ticket existente y salida instrumental; verificar carga y reintentos de extremo a extremo.
- [ ] 5.2 Documentar despliegue y desactivación de integración preservando asignaciones; verificar el procedimiento en un entorno de prueba.
