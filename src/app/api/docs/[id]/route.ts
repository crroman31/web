import { NextRequest, NextResponse } from 'next/server';
import db, { logAudit } from '@/lib/db';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const doc = db.prepare('SELECT * FROM documentos WHERE id = ?').get(id);
    if (!doc) {
      return NextResponse.json({
        success: false,
        error: 'Documento no encontrado'
      }, { status: 404 });
    }

    const hitos = db.prepare(`
      SELECT * FROM hitos
      WHERE doc_id = ?
      ORDER BY fecha DESC
    `).all(id);

    const hh = db.prepare(`
      SELECT * FROM hh_semanales
      WHERE doc_id = ?
      ORDER BY anno DESC, semana DESC
    `).all(id);

    return NextResponse.json({
      success: true,
      data: { ...doc, hitos, hh }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { tipo_doc, descripcion, h_presupuesto } = body;

    const existing = db.prepare('SELECT * FROM documentos WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({
        success: false,
        error: 'Documento no encontrado'
      }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (tipo_doc !== undefined) updateData.tipo_doc = tipo_doc;
    if (descripcion !== undefined) updateData.descripcion = descripcion;
    if (h_presupuesto !== undefined) updateData.h_presupuesto = h_presupuesto;

    updateData.updated_at = "datetime('now')";

    const sets = Object.keys(updateData).map(k => `${k} = ?`).join(', ');
    const values = Object.values(updateData);

    db.prepare(`
      UPDATE documentos SET ${sets}, updated_at = datetime('now')
      WHERE id = ?
    `).run(...values, id);

    logAudit('UPDATE', 'documentos', id, existing, updateData);

    const updated = db.prepare('SELECT * FROM documentos WHERE id = ?').get(id);

    return NextResponse.json({
      success: true,
      data: updated
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = db.prepare('SELECT * FROM documentos WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({
        success: false,
        error: 'Documento no encontrado'
      }, { status: 404 });
    }

    db.prepare('DELETE FROM hh_semanales WHERE doc_id = ?').run(id);
    db.prepare('DELETE FROM hitos WHERE doc_id = ?').run(id);
    db.prepare('DELETE FROM documentos WHERE id = ?').run(id);

    logAudit('DELETE', 'documentos', id, existing, null);

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
