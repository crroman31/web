import { NextResponse } from 'next/server';
import db, { logAudit } from '@/lib/db';
import fs from 'fs';
import path from 'path';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export async function POST() {
  try {
    const dataDir = path.join(process.cwd(), '..', 'data');
    const masterPath = path.join(dataDir, 'master_list.csv');
    const hhPath = path.join(dataDir, 'hh_reales.json');

    let documentosCreados = 0;
    let hitosCreados = 0;
    let hhCreadas = 0;

    if (fs.existsSync(masterPath)) {
      const csvContent = fs.readFileSync(masterPath, 'utf-8');
      const lines = csvContent.split('\n').filter(l => l.trim());

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(';');
        if (values.length < 4) continue;

        const [id, tipo_doc, descripcion, h_presupuesto] = values;
        
        const existing = db.prepare('SELECT id FROM documentos WHERE id = ?').get(id);
        if (!existing) {
          db.prepare(`
            INSERT INTO documentos (id, tipo_doc, descripcion, h_presupuesto)
            VALUES (?, ?, ?, ?)
          `).run(id, tipo_doc, descripcion, parseFloat(h_presupuesto) || 0);
          documentosCreados++;
        }

        if (values[4]) {
          const hitosStr = values[4];
          const hitosArr = hitosStr.split('|');
          
          for (const h of hitosArr) {
            const parts = h.split(':');
            if (parts.length >= 3) {
              const [hitoId, fecha, revision] = parts;
              
              const existingHito = db.prepare('SELECT id FROM hitos WHERE id = ?').get(hitoId);
              if (!existingHito) {
                db.prepare(`
                  INSERT INTO hitos (id, doc_id, fecha, revision)
                  VALUES (?, ?, ?, ?)
                `).run(hitoId, id, fecha, revision);
                hitosCreados++;
              }
            }
          }
        }
      }
    }

    if (fs.existsSync(hhPath)) {
      const hhContent = JSON.parse(fs.readFileSync(hhPath, 'utf-8'));
      
      for (const semana of hhContent.semanas || []) {
        for (const carga of semana.hh_cargadas || []) {
          const { doc_id, hh, hito } = carga;
          
          const [annoStr, semanaNum] = semana.rango.match(/(\d{4})/) 
            ? [semana.rango.split(' ')[0].split('-')[0], semana.semana]
            : ['2026', semana.semana];
          
          const existingHH = db.prepare(`
            SELECT id FROM hh_semanales
            WHERE doc_id = ? AND semana = ? AND anno = ?
          `).get(doc_id, semanaNum, parseInt(annoStr));

          if (!existingHH) {
            db.prepare(`
              INSERT INTO hh_semanales (id, doc_id, semana, anno, hh, hito_id)
              VALUES (?, ?, ?, ?, ?, ?)
            `).run(generateId('HH'), doc_id, semanaNum, parseInt(annoStr), hh, hito);
            hhCreadas++;
          }
        }
      }
    }

    logAudit('SEED', 'database', 'seed-mock-data', null, {
      documentos: documentosCreados,
      hitos: hitosCreados,
      hh: hhCreadas
    });

    return NextResponse.json({
      success: true,
      data: {
        documentos_creados: documentosCreados,
        hitos_creados: hitosCreados,
        hh_creadas: hhCreadas
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
