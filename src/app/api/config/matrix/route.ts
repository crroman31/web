import { NextRequest, NextResponse } from 'next/server';
import db, { logAudit } from '@/lib/db';

export async function GET() {
  try {
    const matrix = db.prepare('SELECT * FROM config_matrix ORDER BY tipo_doc').all();

    return NextResponse.json({
      success: true,
      data: matrix
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { tipo_doc, pre_rev_a, rev_a, rev_b, rev_0 } = body;

    if (!tipo_doc) {
      return NextResponse.json({
        success: false,
        error: 'tipo_doc es requerido'
      }, { status: 400 });
    }

    const existing = db.prepare('SELECT * FROM config_matrix WHERE tipo_doc = ?').get(tipo_doc) as Record<string, unknown> | undefined;

    if (existing) {
      db.prepare(`
        UPDATE config_matrix
        SET pre_rev_a = ?, rev_a = ?, rev_b = ?, rev_0 = ?
        WHERE tipo_doc = ?
      `).run(
        pre_rev_a ?? existing.pre_rev_a,
        rev_a ?? existing.rev_a,
        rev_b ?? existing.rev_b,
        rev_0 ?? existing.rev_0,
        tipo_doc
      );
      logAudit('UPDATE', 'config_matrix', tipo_doc, existing, body);
    } else {
      db.prepare(`
        INSERT INTO config_matrix (tipo_doc, pre_rev_a, rev_a, rev_b, rev_0)
        VALUES (?, ?, ?, ?, ?)
      `).run(tipo_doc, pre_rev_a ?? 0, rev_a ?? 0, rev_b ?? 0, rev_0 ?? 100);
      logAudit('INSERT', 'config_matrix', tipo_doc, null, body);
    }

    const updated = db.prepare('SELECT * FROM config_matrix WHERE tipo_doc = ?').get(tipo_doc);

    return NextResponse.json({
      success: true,
      data: updated
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
