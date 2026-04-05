'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface ThresholdConfig {
  id: string;
  excelente_min: number;
  estable_min: number;
  alerta_min: number;
}

interface MatrixRow {
  tipo_doc: string;
  pre_rev_a: number;
  rev_a: number;
  rev_b: number;
  rev_0: number;
}

export default function ConfigPage() {
  const router = useRouter();
  const [thresholds, setThresholds] = useState<ThresholdConfig | null>(null);
  const [matrix, setMatrix] = useState<MatrixRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function cargarConfig() {
      try {
        const [threshRes, matrixRes] = await Promise.all([
          fetch('/api/config/thresholds'),
          fetch('/api/config/matrix')
        ]);

        const threshData = await threshRes.json();
        const matrixData = await matrixRes.json();

        if (threshData.success) setThresholds(threshData.data);
        if (matrixData.success) setMatrix(matrixData.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    cargarConfig();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <p className="text-gray-500">Cargando configuración...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Configuración</h1>
          <p className="text-gray-600">Parámetros del sistema de performance</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Umbrales de Performance Factor</h2>
              <Link
                href="/config/umbrales"
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Editar
              </Link>
            </div>
            
            {thresholds && (
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                  <span className="text-emerald-700 font-medium">Excelente</span>
                  <span className="text-emerald-900 font-bold">PF &gt; {thresholds.excelente_min}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="text-blue-700 font-medium">Estable</span>
                  <span className="text-blue-900 font-bold">{thresholds.estable_min} ≤ PF ≤ {thresholds.excelente_min}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                  <span className="text-yellow-700 font-medium">Alerta Amarilla</span>
                  <span className="text-yellow-900 font-bold">{thresholds.alerta_min} ≤ PF &lt; {thresholds.estable_min}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                  <span className="text-red-700 font-medium">Crítico</span>
                  <span className="text-red-900 font-bold">PF &lt; {thresholds.alerta_min}</span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Matriz de Ponderación</h2>
              <Link
                href="/config/matriz"
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Editar
              </Link>
            </div>
            
            <p className="text-sm text-gray-500 mb-4">
              Porcentaje de avance según tipo de documento y revisión
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-gray-500">Tipo</th>
                    <th className="px-3 py-2 text-center text-gray-500">Pre-Rev A</th>
                    <th className="px-3 py-2 text-center text-gray-500">Rev A</th>
                    <th className="px-3 py-2 text-center text-gray-500">Rev B</th>
                    <th className="px-3 py-2 text-center text-gray-500">Rev 0</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {matrix.map(row => (
                    <tr key={row.tipo_doc}>
                      <td className="px-3 py-2 font-medium text-gray-900">{row.tipo_doc}</td>
                      <td className="px-3 py-2 text-center">{row.pre_rev_a}%</td>
                      <td className="px-3 py-2 text-center">{row.rev_a}%</td>
                      <td className="px-3 py-2 text-center">{row.rev_b}%</td>
                      <td className="px-3 py-2 text-center font-bold">{row.rev_0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-8 bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Tipos de Documento</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {matrix.map(row => (
              <div key={row.tipo_doc} className="p-3 bg-gray-50 rounded-lg text-center">
                <span className="font-medium text-gray-900">{row.tipo_doc}</span>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-500 mt-4">
            Para agregar o eliminar tipos de documento, contacte al administrador del sistema.
          </p>
        </div>
      </main>

      <div className="max-w-7xl mx-auto px-8 py-4">
        <Link href="/" className="text-blue-600 hover:text-blue-800 text-sm">
          ← Volver al Dashboard
        </Link>
      </div>
    </div>
  );
}
