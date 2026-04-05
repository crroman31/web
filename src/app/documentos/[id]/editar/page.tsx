'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const TIPOS_DOC = ['Hoja de Datos', 'Listado Cables', 'Listado I/O', 'Diagrama Lazo', 'Arquitectura'];
const REVISIONES = ['Pre-Rev A', 'Rev A', 'Rev B', 'Rev 0'];

interface Hito {
  id: string;
  doc_id: string;
  fecha: string;
  revision: string;
  estado: string;
}

interface DocumentoCompleto {
  id: string;
  tipo_doc: string;
  descripcion: string;
  h_presupuesto: number;
  created_at: string;
  updated_at: string;
  hitos: Hito[];
}

export default function EditarDocumentoPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [tipoDoc, setTipoDoc] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [hPresupuesto, setHPresupuesto] = useState('');
  const [hitos, setHitos] = useState<Hito[]>([]);

  useEffect(() => {
    async function cargarDocumento() {
      try {
        const res = await fetch(`/api/docs/${resolvedParams.id}`);
        const data = await res.json();
        
        if (data.success) {
          const doc: DocumentoCompleto = data.data;
          setTipoDoc(doc.tipo_doc);
          setDescripcion(doc.descripcion);
          setHPresupuesto(doc.h_presupuesto.toString());
          setHitos(doc.hitos || []);
        } else {
          setError(data.error || 'Documento no encontrado');
        }
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    }
    cargarDocumento();
  }, [resolvedParams.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/docs/${resolvedParams.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo_doc: tipoDoc,
          descripcion: descripcion.trim(),
          h_presupuesto: parseFloat(hPresupuesto)
        })
      });

      const data = await res.json();
      
      if (data.success) {
        router.push('/documentos');
      } else {
        setError(data.error || 'Error al actualizar');
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <p className="text-gray-500">Cargando documento...</p>
      </div>
    );
  }

  if (error && !tipoDoc) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
            <strong>Error:</strong> {error}
          </div>
          <Link href="/documentos" className="text-blue-600 hover:text-blue-800">
            ← Volver a Documentos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-3xl mx-auto px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Editar Documento</h1>
          <p className="text-gray-600">ID: {resolvedParams.id}</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
              <strong>Error:</strong> {error}
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-2">Datos del Documento</h2>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tipo de Documento *
              </label>
              <select
                value={tipoDoc}
                onChange={e => setTipoDoc(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {TIPOS_DOC.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descripción *
              </label>
              <input
                type="text"
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Horas Presupuesto (HH) *
              </label>
              <input
                type="number"
                value={hPresupuesto}
                onChange={e => setHPresupuesto(e.target.value)}
                min="1"
                step="0.5"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-2">Historial de Hitos</h2>
            
            {hitos.length === 0 ? (
              <p className="text-gray-500 text-sm">No hay hitos registrados</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-gray-500">Fecha</th>
                      <th className="px-4 py-2 text-left text-gray-500">Revisión</th>
                      <th className="px-4 py-2 text-left text-gray-500">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {hitos.map(hito => (
                      <tr key={hito.id}>
                        <td className="px-4 py-2">{hito.fecha}</td>
                        <td className="px-4 py-2">
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded">
                            {hito.revision}
                          </span>
                        </td>
                        <td className="px-4 py-2">{hito.estado}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex gap-3 justify-end">
            <Link
              href="/documentos"
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </main>

      <div className="max-w-3xl mx-auto px-8 py-4">
        <Link href="/documentos" className="text-blue-600 hover:text-blue-800 text-sm">
          ← Volver a Documentos
        </Link>
      </div>
    </div>
  );
}
