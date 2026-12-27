# Integración y despliegue

## Permisos

La cuenta de lectura del origen necesita `SELECT` sobre las tablas PNL usadas por `src/pnl.ts`. La cuenta que ejecuta la API necesita `SELECT, INSERT, UPDATE` sobre `midatech_chrt_dist.ds_lineas_atencion`, `ds_asignaciones_linea`, `ds_eventos_salida` y `ds_eventos_control`. No se requiere permiso de escritura en `midatech_chrt_v2_pnl`.

Ejemplo para el DBA (ajustar host y cuenta, no ejecutar desde la aplicación):

```sql
GRANT SELECT ON midatech_chrt_v2_pnl.prt_atencion TO 'midatech_dist_cons'@'%';
GRANT SELECT ON midatech_chrt_v2_pnl.prt_atencion_detalle TO 'midatech_dist_cons'@'%';
GRANT SELECT ON midatech_chrt_v2_pnl.prt_vehiculo TO 'midatech_dist_cons'@'%';
GRANT SELECT ON midatech_chrt_v2_pnl.prt_vehiculo_civ TO 'midatech_dist_cons'@'%';
GRANT SELECT ON midatech_chrt_v2_pnl.prt_tipo_traccion TO 'midatech_dist_cons'@'%';
GRANT SELECT ON midatech_chrt_v2_pnl.prt_atencion_tipo_instrumental TO 'midatech_dist_cons'@'%';
GRANT SELECT, INSERT, UPDATE ON midatech_chrt_dist.ds_lineas_atencion TO 'midatech_dist_cons'@'%';
GRANT SELECT, INSERT, UPDATE ON midatech_chrt_dist.ds_asignaciones_linea TO 'midatech_dist_cons'@'%';
GRANT SELECT, INSERT, UPDATE ON midatech_chrt_dist.ds_eventos_salida TO 'midatech_dist_cons'@'%';
GRANT SELECT, INSERT, UPDATE ON midatech_chrt_dist.ds_eventos_control TO 'midatech_dist_cons'@'%';
```

## Ejecución

1. Copiar `.env.example` a un entorno protegido y completar `MYSQL_PASSWORD`, `DIST_API_KEY` y `DIST_ADMIN_API_KEY` sin enviarlos por chat.
2. Ejecutar `npm ci` y `npm run build`.
3. Iniciar con `npm start` detrás de HTTPS y restringir las claves por red.
4. Comprobar `GET /health`, `GET /api/v1/lineas` y `GET /simulador`.
5. Configurar Caja para llamar `POST /api/v1/asignaciones` y colocar `lineaNumero` en su ticket existente. Dist nunca imprime el ticket.

## Desactivación segura

Detener las llamadas nuevas de Caja, conservar las filas de asignación y permitir que SW-MAQUINARIA publique las salidas pendientes. No borrar las tablas. Para volver a activar, restablecer las credenciales y llamar `PATCH /api/v1/lineas/{numero}` con motivo; los pendientes compatibles se reanudan por antigüedad.

## SW-MAQUINARIA: contrato pendiente de confirmación

El adaptador implementado acepta provisionalmente `{eventoId, asignacionId, lineaEfectiva, fechaSalida, datos}`. La correlación confiable debe ser el identificador de asignación entregado por Caja, no patente ni solo número de línea. Antes de producción, el proveedor debe confirmar el nombre del campo de evento, zona horaria, formato de fecha y cómo marca la salida de la etapa instrumental. Un evento repetido idéntico devuelve 200; el mismo `eventoId` con contenido distinto devuelve 409. Los eventos de otras líneas se conservan y no liberan la carga asignada a otra línea.
