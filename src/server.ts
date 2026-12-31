import Fastify from 'fastify';
import sensible from '@fastify/sensible';
import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { chooseLine } from './domain/assignment.js';
import { classifyAttention } from './pnl.js';

const app = Fastify({ logger: true });
await app.register(sensible);
const pool = mysql.createPool({
  host: process.env.MYSQL_HOST ?? '127.0.0.1',
  port: Number(process.env.MYSQL_PORT ?? 3306),
  user: process.env.MYSQL_USER ?? 'midatech_dist_cons',
  password: process.env.MYSQL_PASSWORD,
  database: 'midatech_chrt_dist',
  connectionLimit: 5,
  namedPlaceholders: true
});

function headerValue(value: string | string[] | undefined): string | undefined { return Array.isArray(value) ? value[0] : value; }
function authenticated(request: any, admin = false): boolean {
  const expected = admin ? process.env.DIST_ADMIN_API_KEY : process.env.DIST_API_KEY;
  return !expected ? process.env.NODE_ENV !== 'production' : headerValue(request.headers['x-api-key']) === expected;
}
function requireAuth(request: any, reply: any, admin = false): boolean {
  if (authenticated(request, admin)) return true;
  reply.code(403).send({ code: 'FORBIDDEN', message: admin ? 'Permiso administrativo requerido' : 'Credencial requerida' });
  return false;
}
type LineRow = { id: number; number: number; active: boolean; load: number; lastAssigned: number };

async function lockLines(connection: mysql.PoolConnection): Promise<LineRow[]> {
  const [lines] = await connection.query<any[]>('SELECT la_id id, la_numero number, la_activa active, la_ultima_asignacion lastAssigned FROM ds_lineas_atencion ORDER BY la_id FOR UPDATE');
  const [loads] = await connection.query<any[]>("SELECT al_linea_atencion_id id, COUNT(*) load FROM ds_asignaciones_linea WHERE al_estado='asignada' GROUP BY al_linea_atencion_id");
  const byId = new Map(loads.map((row) => [Number(row.id), Number(row.load)]));
  return lines.map((line) => ({ ...line, id: Number(line.id), number: Number(line.number), active: Boolean(line.active), load: byId.get(Number(line.id)) ?? 0, lastAssigned: Number(line.lastAssigned) }));
}

async function assignPending(connection: mysql.PoolConnection, actor: string): Promise<number> {
  const lines = await lockLines(connection);
  const [pending] = await connection.query<any[]>("SELECT al_id, al_es_4x4 FROM ds_asignaciones_linea WHERE al_estado='pendiente' ORDER BY al_creada_en, al_id FOR UPDATE");
  let assigned = 0;
  for (const item of pending) {
    const line = chooseLine(lines, Boolean(item.al_es_4x4));
    if (!line) continue;
    await connection.query("UPDATE ds_asignaciones_linea SET al_linea_atencion_id=?, al_estado='asignada', al_asignada_en=CURRENT_TIMESTAMP(6) WHERE al_id=?", [line.id, item.al_id]);
    await connection.query('UPDATE ds_lineas_atencion SET la_ultima_asignacion=? WHERE la_id=?', [item.al_id, line.id]);
    await connection.query('INSERT INTO ds_eventos_control (ec_asignacion_linea_id, ec_linea_atencion_id, ec_actor, ec_tipo, ec_datos) VALUES (?,?,?,?,?)', [item.al_id, line.id, actor, 'asignacion_pendiente_reanudada', JSON.stringify({ lineaNumero: line.number })]);
    line.load += 1; line.lastAssigned = Number(item.al_id); assigned += 1;
  }
  return assigned;
}

app.get('/health', async () => ({ status: 'ok' }));
app.get('/simulador', async (_request, reply) => reply.type('text/html; charset=utf-8').send(await readFile(new URL('../simulator/index.html', import.meta.url), 'utf8')));
app.get('/monitor', async (_request, reply) => reply.type('text/html; charset=utf-8').send(await readFile(new URL('../monitor/index.html', import.meta.url), 'utf8')));

app.post<{ Body: { idAtencion: number } }>('/api/v1/asignaciones', async (request, reply) => {
  if (!requireAuth(request, reply)) return;
  const { idAtencion } = request.body ?? {};
  if (!Number.isInteger(idAtencion) || idAtencion <= 0) return reply.code(422).send({ code: 'VALIDATION_ERROR' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.query<any[]>('SELECT al_id, al_estado, al_linea_atencion_id FROM ds_asignaciones_linea WHERE al_atencion_id=? FOR UPDATE', [idAtencion]);
    if (existing.length) { await connection.commit(); return reply.code(200).send({ asignacionId: existing[0].al_id, estado: existing[0].al_estado, lineaNumero: existing[0].al_linea_atencion_id }); }
    const classification = await classifyAttention(connection, idAtencion);
    if (!classification.requiresInstrumental) {
      const [result] = await connection.query<any>("INSERT INTO ds_asignaciones_linea (al_atencion_id, al_es_4x4, al_estado) VALUES (?,?, 'cancelada')", [idAtencion, classification.is4x4]);
      await connection.commit();
      return reply.code(201).send({ asignacionId: result.insertId, estado: 'cancelada', lineaNumero: null, requiereInstrumental: false });
    }
    const lines = await lockLines(connection);
    const line = chooseLine(lines, classification.is4x4);
    const alertRequired = Boolean(line && !line.active);
    const [result] = await connection.query<any>("INSERT INTO ds_asignaciones_linea (al_atencion_id, al_es_4x4, al_linea_atencion_id, al_estado, al_asignada_en) VALUES (?,?,?,?,CASE WHEN ? IS NULL THEN NULL ELSE CURRENT_TIMESTAMP(6) END)", [idAtencion, classification.is4x4, line?.id ?? null, line ? 'asignada' : 'pendiente', line?.id ?? null]);
    if (line) {
      await connection.query('UPDATE ds_lineas_atencion SET la_ultima_asignacion=? WHERE la_id=?', [result.insertId, line.id]);
      await connection.query('INSERT INTO ds_eventos_control (ec_asignacion_linea_id, ec_linea_atencion_id, ec_actor, ec_tipo, ec_datos) VALUES (?,?,?,?,?)', [result.insertId, line.id, headerValue(request.headers['x-actor']) ?? 'caja', alertRequired ? 'asignacion_contingencia' : 'asignacion_creada', JSON.stringify({ idAtencion, lineaNumero: line.number, alerta: alertRequired, motivo: alertRequired ? 'No había líneas habilitadas' : null })]);
    }
    await connection.commit();
    return reply.code(201).send({ asignacionId: result.insertId, estado: line ? 'asignada' : 'pendiente', lineaNumero: line?.number ?? null, es4x4: classification.is4x4, requiereInstrumental: true, alerta: alertRequired, mensajeAlerta: alertRequired ? 'Asignada en contingencia: no había líneas habilitadas' : null });
  } catch (error: any) {
    await connection.rollback();
    return reply.code(error.statusCode ?? 500).send({ code: error.statusCode === 422 ? 'SOURCE_DATA_ERROR' : 'ASSIGNMENT_ERROR', message: error.message });
  } finally { connection.release(); }
});

app.get<{ Params: { id: string } }>('/api/v1/asignaciones/:id', async (request, reply) => {
  if (!requireAuth(request, reply)) return;
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id <= 0) return reply.code(422).send({ code: 'VALIDATION_ERROR' });
  const [rows] = await pool.query<any[]>('SELECT a.al_id asignacionId, a.al_atencion_id idAtencion, a.al_es_4x4 es4x4, a.al_estado estado, l.la_numero lineaNumero, a.al_creada_en creadaEn, a.al_asignada_en asignadaEn, a.al_liberada_en liberadaEn FROM ds_asignaciones_linea a LEFT JOIN ds_lineas_atencion l ON l.la_id=a.al_linea_atencion_id WHERE a.al_id=?', [id]);
  if (!rows.length) return reply.code(404).send({ code: 'NOT_FOUND' });
  return rows[0];
});

app.get('/api/v1/lineas', async (request, reply) => {
  if (!requireAuth(request, reply)) return;
  const [rows] = await pool.query("SELECT l.la_numero numero, l.la_activa activa, COALESCE(SUM(a.al_estado='asignada'),0) cargaAsignada FROM ds_lineas_atencion l LEFT JOIN ds_asignaciones_linea a ON a.al_linea_atencion_id=l.la_id GROUP BY l.la_id ORDER BY l.la_numero");
  return rows;
});

app.get<{ Params: { numero: string }; Querystring: { page?: string; pageSize?: string } }>('/api/v1/lineas/:numero/cola', async (request, reply) => {
  if (!requireAuth(request, reply)) return;
  const numero = Number(request.params.numero), page = Number(request.query.page ?? 1), pageSize = Number(request.query.pageSize ?? 10);
  if (!Number.isInteger(numero) || numero < 1 || numero > 4 || !Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) return reply.code(422).send({ code: 'VALIDATION_ERROR' });
  const [lineRows] = await pool.query<any[]>('SELECT la_id id, la_numero numero, la_activa activa FROM ds_lineas_atencion WHERE la_numero=?', [numero]);
  if (!lineRows.length) return reply.code(404).send({ code: 'NOT_FOUND' });
  const [countRows] = await pool.query<any[]>("SELECT COUNT(*) total FROM ds_asignaciones_linea WHERE al_linea_atencion_id=? AND al_estado='asignada'", [lineRows[0].id]);
  const [items] = await pool.query<any[]>('SELECT al_id asignacionId, al_atencion_id idAtencion, al_es_4x4 es4x4, al_asignada_en fechaAsignacion FROM ds_asignaciones_linea WHERE al_linea_atencion_id=? AND al_estado=\'asignada\' ORDER BY al_asignada_en, al_id LIMIT ? OFFSET ?', [lineRows[0].id, pageSize, (page - 1) * pageSize]);
  return { numero, activa: Boolean(lineRows[0].activa), pagina: page, tamanoPagina: pageSize, total: Number(countRows[0].total), cargaAsignada: Number(countRows[0].total), items };
});

app.patch<{ Params: { numero: string }; Body: { activa: boolean; motivo: string } }>('/api/v1/lineas/:numero', async (request, reply) => {
  if (!requireAuth(request, reply, true)) return;
  const numero = Number(request.params.numero), { activa, motivo } = request.body ?? {};
  if (!Number.isInteger(numero) || numero < 1 || numero > 4 || typeof activa !== 'boolean' || typeof motivo !== 'string' || !motivo.trim()) return reply.code(422).send({ code: 'VALIDATION_ERROR' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query<any[]>('SELECT la_id id, la_activa activa FROM ds_lineas_atencion WHERE la_numero=? FOR UPDATE', [numero]);
    if (!rows.length) { await connection.rollback(); return reply.code(404).send({ code: 'NOT_FOUND' }); }
    await connection.query('UPDATE ds_lineas_atencion SET la_activa=? WHERE la_id=?', [activa ? 1 : 0, rows[0].id]);
    const actor = headerValue(request.headers['x-actor']) ?? 'admin-api';
    await connection.query('INSERT INTO ds_eventos_control (ec_linea_atencion_id, ec_actor, ec_tipo, ec_motivo, ec_datos) VALUES (?,?,?,?,?)', [rows[0].id, actor, activa ? 'linea_habilitada' : 'linea_deshabilitada', motivo.trim(), JSON.stringify({ anterior: Boolean(rows[0].activa), actual: activa })]);
    const reanudadas = activa ? await assignPending(connection, actor) : 0;
    await connection.commit();
    return { numero, activa, reanudadas };
  } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); }
});

app.post<{ Body: { eventoId?: string; idAtencion: number; lineaEfectiva: number; fechaSalida: string; datos?: unknown } }>('/api/v1/integraciones/sw-maquinaria/salidas', async (request, reply) => {
  if (!requireAuth(request, reply)) return;
  const body = request.body ?? {};
  if (!Number.isInteger(body.idAtencion) || body.idAtencion <= 0 || !Number.isInteger(body.lineaEfectiva) || !body.fechaSalida || Number.isNaN(new Date(body.fechaSalida).getTime())) return reply.code(422).send({ code: 'VALIDATION_ERROR' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [assignmentRows] = await connection.query<any[]>('SELECT al_id, al_linea_atencion_id, al_estado FROM ds_asignaciones_linea WHERE al_atencion_id=? FOR UPDATE', [body.idAtencion]);
    if (!assignmentRows.length) { await connection.rollback(); return reply.code(404).send({ code: 'ASSIGNMENT_NOT_FOUND' }); }
    const asignacionId = Number(assignmentRows[0].al_id);
    const fechaSalida = new Date(body.fechaSalida);
    const eventoId = body.eventoId || `atencion:${body.idAtencion}:linea:${body.lineaEfectiva}:fecha:${fechaSalida.toISOString()}`;
    const [existing] = await connection.query<any[]>('SELECT es_id id, es_asignacion_linea_id asignacionId, es_linea_efectiva_id lineaEfectiva, es_salida_en fechaSalida FROM ds_eventos_salida WHERE es_origen=? AND es_evento_referencia=? FOR UPDATE', ['SW-MAQUINARIA', eventoId]);
    if (existing.length) {
      const same = Number(existing[0].asignacionId) === asignacionId && Number(existing[0].lineaEfectiva) === body.lineaEfectiva && new Date(existing[0].fechaSalida).getTime() === fechaSalida.getTime();
      await connection.rollback();
      if (!same) return reply.code(409).send({ code: 'CONTRADICTORY_EVENT' });
      return reply.code(200).send({ eventoId, idAtencion: body.idAtencion, asignacionId, id: existing[0].id, repetido: true });
    }
    const [lineRows] = await connection.query<any[]>('SELECT la_id FROM ds_lineas_atencion WHERE la_numero=?', [body.lineaEfectiva]);
    if (!lineRows.length) { await connection.rollback(); return reply.code(422).send({ code: 'LINE_NOT_FOUND' }); }
    // La salida confirmada por Evaluador libera la asignación aunque el vehículo
    // haya salido por una línea distinta a la inicialmente asignada.
    const release = assignmentRows[0].al_estado === 'asignada';
    const [result] = await connection.query<any>('INSERT INTO ds_eventos_salida (es_asignacion_linea_id, es_origen, es_evento_referencia, es_linea_efectiva_id, es_salida_en, es_libera_asignacion, es_datos) VALUES (?,?,?,?,?,?,?)', [asignacionId, 'SW-MAQUINARIA', eventoId, lineRows[0].la_id, fechaSalida, release ? 1 : 0, body.datos ? JSON.stringify(body.datos) : null]);
    if (release) await connection.query("UPDATE ds_asignaciones_linea SET al_estado='liberada', al_liberada_en=CURRENT_TIMESTAMP(6) WHERE al_id=? AND al_estado='asignada'", [asignacionId]);
    await connection.commit();
    return reply.code(201).send({ eventoId, idAtencion: body.idAtencion, asignacionId, id: result.insertId, asignacionLiberada: release });
  } catch (error: any) { await connection.rollback(); if (error.code === 'ER_DUP_ENTRY') return reply.code(409).send({ code: 'CONTRADICTORY_EVENT' }); throw error; } finally { connection.release(); }
});

app.get<{ Params: { id: string } }>('/api/v1/asignaciones/:id/salidas', async (request, reply) => {
  if (!requireAuth(request, reply)) return;
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id <= 0) return reply.code(422).send({ code: 'VALIDATION_ERROR' });
  const [rows] = await pool.query<any[]>('SELECT es_id id, es_evento_referencia eventoId, es_linea_efectiva_id lineaEfectiva, es_salida_en fechaSalida, es_libera_asignacion asignacionLiberada, es_recibido_en recibidoEn FROM ds_eventos_salida WHERE es_asignacion_linea_id=? ORDER BY es_salida_en, es_id', [id]);
  return { asignacionId: id, eventos: rows };
});

const port = Number(process.env.PORT ?? 3000);
if (process.env.NODE_ENV !== 'test') await app.listen({ port, host: process.env.HOST ?? '0.0.0.0' });
export { app, pool };
