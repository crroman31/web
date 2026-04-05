import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dataDir = path.join(process.cwd(), '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'controlavance.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS documentos (
    id TEXT PRIMARY KEY,
    tipo_doc TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    h_presupuesto REAL NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS hitos (
    id TEXT PRIMARY KEY,
    doc_id TEXT NOT NULL,
    fecha TEXT NOT NULL,
    revision TEXT NOT NULL,
    estado TEXT DEFAULT 'activo',
    FOREIGN KEY (doc_id) REFERENCES documentos(id)
  );

  CREATE TABLE IF NOT EXISTS hh_semanales (
    id TEXT PRIMARY KEY,
    doc_id TEXT NOT NULL,
    semana INTEGER NOT NULL,
    anno INTEGER NOT NULL,
    hh REAL NOT NULL DEFAULT 0,
    hito_id TEXT,
    fecha_carga TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (doc_id) REFERENCES documentos(id)
  );

  CREATE TABLE IF NOT EXISTS config_matrix (
    tipo_doc TEXT PRIMARY KEY,
    pre_rev_a REAL NOT NULL DEFAULT 10,
    rev_a REAL NOT NULL DEFAULT 55,
    rev_b REAL NOT NULL DEFAULT 85,
    rev_0 REAL NOT NULL DEFAULT 100
  );

  CREATE TABLE IF NOT EXISTS config_thresholds (
    id TEXT PRIMARY KEY DEFAULT 'default',
    excelente_min REAL NOT NULL DEFAULT 1.05,
    estable_min REAL NOT NULL DEFAULT 0.95,
    alerta_min REAL NOT NULL DEFAULT 0.85
  );

  CREATE TABLE IF NOT EXISTS snapshots (
    id TEXT PRIMARY KEY,
    semana INTEGER NOT NULL,
    anno INTEGER NOT NULL,
    fecha TEXT DEFAULT (datetime('now')),
    pf_global REAL,
    data_json TEXT
  );

  CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY,
    accion TEXT NOT NULL,
    tabla TEXT NOT NULL,
    registro_id TEXT,
    usuario TEXT DEFAULT 'system',
    datos_previos TEXT,
    datos_nuevos TEXT,
    timestamp TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_hh_doc ON hh_semanales(doc_id);
  CREATE INDEX IF NOT EXISTS idx_hh_semana ON hh_semanales(anno, semana);
  CREATE INDEX IF NOT EXISTS idx_hitos_doc ON hitos(doc_id);
`);

const existingMatrix = db.prepare('SELECT COUNT(*) as count FROM config_matrix').get() as { count: number };
if (existingMatrix.count === 0) {
  const insertMatrix = db.prepare(`
    INSERT INTO config_matrix (tipo_doc, pre_rev_a, rev_a, rev_b, rev_0) VALUES (?, ?, ?, ?, ?)
  `);
  insertMatrix.run('Hoja de Datos', 10, 55, 85, 100);
  insertMatrix.run('Listado Cables', 20, 60, 80, 100);
  insertMatrix.run('Listado I/O', 20, 60, 80, 100);
  insertMatrix.run('Diagrama Lazo', 5, 50, 75, 100);
  insertMatrix.run('Arquitectura', 10, 40, 70, 100);
}

const existingThresholds = db.prepare('SELECT COUNT(*) as count FROM config_thresholds').get() as { count: number };
if (existingThresholds.count === 0) {
  db.prepare(`INSERT INTO config_thresholds (id, excelente_min, estable_min, alerta_min) VALUES ('default', 1.05, 0.95, 0.85)`).run();
}

export default db;

export function logAudit(accion: string, tabla: string, registroId: string, datosPrevios?: unknown, datosNuevos?: unknown) {
  const stmt = db.prepare(`
    INSERT INTO audit_log (id, accion, tabla, registro_id, datos_previos, datos_nuevos)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const id = `AUD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  stmt.run(
    id,
    accion,
    tabla,
    registroId,
    datosPrevios ? JSON.stringify(datosPrevios) : null,
    datosNuevos ? JSON.stringify(datosNuevos) : null
  );
}
