'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const TIPOS_DOC = ['Hoja de Datos', 'Listado Cables', 'Listado I/O', 'Diagrama Lazo', 'Arquitectura'];
const REVISIONES = ['Pre-Rev A', 'Rev A', 'Rev B', 'Rev 0'];

interface HitoForm {
  fecha: string;
  revision: string;
}

export default function NuevoDocumentoPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [tipoDoc, setTipoDoc] = useState('Hoja de Datos');
  const [descripcion, setDescripcion] = useState('');
  const [hPresupuesto, setHPresupuesto] = useState('');
  const [hitos, setHitos] = useState<HitoForm[]>([
    { fecha: '', revision: 'Pre-Rev A' }
  ]);

  function agregarHito() {
    setHitos([...hitos, { fecha: '', revision: 'Rev A' }]);
  }

  function eliminarHito(index: number) {
    if (hitos.length > 1) {
      setHitos(hitos.filter((_, i) => i !== index));
    }
  }

  function actualizarHito(index: number, campo: keyof HitoForm, valor: string) {
    const nuevosHitos = [...hitos];
    nuevosHitos[index][campo] = valor;
    setHitos(nuevosHitos);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!descripcion.trim()) {
      setError('La descripción es requerida');
      setLoading(false);
      return;
    }

    if (!hPresupuesto || parseFloat(hPresupuesto) <= 0) {
      setError('Las horas presupuesto deben ser mayores a 0');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo_doc: tipoDoc,
          descripcion: descripcion.trim(),
          h_presupuesto: parseFloat(hPresupuesto),
          hitos_iniciales: hitos.filter(h => h.fecha).map(h => ({
            fecha: h.fecha,
            revision: h.revision
          }))
        })
      });

      const data = await res.json();
      
      if (data.success) {
        router.push('/documentos');
      } else {
        setError(data.error || 'Error al crear documento');
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-3xl mx-auto px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Nuevo Documento</h1>
          <p className="text-gray-600">Crear nuevo entregable</p>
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
                placeholder="Ej: Transmisor de Presión PT-101"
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
                placeholder="8"
                min="1"
                step="0.5"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold text-gray-900">Hitos de Revisión</h2>
              <button
                type="button"
                onClick={agregarHito}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                + Agregar Hito
              </button>
            </div>

            <p className="text-sm text-gray-500">
              Los hitos permiten tracking el progreso de revisión del documento. 
              Solo se guardarán los hitos con fecha definida.
            </p>

            <div className="space-y-3">
              {hitos.map((hito, index) => (
                <div key={index} className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">Fecha</label>
                    <input
                      type="date"
                      value={hito.fecha}
                      onChange={e => actualizarHito(index, 'fecha', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">Revisión</label>
                    <select
                      value={hito.revision}
                      onChange={e => actualizarHito(index, 'revision', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {REVISIONES.map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => eliminarHito(index)}
                      disabled={hitos.length === 1}
                      className="px-3 py-2 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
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
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Guardando...' : 'Crear Documento'}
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
