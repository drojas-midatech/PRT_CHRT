-- Migración para instalaciones que ya ejecutaron 003_control_schema.sql.
-- MySQL asigna este nombre al tercer CHECK de ds_asignaciones_linea.
USE midatech_chrt_dist;
ALTER TABLE ds_asignaciones_linea
  DROP CHECK ds_asignaciones_linea_chk_3,
  ADD CONSTRAINT ds_asignaciones_linea_chk_3 CHECK (
    al_linea_atencion_id IS NULL OR
    (al_es_4x4 = 1 AND al_linea_atencion_id = 4) OR
    (al_es_4x4 = 0 AND al_linea_atencion_id IN (1,2,3,4))
  );
