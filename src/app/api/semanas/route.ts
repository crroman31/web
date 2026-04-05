import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const anno = searchParams.get('anno');

    let query = `
      SELECT DISTINCT anno, semana,
             COUNT(DISTINCT doc_id) as num_documentos,
             SUM(hh) as total_hh,
             MAX(fecha_carga) as ultima_actualizacion
      FROM hh_semanales
    `;
    const params: number[] = [];

    if (anno) {
      query += ' WHERE anno = ?';
      params.push(parseInt(anno));
    }

    query += ' GROUP BY anno, semana ORDER BY anno DESC, semana DESC';

    const rows = db.prepare(query).all(...params);

    const currentYear = new Date().getFullYear();
    const currentWeek = getWeekNumber(new Date());

    const semanasConEstado = (rows as Record<string, unknown>[]).map((row) => ({
      ...row,
      semana_actual: row.anno === currentYear && row.semana === currentWeek,
      abierta: row.total_hh === 0 || row.total_hh === null
    }));

    return NextResponse.json({
      success: true,
      data: semanasConEstado,
      current: { anno: currentYear, semana: currentWeek }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}
