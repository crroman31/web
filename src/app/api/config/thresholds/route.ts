import { NextRequest, NextResponse } from 'next/server';
import db, { logAudit } from '@/lib/db';

export async function GET() {
  try {
    const thresholds = db.prepare('SELECT * FROM config_thresholds WHERE id = ?').get('default');

    return NextResponse.json({
      success: true,
      data: thresholds
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { excelente_min, estable_min, alerta_min } = body;

    const existing = db.prepare('SELECT * FROM config_thresholds WHERE id = ?').get('default') as Record<string, unknown> | undefined;

    if (existing) {
      db.prepare(`
        UPDATE config_thresholds
        SET excelente_min = ?, estable_min = ?, alerta_min = ?
        WHERE id = 'default'
      `).run(
        excelente_min ?? existing.excelente_min,
        estable_min ?? existing.estable_min,
        alerta_min ?? existing.alerta_min
      );
      logAudit('UPDATE', 'config_thresholds', 'default', existing, body);
    }

    const updated = db.prepare('SELECT * FROM config_thresholds WHERE id = ?').get('default');

    return NextResponse.json({
      success: true,
      data: updated
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
