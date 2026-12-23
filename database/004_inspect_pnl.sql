-- Solo lectura. Ejecutar con cuenta autorizada para consultar midatech_chrt_v2_pnl.
-- No consulta registros de vehículos, patentes ni atenciones particulares.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'midatech_chrt_v2_pnl'
  AND (LOWER(TABLE_NAME) IN
       ('prt_atencion','prt_atencion_detalle','prt_vehiculo','prt_tipo_traccion')
       OR TABLE_NAME IN (
         SELECT TABLE_NAME FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = 'midatech_chrt_v2_pnl'
           AND UPPER(COLUMN_NAME) = 'ID_VEHICULO_CIV'))
ORDER BY TABLE_NAME, ORDINAL_POSITION;

-- Relaciones declaradas, incluyendo posibles catálogos de servicios/inspección.
SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME,
       REFERENCED_TABLE_SCHEMA, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'midatech_chrt_v2_pnl'
  AND REFERENCED_TABLE_NAME IS NOT NULL
  AND (LOWER(TABLE_NAME) IN
       ('prt_atencion','prt_atencion_detalle','prt_vehiculo','prt_tipo_traccion')
       OR UPPER(COLUMN_NAME) IN ('ID_VEHICULO_CIV','ID_TIPO_TRACCION'))
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;

-- Identificar nombres candidatos; una coincidencia no demuestra su significado.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'midatech_chrt_v2_pnl'
  AND (UPPER(COLUMN_NAME) REGEXP 'INSTRUMENT|INSPECCION|SERVICIO|PRESTACION|TRACCION|4X4'
       OR LOWER(TABLE_NAME) REGEXP 'inspeccion|servicio|prestacion|traccion')
ORDER BY TABLE_NAME, ORDINAL_POSITION;

-- Catálogo de tracción: comprobar códigos reales antes de clasificarlos como 4x4.
SELECT * FROM midatech_chrt_v2_pnl.prt_tipo_traccion LIMIT 100;
