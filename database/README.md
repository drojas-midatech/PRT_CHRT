# Distribución de líneas

Origen confirmado: `midatech_chrt_v2_pnl`. Destino: `midatech_chrt_dist`. Cuenta: `midatech_dist_cons`.

## Estado de ejecución en Workbench

Se ejecutó `006_resume_control_schema.sql` con MySQL 8.0.46 después de conceder REFERENCES. El esquema contiene `ds_lineas_atencion`, `ds_asignaciones_linea`, `ds_eventos_salida` y `ds_eventos_control`. La consulta de verificación devolvió las cuatro líneas inicializadas: `1:1,2:1,3:1,4:1` (número:activa). No se eliminaron ni modificaron tablas de PNL.

## Modelo

Cuatro tablas: líneas, asignaciones, eventos de salida y auditoría de control. `al_atencion_id INT UNIQUE` referencia lógicamente `prt_atencion.ID_ATENCION`, sin clave foránea entre esquemas. Todos los campos respetan las iniciales de la tabla.

Caja conserva atenciones y tickets. 4x4 corresponde a tracción 2; 4x2 a 1. Tipos instrumentales 3 y 4 requieren asignación; 1 y 2 no. Ver `PNL_MAPPING.md` y `005_classify_attention.sql`. Los datos desconocidos o contradictorios requieren validación, no se asignan por defecto.

Los eventos SW-MAQUINARIA permiten liberar carga una sola vez y consultar líneas efectivas sin cerrar la revisión. El simulador utiliza datos aislados en memoria.

## Pasos del proyecto

1. PNL: leer `ID_ATENCION`, sus detalles y resolver tracción desde `prt_vehiculo` o `prt_vehiculo_civ`.
2. Distribución: asignar 4x4 exclusivamente a línea 4 y vehículos 4x2/otros a la menor carga entre las líneas 1, 2, 3 y 4.
3. Persistencia: guardar asignación, estado, habilitación, carga y auditoría en las cuatro tablas `ds_`.
4. Caja: devolver `lineaNumero` para que el sistema existente lo imprima en el ticket.
5. SW-MAQUINARIA: recibir salidas, liberar carga una vez y conservar la línea efectiva.
6. Administración: habilitar/deshabilitar líneas, consultar cola paginada y carga total.
7. Simulador: reproducir el reparto en una sesión aislada con representación gráfica.

## Permisos y límites de escritura

El adaptador necesita `SELECT` sobre `midatech_chrt_v2_pnl.prt_atencion`, `prt_atencion_detalle`, `prt_vehiculo`, `prt_vehiculo_civ`, `prt_tipo_traccion` y `prt_atencion_tipo_instrumental`. La API necesita `SELECT, INSERT, UPDATE` sobre las cuatro tablas `ds_` de `midatech_chrt_dist` y no requiere `INSERT`, `UPDATE` ni `DELETE` sobre PNL. La cuenta de producción debe separar la clave de lectura de la clave administrativa mediante `DIST_API_KEY` y `DIST_ADMIN_API_KEY`.

La función `classifyAttention` solo ejecuta consultas `SELECT` al origen. El endpoint de asignación escribe únicamente en `midatech_chrt_dist`; no modifica `prt_atencion`, `prt_atencion_detalle` ni imprime tickets. Las salidas SW-MAQUINARIA se guardan como eventos y solo cambian el estado de la asignación propia.

El procedimiento operativo y los `GRANT` de referencia están en [`docs/INTEGRACION.md`](../docs/INTEGRACION.md). El contrato HTTP está en [`openapi.yaml`](../openapi.yaml).

Estado actual: 11/15 tareas OpenSpec completadas. Base de datos, API de asignación/administración, eventos SW-MAQUINARIA provisionales y simulador están implementados; quedan las pruebas de concurrencia/extremo a extremo y la confirmación del contrato oficial SW-MAQUINARIA.
