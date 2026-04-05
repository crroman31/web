'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Forecast from '@/components/Forecast';

interface PFData {
  pf_global: number;
  status: string;
  total_docs: number;
  documents: Array<{
    id: string;
    tipo_doc: string;
    descripcion: string;
    h_presupuesto: number;
    h_reales: number;
    hg: number;
    pf: number;
    status: string;
    ultima_revision: string;
    porcentaje: number;
  }>;
  alerts: {
    critico: number;
    alerta_amarilla: number;
    estable: number;
    excelente: number;
  };
  thresholds: {
    excelente_min: number;
    estable_min: number;
    alerta_min: number;
  };
}

interface Semana {
  anno: number;
  semana: number;
  total_hh: number;
}

const statusConfig: Record<string, { color: string; bg: string; label: string; border: string }> = {
  EXCELENTE: { color: 'text-emerald-600', bg: 'bg-emerald-100', label: 'Excelente', border: 'border-emerald-500' },
  ESTABLE: { color: 'text-blue-600', bg: 'bg-blue-100', label: 'Estable', border: 'border-blue-500' },
  ALERTA_AMARILLA: { color: 'text-yellow-600', bg: 'bg-yellow-100', label: 'Alerta', border: 'border-yellow-500' },
  CRITICO: { color: 'text-red-600', bg: 'bg-red-100', label: 'Crítico', border: 'border-red-500' },
};

type TabType = 'dashboard' | 'forecast';

export default function Dashboard() {
  const [data, setData] = useState<PFData | null>(null);
  const [semanas, setSemanas] = useState<Semana[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    async function cargarDatos() {
      try {
        const [pfRes, semanasRes] = await Promise.all([
          fetch('/api/pf/db'),
          fetch('/api/semanas')
        ]);

        const pfData = await pfRes.json();
        const semanasData = await semanasRes.json();

        if (pfData.success) {
          setData(pfData.data);
        } else {
          setError(pfData.error || 'Error cargando datos');
        }

        if (semanasData.success) {
          setSemanas(semanasData.data);
        }
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    }
    cargarDatos();
  }, [refreshKey]);

  function refresh() {
    setRefreshKey(k => k + 1);
    setLoading(true);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Cargando ControlAvance I&C...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 p-8">
        <div className="max-w-4xl mx-auto bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg">
          <strong>Error:</strong> {error}
          <button onClick={refresh} className="ml-4 underline">Reintentar</button>
        </div>
      </div>
    );
  }

  const config = data ? (statusConfig[data.status] || statusConfig.CRITICO) : statusConfig.CRITICO;
  const totalHH = semanas.reduce((sum, s) => sum + s.total_hh, 0);

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-gradient-to-r from-blue-800 to-blue-600 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">ControlAvance I&C</h1>
              <p className="text-blue-200 mt-1">Sistema de Control de Performance</p>
            </div>
            <button
              onClick={refresh}
              className="bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Actualizar
            </button>
          </div>
        </div>
      </header>

      <nav className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-8">
          <div className="flex gap-1 py-3">
            <Link href="/" className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg font-medium text-sm">
              Dashboard
            </Link>
            <Link href="/hh" className="text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              HH Semanales
            </Link>
            <Link href="/documentos" className="text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Documentos
            </Link>
            <Link href="/config" className="text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Configuración
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-8 py-8">
        <div className="flex gap-4 mb-6 border-b">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`pb-3 px-2 font-medium transition-colors ${
              activeTab === 'dashboard'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('forecast')}
            className={`pb-3 px-2 font-medium transition-colors ${
              activeTab === 'forecast'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Forecasting IA
          </button>
        </div>

        {activeTab === 'dashboard' && data && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className={`bg-white rounded-xl shadow-sm p-6 border-l-4 ${config.border}`}>
                <p className="text-sm text-gray-500 mb-1">PF Global</p>
                <p className={`text-4xl font-bold ${config.color}`}>{data.pf_global.toFixed(3)}</p>
                <p className={`text-sm mt-2 px-2 py-1 rounded inline-block ${config.bg} ${config.color}`}>{config.label}</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <p className="text-sm text-gray-500 mb-1">Total Documentos</p>
                <p className="text-4xl font-bold text-gray-900">{data.total_docs}</p>
                <p className="text-sm text-gray-500 mt-2">{semanas.length} semanas</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-red-500">
                <p className="text-sm text-gray-500 mb-1">Críticos</p>
                <p className="text-4xl font-bold text-red-600">{data.alerts.critico}</p>
                <p className="text-sm text-red-500 mt-2">
                  {data.alerts.critico > 0 && 'Requieren atención'}
                </p>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-yellow-500">
                <p className="text-sm text-gray-500 mb-1">HH Totales</p>
                <p className="text-4xl font-bold text-gray-900">{totalHH.toFixed(0)}</p>
                <p className="text-sm text-gray-500 mt-2">Horas cargadas</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Distribución de Estados</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 bg-red-500 rounded-full"></span>
                      <span className="text-gray-600">Crítico</span>
                    </div>
                    <span className="font-bold text-red-600">{data.alerts.critico}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                      <span className="text-gray-600">Alerta</span>
                    </div>
                    <span className="font-bold text-yellow-600">{data.alerts.alerta_amarilla}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                      <span className="text-gray-600">Estable</span>
                    </div>
                    <span className="font-bold text-blue-600">{data.alerts.estable}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 bg-emerald-500 rounded-full"></span>
                      <span className="text-gray-600">Excelente</span>
                    </div>
                    <span className="font-bold text-emerald-600">{data.alerts.excelente}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Umbrales PF</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-emerald-600">Excelente</span>
                    <span className="font-medium">PF &gt; {data.thresholds.excelente_min}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-600">Estable</span>
                    <span className="font-medium">PF ≥ {data.thresholds.estable_min}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-yellow-600">Alerta</span>
                    <span className="font-medium">PF ≥ {data.thresholds.alerta_min}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-red-600">Crítico</span>
                    <span className="font-medium">PF &lt; {data.thresholds.alerta_min}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h3>
                <div className="space-y-2">
                  <Link
                    href="/hh"
                    className="flex items-center gap-2 p-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="font-medium">Ingresar HH de la Semana</span>
                  </Link>
                  <Link
                    href="/documentos/nuevo"
                    className="flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    <span className="font-medium">Nuevo Documento</span>
                  </Link>
                  <Link
                    href="/config"
                    className="flex items-center gap-2 p-3 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="font-medium">Configuración</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">Documentos</h2>
                <Link href="/documentos" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                  Ver todos →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descripción</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">HH Pre.</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">HH Reales</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">HG</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">PF</th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.documents.slice(0, 10).map((doc) => {
                      const s = statusConfig[doc.status] || statusConfig.CRITICO;
                      return (
                        <tr key={doc.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 font-medium text-gray-900">{doc.id}</td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                              {doc.tipo_doc}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-600 max-w-xs truncate">{doc.descripcion}</td>
                          <td className="px-6 py-4 text-right font-medium text-gray-900">{doc.h_presupuesto}</td>
                          <td className="px-6 py-4 text-right text-gray-600">{doc.h_reales.toFixed(1)}</td>
                          <td className="px-6 py-4 text-right text-gray-600">{doc.hg.toFixed(1)}</td>
                          <td className="px-6 py-4 text-right font-medium text-gray-900">{doc.pf.toFixed(3)}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${s.bg} ${s.color}`}>
                              {s.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {data.documents.length > 10 && (
                <div className="px-6 py-3 bg-gray-50 text-center">
                  <span className="text-sm text-gray-500">
                    Mostrando 10 de {data.documents.length} documentos
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'forecast' && <Forecast />}
      </main>

      <footer className="bg-white border-t mt-8">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <p className="text-sm text-gray-500 text-center">
            ControlAvance I&C - Framework Antigravity v4-Layers
          </p>
        </div>
      </footer>
    </div>
  );
}
