-- Consulta parametrizada de referencia para el adaptador (bind de ?).
-- Esquema observado en Workbench; confirmar destino antes de desplegar.
-- Devuelve detalles para validar coherencia antes de consolidar por atención.
SELECT a.ID_ATENCION, d.ID_ATENCION_DETALLE,
       d.ID_VEHICULO, d.ID_VEHICULO_CIV,
       t.ID_TIPO_TRACCION, t.ptt_DESCRIPCION,
       CASE t.ID_TIPO_TRACCION WHEN 2 THEN 1 WHEN 1 THEN 0 ELSE NULL END AS es_4x4,
       i.ID_ATENCION_TIPO_INSTRUMENTAL, i.pati_DESCRIPCION,
       CASE WHEN i.ID_ATENCION_TIPO_INSTRUMENTAL IN (3,4) THEN 1
            WHEN i.ID_ATENCION_TIPO_INSTRUMENTAL IN (1,2) THEN 0
            ELSE NULL END AS requiere_instrumental
FROM midatech_chrt_v2_pnl.prt_atencion a
LEFT JOIN midatech_chrt_v2_pnl.prt_atencion_detalle d
       ON d.ID_ATENCION = a.ID_ATENCION
LEFT JOIN midatech_chrt_v2_pnl.prt_vehiculo v
       ON d.ID_VEHICULO IS NOT NULL AND v.ID_VEHICULO = d.ID_VEHICULO
LEFT JOIN midatech_chrt_v2_pnl.prt_vehiculo_civ c
       ON d.ID_VEHICULO IS NULL AND c.ID_VEHICULO_CIV = d.ID_VEHICULO_CIV
LEFT JOIN midatech_chrt_v2_pnl.prt_tipo_traccion t
       ON t.ID_TIPO_TRACCION = CASE WHEN d.ID_VEHICULO IS NOT NULL
                                  THEN v.ID_TIPO_TRACCION ELSE c.ID_TIPO_TRACCION END
LEFT JOIN midatech_chrt_v2_pnl.prt_atencion_tipo_instrumental i
       ON i.ID_ATENCION_TIPO_INSTRUMENTAL = d.ID_ATENCION_TIPO_INSTRUMENTAL
WHERE a.ID_ATENCION = ?
ORDER BY d.ID_ATENCION_DETALLE;
