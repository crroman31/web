'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface MatrixRow {
  tipo_doc: string;
  pre_rev_a: number;
  rev_a: number;
  rev_b: number;
  rev_0: number;
}

interface EditableMatrix extends MatrixRow {
  edited: boolean;
}

const REVISIONES = [
  { key: 'pre_rev_a', label: 'Pre-Rev A' },
  { key: 'rev_a', label: 'Rev A' },
  { key: 'rev_b', label: 'Rev B' },
  { key: 'rev_0', label: 'Rev 0' }
];

export default function MatrizPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [matrix, setMatrix] = useState<EditableMatrix[]>([]);

  useEffect(() => {
    async function cargar() {
      try {
        const res = await fetch('/api/config/matrix');
        const data = await res.json();
        if (data.success) {
          setMatrix(data.data.map((row: MatrixRow) => ({ ...row, edited: false })));
        }
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    }
    cargar();
  }, []);

  function handleChange(tipoDoc: string, campo: keyof MatrixRow, value: string) {
    setMatrix(prev =>
      prev.map(row =>
        row.tipo_doc === tipoDoc
          ? { ...row, [campo]: parseFloat(value) || 0, edited: true }
          : row
      )
    );
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      for (const row of matrix) {
        if (row.edited) {
          const res = await fetch('/api/config/matrix', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tipo_doc: row.tipo_doc,
              pre_rev_a: row.pre_rev_a,
              rev_a: row.rev_a,
              rev_b: row.rev_b,
              rev_0: row.rev_0
            })
          });

          if (!res.ok) {
            throw new Error(`Error guardando ${row.tipo_doc}`);
          }
        }
      }

      setSuccess('Matriz actualizada correctamente');
      setMatrix(prev => prev.map(row => ({ ...row, edited: false })));
      setTimeout(() => router.push('/config'), 1500);
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <p className="text-gray-500">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-5xl mx-auto px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Editar Matriz de Ponderación</h1>
          <p className="text-gray-600">Configurar el porcentaje de avance por tipo de documento</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-8 py-8">
        <div className="space-y-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
              <strong>Error:</strong> {error}
            </div>
          )}

          {success && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg">
              {success}
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b bg-gray-50">
              <h2 className="text-lg font-semibold text-gray-900">
                Porcentaje de Avance por Tipo y Revisión
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Los valores deben estar entre 0 y 100. Rev 0 siempre debe ser 100%.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Tipo de Documento</th>
                    {REVISIONES.map(rev => (
                      <th key={rev.key} className="px-4 py-3 text-center text-sm font-medium text-gray-700">
                        {rev.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {matrix.map(row => (
                    <tr key={row.tipo_doc} className={row.edited ? 'bg-yellow-50' : ''}>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {row.tipo_doc}
                        {row.edited && (
                          <span className="ml-2 text-xs text-yellow-600">(editado)</span>
                        )}
                      </td>
                      {REVISIONES.map(rev => (
                        <td key={rev.key} className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={row[rev.key as keyof MatrixRow]}
                              onChange={e => handleChange(row.tipo_doc, rev.key as keyof MatrixRow, e.target.value)}
                              className={`w-20 px-2 py-1 border rounded text-center ${
                                row.edited
                                  ? 'border-yellow-400 bg-white focus:ring-2 focus:ring-yellow-500'
                                  : 'border-gray-300 focus:ring-2 focus:ring-blue-500'
                              }`}
                            />
                            <span className="text-gray-500">%</span>
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-blue-50 rounded-xl p-4">
            <h3 className="font-medium text-blue-900 mb-2">Información</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• <strong>Pre-Rev A:</strong> Documento en fase inicial de preparación</li>
              <li>• <strong>Rev A:</strong> Emitido para revisión por el cliente</li>
              <li>• <strong>Rev B:</strong> Aprobado con comentarios</li>
              <li>• <strong>Rev 0:</strong> Aprobado para construcción (100%)</li>
            </ul>
          </div>

          <div className="flex gap-3 justify-end">
            <Link
              href="/config"
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </Link>
            <button
              onClick={handleSave}
              disabled={saving || !matrix.some(r => r.edited)}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </div>
      </main>

      <div className="max-w-5xl mx-auto px-8 py-4">
        <Link href="/config" className="text-blue-600 hover:text-blue-800 text-sm">
          ← Volver a Configuración
        </Link>
      </div>
    </div>
  );
}
