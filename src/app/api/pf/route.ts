import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const POE_MATRIZ: Record<string, Record<string, number>> = {
  "Hoja de Datos": { "Pre-Rev A": 10, "Rev A": 55, "Rev B": 85, "Rev 0": 100 },
  "Listado Cables": { "Pre-Rev A": 20, "Rev A": 60, "Rev B": 80, "Rev 0": 100 },
  "Listado I/O": { "Pre-Rev A": 20, "Rev A": 60, "Rev B": 80, "Rev 0": 100 },
  "Diagrama Lazo": { "Pre-Rev A": 5, "Rev A": 50, "Rev B": 75, "Rev 0": 100 },
  "Arquitectura": { "Pre-Rev A": 10, "Rev A": 40, "Rev B": 70, "Rev 0": 100 },
};

function log(level: string, message: string, data?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  const logEntry: Record<string, unknown> = {
    timestamp,
    level,
    service: "api/pf",
    message,
  };
  if (data) {
    logEntry.data = data;
  }
  
  if (process.env.NODE_ENV === "production") {
    const logPath = path.join(process.cwd(), "..", "logs", "api.log");
    fs.appendFileSync(logPath, JSON.stringify(logEntry) + "\n");
  }
  console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`);
}

function parseCSV(csvPath: string): Array<{id: string; tipo: string; h_presupuesto: number; hitos: Record<string, string>}> {
  if (!fs.existsSync(csvPath)) {
    throw new Error(`Archivo no encontrado: ${csvPath}`);
  }
  
  const content = fs.readFileSync(csvPath, 'utf-8');
  const lines = content.split('\n').filter(l => l.trim());
  
  if (lines.length < 2) {
    throw new Error("CSV vacío o sin datos");
  }
  
  return lines.slice(1).map(line => {
    const values = line.split(';');
    if (values.length < 4) return null;
    
    const hitos: Record<string, string> = {};
    if (values[4]) {
      values[4].split('|').forEach(h => {
        const parts = h.split(':');
        if (parts.length >= 3) hitos[parts[2]] = parts[1];
      });
    }
    return {
      id: values[0],
      tipo: values[1],
      h_presupuesto: parseFloat(values[3]) || 0,
      hitos
    };
  }).filter(Boolean) as Array<{id: string; tipo: string; h_presupuesto: number; hitos: Record<string, string>}>;
}

function getUltimoHito(hitos: Record<string, string>): string | null {
  const orden: Record<string, number> = { "Pre-Rev A": 0, "Rev A": 1, "Rev B": 2, "Rev 0": 3 };
  const keys = Object.keys(hitos);
  if (keys.length === 0) return null;
  return keys.reduce((a, b) => (orden[a] || 0) > (orden[b] || 0) ? a : b);
}

export async function GET() {
  const startTime = Date.now();
  
  try {
    const basePath = path.resolve(process.cwd(), process.env.DATA_PATH || "..");
    const masterPath = path.join(basePath, process.env.DATA_MASTER || "master_list.csv");
    const hhPath = path.join(basePath, process.env.DATA_HH_REALES || "hh_reales.json");
    
    log("info", "Iniciando cálculo PF", { masterPath, hhPath });
    
    const docs = parseCSV(masterPath);
    const hhData = JSON.parse(fs.readFileSync(hhPath, 'utf-8'));
    
    const hhPorDoc: Record<string, number> = {};
    hhData.semanas.forEach((semana: { hh_cargadas: Array<{doc_id: string; hh: number}> }) => {
      semana.hh_cargadas.forEach(c => {
        hhPorDoc[c.doc_id] = (hhPorDoc[c.doc_id] || 0) + c.hh;
      });
    });

    const documents = docs.map(doc => {
      const ultimoHito = getUltimoHito(doc.hitos);
      const porcentaje = ultimoHito ? (POE_MATRIZ[doc.tipo]?.[ultimoHito] || 0) : 0;
      const hg = doc.h_presupuesto * (porcentaje / 100);
      const h_reales = hhPorDoc[doc.id] || 0;
      const pf = h_reales > 0 ? hg / h_reales : 1.0;
      
      let status = 'CRITICO';
      if (pf > 1.05) status = 'EXCELENTE';
      else if (pf >= 0.95) status = 'ESTABLE';
      else if (pf >= 0.85) status = 'ALERTA_AMARILLA';
      
      return { id: doc.id, hg, pf, status };
    });

    const pfSum = documents.reduce((s, d) => s + d.pf, 0);
    const pfGlobal = documents.length > 0 ? pfSum / documents.length : 0;
    
    let statusGlobal = 'CRITICO';
    if (pfGlobal > 1.05) statusGlobal = 'EXCELENTE';
    else if (pfGlobal >= 0.95) statusGlobal = 'ESTABLE';
    else if (pfGlobal >= 0.85) statusGlobal = 'ALERTA_AMARILLA';

    const alerts = { critico: 0, alerta_amarilla: 0, estable: 0, excelente: 0 };
    documents.forEach(d => {
      if (d.status === 'CRITICO') alerts.critico++;
      else if (d.status === 'ALERTA_AMARILLA') alerts.alerta_amarilla++;
      else if (d.status === 'ESTABLE') alerts.estable++;
      else if (d.status === 'EXCELENTE') alerts.excelente++;
    });

    const duration = Date.now() - startTime;
    log("info", "Cálculo PF completado", { pfGlobal, total_docs: documents.length, duration_ms: duration });

    return NextResponse.json({
      pf_global: pfGlobal,
      status: statusGlobal,
      total_docs: documents.length,
      documents,
      alerts,
      _meta: {
        timestamp: new Date().toISOString(),
        duration_ms: duration,
        data_source: masterPath
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log("error", "Error en cálculo PF", { error: message });
    return NextResponse.json({ error: message, timestamp: new Date().toISOString() }, { status: 500 });
  }
}
