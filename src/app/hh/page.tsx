'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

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
  hito_id?: string;
}

interface Semana {
  anno: number;
  semana: number;
  num_documentos: number;
  total_hh: number;
  semana_actual: boolean;
  abierta: boolean;
}

const REVISIONES = ['Pre-Rev A', 'Rev A', 'Rev B', 'Rev 0'];

export default function HHPage() {
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [semanas, setSemanas] = useState<Semana[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [semanaSeleccionada, setSemanaSeleccionada] = useState<{anno: number; semana: number} | null>(null);
  const [hhData, setHhData] = useState<Record<string, { hh: number; revision: string }>>({});

  useEffect(() => {
    cargarDatos();
  }, []);

  async function cargarDatos() {
    try {
      const [docsRes, semanasRes] = await Promise.all([
        fetch('/api/docs'),
        fetch('/api/semanas')
      ]);

      const docsData = await docsRes.json();
      const semanasData = await semanasRes.json();

      if (docsData.success) {
        setDocumentos(docsData.data);
      }

      if (semanasData.success) {
        setSemanas(semanasData.data);
        
        const current = semanasData.current;
        const semanaExistente = semanasData.data.find(
          (s: Semana) => s.anno === current.anno && s.semana === current.semana
        );
        
        if (semanaExistente) {
          setSemanaSeleccionada({ anno: current.anno, semana: current.semana });
        } else if (semanasData.data.length > 0) {
          setSemanaSeleccionada({
            anno: semanasData.data[0].anno,
            semana: semanasData.data[0].semana
          });
        }
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  async function cargarHHSemana(anno: number, semana: number) {
    try {
      const res = await fetch(`/api/hh?semana=${semana}&anno=${anno}`);
      const data = await res.json();

      if (data.success && data.data.length > 0) {
        const hhMap: Record<string, { hh: number; revision: string }> = {};
        data.data.forEach((registro: HHRegistro) => {
          hhMap[registro.doc_id] = {
            hh: registro.hh,
            revision: REVISIONES[0]
          };
        });
        setHhData(hhMap);
      } else {
        setHhData({});
      }
    } catch (e) {
      console.error('Error cargando HH:', e);
    }
  }

  useEffect(() => {
    if (semanaSeleccionada) {
      cargarHHSemana(semanaSeleccionada.anno, semanaSeleccionada.semana);
    }
  }, [semanaSeleccionada]);

  function handleHhChange(docId: string, value: string) {
    const numValue = parseFloat(value) || 0;
    setHhData(prev => ({
      ...prev,
      [docId]: {
        ...prev[docId],
        hh: numValue
      }
    }));
  }

  function handleRevisionChange(docId: string, revision: string) {
    setHhData(prev => ({
      ...prev,
      [docId]: {
        ...prev[docId],
        revision
      }
    }));
  }

  async function guardarSemana() {
    if (!semanaSeleccionada) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    const hh_cargadas = Object.entries(hhData)
      .filter(([, data]) => data.hh > 0)
      .map(([doc_id, data]) => ({
        doc_id,
        hh: data.hh,
        hito_id: undefined
      }));

    if (hh_cargadas.length === 0) {
      setError('Debes ingresar al menos una hora');
      setSaving(false);
      return;
    }

    try {
      const res = await fetch('/api/hh/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semana: semanaSeleccionada.semana,
          anno: semanaSeleccionada.anno,
          hh_cargadas
        })
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(`Se guardaron ${data.data.saved} registros correctamente`);
        cargarHHSemana(semanaSeleccionada.anno, semanaSeleccionada.semana);
        cargarDatos();
      } else {
        setError(data.error || 'Error al guardar');
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  const totalHh = Object.values(hhData).reduce((sum, d) => sum + d.hh, 0);
  const docsConHh = Object.values(hhData).filter(d => d.hh > 0).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <p className="text-gray-500">Cargando datos...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Horas Semanales</h1>
          <p className="text-gray-600">Ingreso de HH trabajadas por documento</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-8">
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6 flex justify-between items-center">
            <span><strong>Error:</strong> {error}</span>
            <button onClick={() => setError(null)} className="font-bold">×</button>
          </div>
        )}

        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg mb-6 flex justify-between items-center">
            <span>{success}</span>
            <button onClick={() => setSuccess(null)} className="font-bold">×</button>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Semana</label>
              <select
                value={semanaSeleccionada ? `${semanaSeleccionada.anno}-${semanaSeleccionada.semana}` : ''}
                onChange={e => {
                  const [anno, semana] = e.target.value.split('-').map(Number);
                  setSemanaSeleccionada({ anno, semana });
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {semanas.map(s => (
                  <option key={`${s.anno}-${s.semana}`} value={`${s.anno}-${s.semana}`}>
                    Semana {s.semana} ({s.anno}) - {s.total_hh > 0 ? `${s.total_hh} HH` : 'Vacía'}
                    {s.semana_actual ? ' [Actual]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <div className="flex gap-4 text-sm">
                <span className="text-gray-600">
                  <strong>Total HH:</strong> {totalHh.toFixed(1)}
                </span>
                <span className="text-gray-600">
                  <strong>Docs con HH:</strong> {docsConHh} de {documentos.length}
                </span>
              </div>
            </div>

            <button
              onClick={guardarSemana}
              disabled={saving || !semanaSeleccionada}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Semana'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Documentos - Semana {semanaSeleccionada?.semana}
            </h2>
            <span className="text-sm text-gray-500">
              {Object.keys(hhData).filter(k => hhData[k].hh > 0).length} documentos con horas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descripción</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">HH Pre.</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">HH Real</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revisión</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {documentos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No hay documentos. <Link href="/documentos/nuevo" className="text-blue-600">Crear uno nuevo</Link>
                    </td>
                  </tr>
                ) : (
                  documentos.map(doc => (
                    <tr key={doc.id} className={hhData[doc.id]?.hh > 0 ? 'bg-blue-50' : ''}>
                      <td className="px-4 py-3 font-medium text-gray-900">{doc.id}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                          {doc.tipo_doc}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{doc.descripcion}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{doc.h_presupuesto}</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={hhData[doc.id]?.hh || ''}
                          onChange={e => handleHhChange(doc.id, e.target.value)}
                          placeholder="0"
                          className="w-24 px-3 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={hhData[doc.id]?.revision || 'Pre-Rev A'}
                          onChange={e => handleRevisionChange(doc.id, e.target.value)}
                          className="px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
                        >
                          {REVISIONES.map(r => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">
                <strong>Total Semana:</strong> {totalHh.toFixed(1)} HH
              </span>
              <span className="text-gray-500">
                Promedio: {documentos.length > 0 ? (totalHh / documentos.length).toFixed(1) : 0} HH/doc
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-4">
          <button
            onClick={() => {
              const newData: Record<string, { hh: number; revision: string }> = {};
              documentos.forEach(d => {
                newData[d.id] = { hh: 0, revision: 'Pre-Rev A' };
              });
              setHhData(newData);
            }}
            className="text-gray-600 hover:text-gray-800 text-sm"
          >
            Limpiar todo
          </button>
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
