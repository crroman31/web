import { NextRequest, NextResponse } from 'next/server';
import db, { logAudit } from '@/lib/db';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { semana, anno, hh_cargadas } = body;

    if (semana === undefined || anno === undefined || !Array.isArray(hh_cargadas)) {
      return NextResponse.json({
        success: false,
        error: 'Campos requeridos: semana, anno, hh_cargadas (array)'
      }, { status: 400 });
    }

    const results: { doc_id: string; action: string; id: string }[] = [];
    const errors: { doc_id: string; error: string }[] = [];

    const transaction = db.transaction(() => {
      for (const carga of hh_cargadas) {
        const { doc_id, hh, hito_id } = carga;

        if (!doc_id || hh === undefined) {
          errors.push({ doc_id: doc_id || 'unknown', error: 'doc_id y hh son requeridos' });
          continue;
        }

        const doc = db.prepare('SELECT id FROM documentos WHERE id = ?').get(doc_id);
        if (!doc) {
          errors.push({ doc_id, error: 'Documento no encontrado' });
          continue;
        }

        const existing = db.prepare(`
          SELECT id, hh FROM hh_semanales
          WHERE doc_id = ? AND semana = ? AND anno = ?
        `).get(doc_id, semana, anno) as { id: string; hh: number } | undefined;

        if (existing) {
          db.prepare(`
            UPDATE hh_semanales
            SET hh = ?, hito_id = ?, fecha_carga = datetime('now')
            WHERE id = ?
          `).run(hh, hito_id || null, existing.id);
          results.push({ doc_id, action: 'updated', id: existing.id });
        } else {
          const id = generateId('HH');
          db.prepare(`
            INSERT INTO hh_semanales (id, doc_id, semana, anno, hh, hito_id)
            VALUES (?, ?, ?, ?, ?, ?)
          `).run(id, doc_id, semana, anno, hh, hito_id || null);
          results.push({ doc_id, action: 'created', id });
        }
      }
    });

    transaction();

    if (results.length > 0) {
      logAudit('BULK_INSERT', 'hh_semanales', `SEM-${anno}-S${semana}`, null, {
        semana, anno, count: results.length
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        saved: results.length,
        errors: errors.length,
        details: results,
        error_details: errors
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
