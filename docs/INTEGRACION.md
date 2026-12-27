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

## Flujo operativo de salida

El operador de Evaluación cierra la etapa de revisión llamando al endpoint de salida. Debe enviar el `ID_ATENCION` de PNL, la línea por la que efectivamente salió el vehículo y la fecha/hora:

```http
POST /api/v1/integraciones/sw-maquinaria/salidas
Content-Type: application/json
x-api-key: <DIST_API_KEY>

{
  "idAtencion": 12501,
  "lineaEfectiva": 4,
  "fechaSalida": "2026-12-23T15:30:00-03:00",
  "eventoId": "eval-12501-202612231530"
}
```

`eventoId` es opcional. Si se omite, la API genera una referencia determinista. Una repetición idéntica devuelve `200`; el mismo evento con datos diferentes devuelve `409`. La salida libera la asignación aunque `lineaEfectiva` sea distinta de la línea asignada inicialmente, porque el vehículo puede entrar por una línea y salir por otra. La API no cierra la revisión completa ni sustituye la decisión del operador de Evaluación.

## Desactivación segura

Detener las llamadas nuevas de Caja, conservar las filas de asignación y permitir que SW-MAQUINARIA publique las salidas pendientes. No borrar las tablas. Para volver a activar, restablecer las credenciales y llamar `PATCH /api/v1/lineas/{numero}` con motivo; los pendientes compatibles se reanudan por antigüedad.

## SW-MAQUINARIA: contrato pendiente de confirmación

El módulo Evaluador llama `POST /api/v1/integraciones/sw-maquinaria/salidas` con `{idAtencion, lineaEfectiva, fechaSalida, eventoId?, datos?}`. La API busca la asignación por `ID_ATENCION`; Evaluador no necesita conocer `asignacionId`. `eventoId` es opcional y, si se omite, se genera de forma determinista. Un evento repetido idéntico devuelve 200; el mismo identificador con contenido distinto devuelve 409. La primera salida correlacionada libera la asignación aunque la línea efectiva sea distinta; las demás salidas se conservan como historial.
