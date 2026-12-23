# Mapeo de origen verificado en Workbench

Consultado mediante la sesión MySQL80_midatech_dist_cons usando solo SELECT sobre metadatos y catálogos. No se modificaron tablas ni registros.

## Esquema observado

La consulta de esquemas visibles encontró `midatech_chrt_v2_pnl`. No apareció `midatech_chrt_pnl` con esta cuenta en este servidor. El usuario confirmó midatech_chrt_v2_pnl como origen de integración; no equivale a demostrar que el otro esquema no existe en otro servidor o con otros permisos.

## Claves y rutas

- `prt_atencion.ID_ATENCION`: int.
- `prt_atencion_detalle`: contiene ID_ATENCION, ID_ATENCION_DETALLE, ID_VEHICULO, ID_VEHICULO_CIV e ID_ATENCION_TIPO_INSTRUMENTAL.
- `prt_vehiculo`: ID_VEHICULO e ID_TIPO_TRACCION, ambos int.
- `prt_vehiculo_civ`: ID_VEHICULO_CIV e ID_TIPO_TRACCION, ambos int.
- Catálogo `prt_tipo_traccion`: ID_TIPO_TRACCION (int), ptt_DESCRIPCION (varchar(100)).

Cuando detalle.ID_VEHICULO no es NULL, resolver tracción con prt_vehiculo. Solo cuando es NULL, usar prt_vehiculo_civ mediante ID_VEHICULO_CIV. Una referencia principal inválida no debe provocar un fallback silencioso.

## Catálogo de tracción observado

| ID_TIPO_TRACCION | Descripción |
|---|---|
| 1 | 4X2 |
| 2 | 4X4 |

## Clasificación instrumental observada

`prt_atencion_detalle.ID_ATENCION_TIPO_INSTRUMENTAL` enlaza con `prt_atencion_tipo_instrumental.ID_ATENCION_TIPO_INSTRUMENTAL`.

| ID | pati_CODIGO | pati_DESCRIPCION | pati_ESTADO |
|---|---|---|---|
| 1 | 01 | NO APLICA | 1 |
| 2 | 02 | SOLO VISUAL | 1 |
| 3 | 03 | 1 O 2 INSTRUMENTALES | 1 |
| 4 | 04 | +3 INSTRUMENTALES | 1 |

Según estas descripciones, tipos 3 y 4 requieren instrumental, tipos 1 y 2 no. NULL, referencia ausente o código desconocido requieren revisión, no se clasifican automáticamente como no instrumental o no 4x4.

La consulta parametrizada de referencia está en `005_classify_attention.sql`; devuelve todos los detalles sin escoger arbitrariamente uno. La política para múltiples detalles/vehículos o datos contradictorios debe resolverse antes de consolidar una sola asignación por atención. Esta inspección no consultó datos personales ni confirmó cardinalidades reales por atención.
