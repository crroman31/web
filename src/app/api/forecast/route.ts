import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

interface DocHH {
  doc_id: string;
  hh: number;
  hito: string;
}

interface Semana {
  semana: number;
  rango: string;
  hh_cargadas: DocHH[];
}

interface HHData {
  semanas: Semana[];
}

function log(level: string, message: string, data?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  const logEntry: Record<string, unknown> = {
    timestamp,
    level,
    service: "api/forecast",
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

function calcularTendencia(hhData: HHData): { tendencia: string; variacion: number; sugerencia: string } {
  const semanas = hhData.semanas;
  if (semanas.length < 2) {
    return { tendencia: 'INSUFICIENTE', variacion: 0, sugerencia: 'Se requieren al menos 2 semanas para forecasting' };
  }

  const ultimasDos = semanas.slice(-2);
  const hhSemanaAnterior = ultimasDos[0].hh_cargadas.reduce((s, c) => s + c.hh, 0);
  const hhSemanaActual = ultimasDos[1].hh_cargadas.reduce((s, c) => s + c.hh, 0);

  const variacion = hhSemanaActual > 0 ? ((hhSemanaActual - hhSemanaAnterior) / hhSemanaActual) * 100 : 0;

  let tendencia = 'ESTABLE';
  let sugerencia = 'El equipo mantiene un ritmo de trabajo consistente.';

  if (variacion > 15) {
    tendencia = 'ACELERANDO';
    sugerencia = `El equipo muestra un incremento de productividad del ${variacion.toFixed(1)}%. Considerar ajustar metas a la alza.`;
  } else if (variacion < -15) {
    tendencia = 'DESACELERANDO';
    sugerencia = `El equipo muestra una reducción de productividad del ${Math.abs(variacion).toFixed(1)}%. Revisar carga de trabajo o identificar cuellos de botella.`;
  }

  return { tendencia, variacion: Math.round(variacion * 10) / 10, sugerencia };
}

function predecirProximaSemana(hhData: HHData): { hh_predicha: number; confianza: string } {
  const semanas = hhData.semanas;
  if (semanas.length < 4) {
    return { hh_predicha: 0, confianza: 'BAJA' };
  }

  const ultimas4 = semanas.slice(-4);
  const hhPromedio = ultimas4.reduce((sum, s) => {
    return sum + s.hh_cargadas.reduce((ss, c) => ss + c.hh, 0);
  }, 0) / 4;

  const varianzas = ultimas4.map(s => {
    const hhSemana = s.hh_cargadas.reduce((ss, c) => ss + c.hh, 0);
    return Math.pow(hhSemana - hhPromedio, 2);
  });
  const desviacion = Math.sqrt(varianzas.reduce((s, v) => s + v, 0) / 4);
  const coefVariacion = desviacion / hhPromedio;

  let confianza = 'ALTA';
  if (coefVariacion > 0.3) confianza = 'BAJA';
  else if (coefVariacion > 0.15) confianza = 'MEDIA';

  return { hh_predicha: Math.round(hhPromedio * 10) / 10, confianza };
}

function analizarPorTipo(hhData: HHData): Record<string, { promedio: number; tendencia: string }> {
  const basePath = path.resolve(process.cwd(), process.env.DATA_PATH || "..");
  const masterPath = path.join(basePath, process.env.DATA_MASTER || "master_list.csv");
  
  const tipoDocs: Record<string, string> = {};
  if (fs.existsSync(masterPath)) {
    const content = fs.readFileSync(masterPath, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());
    lines.slice(1).forEach(line => {
      const values = line.split(';');
      if (values[0] && values[1]) tipoDocs[values[0]] = values[1];
    });
  }

  const resultado: Record<string, { total: number; count: number }> = {};

  hhData.semanas.forEach(semana => {
    semana.hh_cargadas.forEach(carga => {
      const tipo = tipoDocs[carga.doc_id] || 'Otro';
      if (!resultado[tipo]) resultado[tipo] = { total: 0, count: 0 };
      resultado[tipo].total += carga.hh;
      resultado[tipo].count += 1;
    });
  });

  const analisis: Record<string, { promedio: number; tendencia: string }> = {};
  Object.entries(resultado).forEach(([tipo, data]) => {
    const promedio = data.total / data.count;
    let tendencia = 'ESTABLE';
    if (promedio > 15) tendencia = 'ALTO';
    else if (promedio < 5) tendencia = 'BAJO';
    analisis[tipo] = { promedio: Math.round(promedio * 10) / 10, tendencia };
  });

  return analisis;
}

export async function GET() {
  const startTime = Date.now();
  
  try {
    const basePath = path.resolve(process.cwd(), process.env.DATA_PATH || "..");
    const hhPath = path.join(basePath, process.env.DATA_HH_REALES || "hh_reales.json");
    
    log("info", "Iniciando forecast", { hhPath });
    
    if (!fs.existsSync(hhPath)) {
      throw new Error(`Archivo no encontrado: ${hhPath}`);
    }
    
    const hhData: HHData = JSON.parse(fs.readFileSync(hhPath, 'utf-8'));
    
    const tendencia = calcularTendencia(hhData);
    const prediccion = predecirProximaSemana(hhData);
    const porTipo = analizarPorTipo(hhData);
    const numSemanas = hhData.semanas.length;

    let recommendation = '';
    if (tendencia.tendencia === 'DESACELERANDO') {
      recommendation = `Reducir meta semanal en 10%. El equipo muestra fatiga con variación del ${Math.abs(tendencia.variacion)}%.`;
    } else if (tendencia.tendencia === 'ACELERANDO') {
      recommendation = 'Incrementar meta semanal en 5%. El equipo muestra momentum positivo.';
    } else {
      recommendation = 'Mantener metas actuales. El equipo está en ritmo estable.';
    }

    const duration = Date.now() - startTime;
    log("info", "Forecast completado", { num_semanas: numSemanas, tendencia: tendencia.tendencia, duration_ms: duration });

    return NextResponse.json({
      num_semanas: numSemanas,
      tendencia,
      prediccion,
      por_tipo: porTipo,
      recommendation,
      modo: numSemanas >= 4 ? 'PREDICTIVO' : 'LEARNING',
      _meta: {
        timestamp: new Date().toISOString(),
        duration_ms: duration
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log("error", "Error en forecast", { error: message });
    return NextResponse.json({ error: message, timestamp: new Date().toISOString() }, { status: 500 });
  }
}
