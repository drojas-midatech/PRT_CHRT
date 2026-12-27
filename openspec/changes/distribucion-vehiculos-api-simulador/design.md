# Design

## Context

Caja existe en midatech_chrt_v2_pnl.prt_atencion y prt_atencion_detalle y emite el ticket impreso. El usuario confirmó la existencia de midatech_chrt_dist y midatech_dist_cons. Solo hay documentación y SQL preparado en este espacio; no hay aplicación; acceso autenticado de Workbench verificado.

## Goals / Non-Goals

**Goals:** asignar una línea instrumental por atención, identificar 4x4 desde el origen, gestionar carga y devolver datos que caja imprime.

**Non-Goals:** registrar nuevamente la atención, generar tickets, gestionar etapas o estaciones, cerrar revisiones, crear usuarios de negocio o controlar maquinaria. Evaluación y la estación de gases 3 permanecen en el sistema existente.

## Decisions

### Responsabilidades y contrato

Caja registra la atención y llama POST /api/v1/asignaciones con idAtencion (entero, correspondiente a ID_ATENCION). dist consulta el origen mediante un adaptador de solo lectura y devuelve asignacionId, estado, lineaNumero y alerta. Referencia nueva: 201; reintento de la misma atención: 200 con asignación persistida, sin ejecutar nuevamente el reparto. Datos fuente desconocidos o ambiguos: 422 sin asumir que es no 4x4; inexistente: 404. Sin línea habilitada, se asigna a la línea compatible de menor carga aunque esté deshabilitada y se devuelve alerta de contingencia. No hay endpoint de generación de ticket.

GET /api/v1/asignaciones/{id} permite recuperar el destino para reimpresión. GET /api/v1/lineas devuelve habilitación y carga. PATCH /api/v1/lineas/{numero} permite habilitar/deshabilitar con cuerpo {activa, motivo}. GET /api/v1/lineas/{numero}/cola devuelve asignaciones activas ordenadas por al_asignada_en y al_id, con asignacionId, idAtencion, es4x4 y fechaAsignacion. GET /api/v1/lineas incluye numero, activa y cargaAsignada (cantidad total de asignaciones en estado asignada, aunque la línea esté deshabilitada). Las liberadas y canceladas no integran cola ni carga. La cola se pagina, manteniendo cargaAsignada como total independiente de la página. Deshabilitar bloquea nuevas asignaciones, conserva la cola y permite liberar salidas existentes; no mueve vehículos ni cambia tickets. Repetir el mismo estado es idempotente. Leer requiere permiso de consulta; cambiar estado requiere permiso administrativo. Línea inexistente: 404; datos inválidos: 422. Credenciales de servicio y roles externos, sin tabla de operadores local.

### Datos y nomenclatura

Ruta de tracción indicada por el usuario: ID_VEHICULO referencia prt_Vehiculo y su ID_TIPO_TRACCION se resuelve en prt_tipo_traccion. Solo si ID_VEHICULO es NULL se consulta la entidad referenciada por ID_VEHICULO_CIV y su tracción. Verificado: tabla prt_vehiculo_civ; tracción 1 = 4X2, 2 = 4X4. Tipo instrumental 1 = NO APLICA, 2 = SOLO VISUAL, 3 = 1 O 2 INSTRUMENTALES, 4 = +3 INSTRUMENTALES; tipos 3 y 4 requieren instrumental. No usar CIV como sustitución de un ID_VEHICULO informado pero inconsistente. El tipo instrumental procede de prt_atencion_detalle.ID_ATENCION_TIPO_INSTRUMENTAL y prt_atencion_tipo_instrumental. Véase database/PNL_MAPPING.md y la consulta de solo lectura database/004_inspect_pnl.sql.

El script database/003_control_schema.sql contiene ds_lineas_atencion (la_), ds_asignaciones_linea (al_), ds_eventos_salida (es_) y ds_eventos_control (ec_). No hay otras entidades de negocio en dist. al_atencion_id es INT único, referencia lógica a ID_ATENCION del origen; no se altera PNL ni se añade una clave foránea entre esquemas. El vínculo confirmado es prt_atencion.ID_ATENCION = prt_atencion_detalle.ID_ATENCION; cada detalle se identifica por ID_ATENCION_DETALLE. Puede haber varios detalles por atención: la asignación se deduplica por ID_ATENCION, nunca por cada fila del JOIN. Las claves y catálogos fueron verificados en Workbench; no seleccionar arbitrariamente el primer detalle ante datos contradictorios. al_es_4x4 conserva el dato utilizado al asignar, no constituye otro registro de vehículo.

### Distribución y consistencia

Para instrumental: candidatos {4} si es 4x4; para otras tracciones, {1,2,3,4}. Filtrar habilitadas; seleccionar carga mínima, última asignación más antigua, número menor. Carga = asignaciones en estado asignada, aún no liberadas ni canceladas. Una línea disponible significa habilitada para recibir cola, no necesariamente vacía. Así, la línea 4 es obligatoria para 4x4, pero también puede recibir 4x2 u otras tracciones.

MySQL InnoDB: bloquear las cuatro filas de líneas en orden de ID en cada transacción de reparto o liberación; consultar de nuevo referencia única y cargas bajo bloqueo; guardar asignación y auditoría atómicamente. No confiar solo en contadores del cliente. La misma atención no genera nueva asignación al reimprimir. Una línea cerrada conserva asignaciones anteriores. Una asignación de contingencia queda auditada con alerta; no se generan pendientes por deshabilitación.

### SW-MAQUINARIA

POST /api/v1/integraciones/sw-maquinaria/salidas recibe idAtencion, lineaEfectiva y fechaSalida, con eventoId opcional. La API resuelve al_id mediante al_atencion_id; Evaluador no necesita conocer la clave interna de distribución. Deduplicar por origen autenticado y eventoId (o referencia determinista generada). Se permiten varios eventos por atención porque el vehículo puede pasar por otras líneas. Un evento coincidente con la asignación instrumental puede liberar esa carga una sola vez; otros eventos se conservan sin liberar ocupaciones ajenas. Una discrepancia exige conciliación operativa antes de liberar la asignación. No cerrar una revisión desde esta API.

GET /api/v1/asignaciones/{id}/salidas devuelve eventos y estado de liberación, no un supuesto estado de revisión completa. Reintento idéntico 200, nuevo evento 201, contenido contradictorio para un mismo evento 409. Confirmar con el proveedor el identificador que vincula salida instrumental con atención y cómo distinguir repeticiones; no inferirlo solo por patente o número de línea.

### Simulador

Módulo web con cuatro líneas, vehículos diferenciados 4x4, colas y métricas de reparto; generación manual o automática, semilla, pausa, velocidad y reinicio. Usa el mismo algoritmo con estado en memoria, sin escribir tablas reales ni crear otra aplicación de revisión. Muestra asignaciones liberadas, no revisiones completadas. La tecnología propuesta sigue siendo TypeScript, API Node.js y React para la vista; confirmar versiones al implementar.

## Risks / Trade-offs

- Detalles contradictorios → rechazar datos ambiguos antes de consolidar por atención.
- Eventos de múltiples líneas → exigir correlación de la asignación instrumental para liberar carga.
- Cuenta con permisos solo de consulta → verificar permisos efectivos y usar credencial de escritura autorizada para dist.
- SQL anterior demasiado amplio → sustituido antes de ejecución; no ejecutar versiones previas de 13 tablas.

## Migration Plan

Confirmar mapeo PNL y acceso; inspeccionar tablas existentes; ejecutar las cuatro tablas sin borrar objetos; probar concurrencia y reintentos; adaptar caja para incorporar lineaNumero a su ticket. Ningún cambio de esquema en PNL está autorizado por este plan. Desactivar integración conservando asignaciones si se requiere reversión operativa.

### Estado de aprovisionamiento

Workbench ejecutó `database/006_resume_control_schema.sql` con MySQL 8.0.46 después de conceder REFERENCES. Se verificaron las cuatro tablas `ds_` y las líneas 1 a 4 activas. El script no modifica PNL; las referencias a `ID_ATENCION` son lógicas y se resuelven por el adaptador de lectura.
