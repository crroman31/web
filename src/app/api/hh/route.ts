import { NextRequest, NextResponse } from 'next/server';
import db, { logAudit } from '@/lib/db';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const semana = searchParams.get('semana');
    const anno = searchParams.get('anno');
    const docId = searchParams.get('doc_id');

    let query = `
      SELECT h.*, d.tipo_doc, d.descripcion, d.h_presupuesto
      FROM hh_semanales h
      JOIN documentos d ON h.doc_id = d.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (semana) {
      query += ' AND h.semana = ?';
      params.push(parseInt(semana));
    }
    if (anno) {
      query += ' AND h.anno = ?';
      params.push(parseInt(anno));
    }
    if (docId) {
      query += ' AND h.doc_id = ?';
      params.push(docId);
    }

    query += ' ORDER BY h.anno DESC, h.semana DESC, d.tipo_doc, d.id';

    const rows = db.prepare(query).all(...params);

    return NextResponse.json({
      success: true,
      data: rows,
      count: rows.length
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { doc_id, semana, anno, hh, hito_id } = body;

    if (!doc_id || semana === undefined || anno === undefined) {
      return NextResponse.json({
        success: false,
        error: 'Faltan campos requeridos: doc_id, semana, anno'
      }, { status: 400 });
    }

    const doc = db.prepare('SELECT id FROM documentos WHERE id = ?').get(doc_id);
    if (!doc) {
      return NextResponse.json({
        success: false,
        error: 'Documento no encontrado'
      }, { status: 404 });
    }

    const existing = db.prepare(`
      SELECT id, hh FROM hh_semanales
      WHERE doc_id = ? AND semana = ? AND anno = ?
    `).get(doc_id, semana, anno) as { id: string; hh: number } | undefined;

    let result;
    if (existing) {
      const hhAnterior = existing.hh;
      db.prepare(`
        UPDATE hh_semanales
        SET hh = ?, hito_id = ?, fecha_carga = datetime('now')
        WHERE id = ?
      `).run(hh, hito_id || null, existing.id);

      logAudit('UPDATE', 'hh_semanales', existing.id, { hh: hhAnterior }, { hh });
      result = { id: existing.id, action: 'updated' };
    } else {
      const id = generateId('HH');
      db.prepare(`
        INSERT INTO hh_semanales (id, doc_id, semana, anno, hh, hito_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, doc_id, semana, anno, hh, hito_id || null);

      logAudit('INSERT', 'hh_semanales', id, null, { doc_id, semana, anno, hh });
      result = { id, action: 'created' };
    }

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'ID requerido'
      }, { status: 400 });
    }

    const existing = db.prepare('SELECT * FROM hh_semanales WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({
        success: false,
        error: 'Registro no encontrado'
      }, { status: 404 });
    }

    db.prepare('DELETE FROM hh_semanales WHERE id = ?').run(id);
    logAudit('DELETE', 'hh_semanales', id, existing, null);

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
