-- Modelo limitado a distribución. Origen confirmado: midatech_chrt_v2_pnl.
-- No modifica midatech_chrt_v2_pnl ni crea base o usuario.
USE midatech_chrt_dist;
SET NAMES utf8mb4;
CREATE TABLE ds_lineas_atencion (
 la_id SMALLINT UNSIGNED PRIMARY KEY,
 la_numero SMALLINT UNSIGNED NOT NULL UNIQUE,
 la_activa BOOLEAN NOT NULL DEFAULT TRUE,
 la_ultima_asignacion BIGINT UNSIGNED NOT NULL DEFAULT 0,
 CHECK (la_numero BETWEEN 1 AND 4),
 CHECK (la_id = la_numero),
 CHECK (la_activa IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE ds_asignaciones_linea (
 al_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 -- Referencia lógica a prt_atencion.ID_ATENCION (INT verificado).
 -- prt_atencion_detalle se relaciona por ID_ATENCION y tiene ID_ATENCION_DETALLE.
 -- Una asignación por atención, aunque existan varios detalles.
 al_atencion_id INT NOT NULL UNIQUE,
 al_es_4x4 BOOLEAN NOT NULL,
 al_linea_atencion_id SMALLINT UNSIGNED NULL,
 al_estado ENUM('pendiente','asignada','liberada','cancelada') NOT NULL DEFAULT 'pendiente',
 al_creada_en DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 al_asignada_en DATETIME(6) NULL,
 al_liberada_en DATETIME(6) NULL,
 FOREIGN KEY (al_linea_atencion_id) REFERENCES ds_lineas_atencion(la_id),
 CHECK (al_es_4x4 IN (0,1)),
 CHECK (al_estado NOT IN ('asignada','liberada') OR al_linea_atencion_id IS NOT NULL),
 CHECK (al_linea_atencion_id IS NULL OR
   (al_es_4x4 = 1 AND al_linea_atencion_id = 4) OR
   (al_es_4x4 = 0 AND al_linea_atencion_id IN (1,2,3,4))),
 INDEX ix_al_carga (al_linea_atencion_id, al_estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Múltiples eventos por asignación; salir de otra línea no cierra una revisión.
CREATE TABLE ds_eventos_salida (
 es_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 es_asignacion_linea_id BIGINT UNSIGNED NOT NULL,
 es_origen VARCHAR(40) COLLATE utf8mb4_bin NOT NULL,
 es_evento_referencia VARCHAR(190) COLLATE utf8mb4_bin NOT NULL,
 es_linea_efectiva_id SMALLINT UNSIGNED NOT NULL,
 es_salida_en DATETIME(6) NOT NULL,
 es_recibido_en DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 es_libera_asignacion BOOLEAN NOT NULL DEFAULT FALSE,
 es_asignacion_liberada_id BIGINT UNSIGNED GENERATED ALWAYS AS
   (CASE WHEN es_libera_asignacion = 1 THEN es_asignacion_linea_id ELSE NULL END) STORED,
 es_datos JSON NULL,
 UNIQUE (es_origen, es_evento_referencia),
 UNIQUE (es_asignacion_liberada_id),
 FOREIGN KEY (es_asignacion_linea_id) REFERENCES ds_asignaciones_linea(al_id),
 FOREIGN KEY (es_linea_efectiva_id) REFERENCES ds_lineas_atencion(la_id),
 CHECK (es_libera_asignacion IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE ds_eventos_control (
 ec_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 ec_asignacion_linea_id BIGINT UNSIGNED NULL,
 ec_linea_atencion_id SMALLINT UNSIGNED NULL,
 ec_actor VARCHAR(190) NOT NULL,
 ec_tipo VARCHAR(60) NOT NULL,
 ec_motivo VARCHAR(500) NULL,
 ec_datos JSON NULL,
 ec_creado_en DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY (ec_asignacion_linea_id) REFERENCES ds_asignaciones_linea(al_id),
 FOREIGN KEY (ec_linea_atencion_id) REFERENCES ds_lineas_atencion(la_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO ds_lineas_atencion (la_id,la_numero) VALUES (1,1),(2,2),(3,3),(4,4);
-- La API determina 4x4 desde PNL, serializa reparto e idempotencia y libera carga.
-- Referencia lógica al origen; no se modifica PNL ni se acopla su ciclo de borrado.
