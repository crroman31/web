'use client';

import { useEffect, useState } from 'react';

interface ForecastData {
  num_semanas: number;
  tendencia: { tendencia: string; variacion: number; sugerencia: string };
  prediccion: { hh_predicha: number; confianza: string };
  por_tipo: Record<string, { promedio: number; tendencia: string }>;
  recommendation: string;
  modo: 'PREDICTIVO' | 'LEARNING';
}

const tendenciaConfig: Record<string, { color: string; bg: string; icon: string }> = {
  ACELERANDO: { color: 'text-emerald-600', bg: 'bg-emerald-100', icon: '↑' },
  DESACELERANDO: { color: 'text-red-600', bg: 'bg-red-100', icon: '↓' },
  ESTABLE: { color: 'text-blue-600', bg: 'bg-blue-100', icon: '→' },
  INSUFICIENTE: { color: 'text-gray-600', bg: 'bg-gray-100', icon: '?' },
};

const confianzaConfig: Record<string, { color: string }> = {
  ALTA: { color: 'text-emerald-600' },
  MEDIA: { color: 'text-yellow-600' },
  BAJA: { color: 'text-red-600' },
};

export default function Forecast() {
  const [data, setData] = useState<ForecastData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/forecast')
      .then(res => res.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(String(e)); setLoading(false); });
  }, []);

  if (loading) return <div className="bg-white rounded-xl shadow-sm p-6"><p className="text-gray-500">Cargando forecast...</p></div>;
  if (error) return <div className="bg-white rounded-xl shadow-sm p-6 text-red-600">Error: {error}</div>;
  if (!data) return null;

  const tendenciaStyle = tendenciaConfig[data.tendencia.tendencia] || tendenciaConfig.ESTABLE;
  const confianzaStyle = confianzaConfig[data.prediccion.confianza] || confianzaConfig.BAJA;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Predicción Evolutiva IA</h2>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${data.modo === 'PREDICTIVO' ? 'bg-emerald-100 text-emerald-700' : 'bg-yellow-100 text-yellow-700'}`}>
            {data.modo === 'PREDICTIVO' ? '🧠 Modo Predictivo' : '📊 Modo Learning'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 rounded-lg border border-gray-200">
            <p className="text-sm text-gray-500 mb-1">Tendencia Productividad</p>
            <div className="flex items-center gap-2">
              <span className={`text-3xl font-bold ${tendenciaStyle.color}`}>{tendenciaStyle.icon}</span>
              <span className={`text-lg font-medium ${tendenciaStyle.color}`}>{data.tendencia.tendencia}</span>
            </div>
            <p className={`text-sm mt-2 ${tendenciaStyle.color}`}>
              Variación: {data.tendencia.variacion > 0 ? '+' : ''}{data.tendencia.variacion}%
            </p>
          </div>

          <div className="p-4 rounded-lg border border-gray-200">
            <p className="text-sm text-gray-500 mb-1">HH Predichas (Próxima Semana)</p>
            <p className="text-3xl font-bold text-gray-900">{data.prediccion.hh_predicha}</p>
            <p className={`text-sm mt-2 ${confianzaStyle.color}`}>
              Confianza: {data.prediccion.confianza}
            </p>
          </div>

          <div className="p-4 rounded-lg border border-gray-200">
            <p className="text-sm text-gray-500 mb-1">Semanas de Datos</p>
            <p className="text-3xl font-bold text-gray-900">{data.num_semanas}</p>
            <p className="text-sm mt-2 text-gray-500">
              {data.num_semanas >= 4 ? 'Mínimo para predicción' : `Faltan ${4 - data.num_semanas} semanas`}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Recomendación</h3>
        <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
          <p className="text-blue-800 font-medium">{data.recommendation}</p>
        </div>
        <p className="text-sm text-gray-500 mt-3">{data.tendencia.sugerencia}</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Análisis por Tipo de Documento</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(data.por_tipo).map(([tipo, info]) => {
            const tipoColor: Record<string, string> = {
              ALTO: 'bg-emerald-100 text-emerald-700',
              BAJO: 'bg-red-100 text-red-700',
              ESTABLE: 'bg-blue-100 text-blue-700',
            };
            const colorClass = tipoColor[info.tendencia] || 'bg-gray-100 text-gray-700';
            
            return (
              <div key={tipo} className="p-4 rounded-lg border border-gray-200">
                <p className="font-medium text-gray-900 mb-2">{tipo}</p>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-gray-900">{info.promedio}</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${colorClass}`}>
                    {info.tendencia}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-2">HH promedio por documento</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
