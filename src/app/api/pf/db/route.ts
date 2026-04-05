import { NextResponse } from 'next/server';
import db from '@/lib/db';

interface Documento {
  id: string;
  tipo_doc: string;
  descripcion: string;
  h_presupuesto: number;
}

interface HHRegistro {
  doc_id: string;
  semana: number;
  anno: number;
  hh: number;
}

interface MatrixRow {
  tipo_doc: string;
  pre_rev_a: number;
  rev_a: number;
  rev_b: number;
  rev_0: number;
}

interface ThresholdRow {
  excelente_min: number;
  estable_min: number;
  alerta_min: number;
}

function getPorcentaje(matrix: MatrixRow[], tipoDoc: string, revision: string): number {
  const row = matrix.find(m => m.tipo_doc === tipoDoc);
  if (!row) return 0;
  
  const revMap: Record<string, keyof MatrixRow> = {
    'Pre-Rev A': 'pre_rev_a',
    'Rev A': 'rev_a',
    'Rev B': 'rev_b',
    'Rev 0': 'rev_0'
  };
  
  const col = revMap[revision];
  return col ? (row[col] as number) : 0;
}

function getUltimaRevision(docId: string): string {
  const hito = db.prepare(`
    SELECT revision FROM hitos
    WHERE doc_id = ?
    ORDER BY fecha DESC
    LIMIT 1
  `).get(docId) as { revision: string } | undefined;
  
  return hito?.revision || 'Pre-Rev A';
}

export async function GET() {
  try {
    const matrix = db.prepare('SELECT * FROM config_matrix').all() as MatrixRow[];
    const thresholds = db.prepare('SELECT * FROM config_thresholds WHERE id = ?').get('default') as ThresholdRow;
    
    if (!thresholds) {
      return NextResponse.json({
        success: false,
        error: 'Configuración de umbrales no encontrada'
      }, { status: 500 });
    }

    const documentos = db.prepare('SELECT * FROM documentos').all() as Documento[];
    
    const allHH = db.prepare(`
      SELECT doc_id, SUM(hh) as total_hh
      FROM hh_semanales
      GROUP BY doc_id
    `).all() as { doc_id: string; total_hh: number }[];

    const hhMap: Record<string, number> = {};
    allHH.forEach(h => { hhMap[h.doc_id] = h.total_hh; });

    const documents = documentos.map(doc => {
      const ultimaRevision = getUltimaRevision(doc.id);
      const porcentaje = getPorcentaje(matrix, doc.tipo_doc, ultimaRevision);
      const hg = doc.h_presupuesto * (porcentaje / 100);
      const h_reales = hhMap[doc.id] || 0;
      const pf = h_reales > 0 ? hg / h_reales : 1.0;

      let status = 'CRITICO';
      if (pf > thresholds.excelente_min) status = 'EXCELENTE';
      else if (pf >= thresholds.estable_min) status = 'ESTABLE';
      else if (pf >= thresholds.alerta_min) status = 'ALERTA_AMARILLA';

      return {
        id: doc.id,
        tipo_doc: doc.tipo_doc,
        descripcion: doc.descripcion,
        h_presupuesto: doc.h_presupuesto,
        h_reales,
        hg,
        pf,
        status,
        ultima_revision: ultimaRevision,
        porcentaje
      };
    });

    const pfSum = documents.reduce((s, d) => s + d.pf, 0);
    const pfGlobal = documents.length > 0 ? pfSum / documents.length : 0;

    let statusGlobal = 'CRITICO';
    if (pfGlobal > thresholds.excelente_min) statusGlobal = 'EXCELENTE';
    else if (pfGlobal >= thresholds.estable_min) statusGlobal = 'ESTABLE';
    else if (pfGlobal >= thresholds.alerta_min) statusGlobal = 'ALERTA_AMARILLA';

    const alerts = { critico: 0, alerta_amarilla: 0, estable: 0, excelente: 0 };
    documents.forEach(d => {
      if (d.status === 'CRITICO') alerts.critico++;
      else if (d.status === 'ALERTA_AMARILLA') alerts.alerta_amarilla++;
      else if (d.status === 'ESTABLE') alerts.estable++;
      else if (d.status === 'EXCELENTE') alerts.excelente++;
    });

    return NextResponse.json({
      success: true,
      data: {
        pf_global: pfGlobal,
        status: statusGlobal,
        total_docs: documents.length,
        documents,
        alerts,
        matrix_version: matrix.length,
        thresholds
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
