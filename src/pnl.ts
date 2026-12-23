import type { PoolConnection, RowDataPacket } from 'mysql2/promise';

export type AttentionClassification = { idAtencion: number; is4x4: boolean; requiresInstrumental: boolean };

type Row = RowDataPacket & {
  ID_ATENCION: number;
  ID_ATENCION_DETALLE: number;
  ID_VEHICULO: number | null;
  ID_VEHICULO_CIV: number | null;
  ID_TIPO_TRACCION: number | null;
  ID_ATENCION_TIPO_INSTRUMENTAL: number | null;
};

export async function classifyAttention(connection: PoolConnection, idAtencion: number): Promise<AttentionClassification> {
  const [rows] = await connection.query<Row[]>(`
    SELECT d.ID_ATENCION, d.ID_ATENCION_DETALLE, d.ID_VEHICULO, d.ID_VEHICULO_CIV,
           t.ID_TIPO_TRACCION, d.ID_ATENCION_TIPO_INSTRUMENTAL
    FROM midatech_chrt_v2_pnl.prt_atencion_detalle d
    LEFT JOIN midatech_chrt_v2_pnl.prt_vehiculo v
      ON d.ID_VEHICULO IS NOT NULL AND v.ID_VEHICULO = d.ID_VEHICULO
    LEFT JOIN midatech_chrt_v2_pnl.prt_vehiculo_civ c
      ON d.ID_VEHICULO IS NULL AND c.ID_VEHICULO_CIV = d.ID_VEHICULO_CIV
    LEFT JOIN midatech_chrt_v2_pnl.prt_tipo_traccion t
      ON t.ID_TIPO_TRACCION = CASE WHEN d.ID_VEHICULO IS NOT NULL
        THEN v.ID_TIPO_TRACCION ELSE c.ID_TIPO_TRACCION END
    WHERE d.ID_ATENCION = ?
    ORDER BY d.ID_ATENCION_DETALLE`, [idAtencion]);

  if (!rows.length) throw Object.assign(new Error('Atención no encontrada'), { statusCode: 404 });
  const classified = rows.map((row) => ({
    is4x4: row.ID_TIPO_TRACCION === 2,
    requiresInstrumental: row.ID_ATENCION_TIPO_INSTRUMENTAL === 3 || row.ID_ATENCION_TIPO_INSTRUMENTAL === 4,
    knownTraction: row.ID_TIPO_TRACCION === 1 || row.ID_TIPO_TRACCION === 2,
    knownInstrumental: [1, 2, 3, 4].includes(row.ID_ATENCION_TIPO_INSTRUMENTAL ?? -1)
  }));
  if (classified.some((item) => !item.knownTraction || !item.knownInstrumental)) {
    throw Object.assign(new Error('Datos de tracción o instrumental ambiguos'), { statusCode: 422 });
  }
  const first = classified[0];
  if (classified.some((item) => item.is4x4 !== first.is4x4 || item.requiresInstrumental !== first.requiresInstrumental)) {
    throw Object.assign(new Error('Detalles contradictorios para la atención'), { statusCode: 422 });
  }
  return { idAtencion, is4x4: first.is4x4, requiresInstrumental: first.requiresInstrumental };
}
