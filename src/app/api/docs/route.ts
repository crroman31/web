import { NextRequest, NextResponse } from 'next/server';
import db, { logAudit } from '@/lib/db';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tipo = searchParams.get('tipo');
    const search = searchParams.get('search');

    let query = 'SELECT * FROM documentos WHERE 1=1';
    const params: string[] = [];

    if (tipo) {
      query += ' AND tipo_doc = ?';
      params.push(tipo);
    }
    if (search) {
      query += ' AND (id LIKE ? OR descripcion LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY id';

    const rows = db.prepare(query).all(...params);

    const docsConHitos = (rows as Record<string, unknown>[]).map((doc) => {
      const hitos = db.prepare(`
        SELECT * FROM hitos
        WHERE doc_id = ?
        ORDER BY fecha DESC
      `).all(doc.id);
      return { ...doc, hitos };
    });

    return NextResponse.json({
      success: true,
      data: docsConHitos,
      count: docsConHitos.length
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tipo_doc, descripcion, h_presupuesto, hitos_iniciales } = body;

    if (!tipo_doc || !descripcion || h_presupuesto === undefined) {
      return NextResponse.json({
        success: false,
        error: 'Campos requeridos: tipo_doc, descripcion, h_presupuesto'
      }, { status: 400 });
    }

    const id = generateId('DOC');
    
    db.prepare(`
      INSERT INTO documentos (id, tipo_doc, descripcion, h_presupuesto)
      VALUES (?, ?, ?, ?)
    `).run(id, tipo_doc, descripcion, h_presupuesto);

    if (hitos_iniciales && Array.isArray(hitos_iniciales)) {
      const insertHito = db.prepare(`
        INSERT INTO hitos (id, doc_id, fecha, revision)
        VALUES (?, ?, ?, ?)
      `);
      for (const h of hitos_iniciales) {
        insertHito.run(generateId('HT'), id, h.fecha, h.revision);
      }
    }

    logAudit('INSERT', 'documentos', id, null, { tipo_doc, descripcion, h_presupuesto });

    const nuevo = db.prepare('SELECT * FROM documentos WHERE id = ?').get(id);

    return NextResponse.json({
      success: true,
      data: nuevo
    }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
