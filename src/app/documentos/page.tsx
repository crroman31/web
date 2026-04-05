'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Documento {
  id: string;
  tipo_doc: string;
  descripcion: string;
  h_presupuesto: number;
  created_at: string;
  updated_at: string;
  hitos: Hito[];
}

interface Hito {
  id: string;
  doc_id: string;
  fecha: string;
  revision: string;
  estado: string;
}

const TIPOS_DOC = ['Hoja de Datos', 'Listado Cables', 'Listado I/O', 'Diagrama Lazo', 'Arquitectura'];

export default function DocumentosPage() {
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtroTipo, setFiltroTipo] = useState<string>('');
  const [busqueda, setBusqueda] = useState('');
  const [mostrarModal, setMostrarModal] = useState(false);
  const [docAEliminar, setDocAEliminar] = useState<Documento | null>(null);

  useEffect(() => {
    cargarDocumentos();
  }, []);

  async function cargarDocumentos() {
    try {
      const res = await fetch('/api/docs');
      const data = await res.json();
      if (data.success) {
        setDocumentos(data.data);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  async function eliminarDocumento(id: string) {
    try {
      const res = await fetch(`/api/docs/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setDocumentos(docs => docs.filter(d => d.id !== id));
        setMostrarModal(false);
        setDocAEliminar(null);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError(String(e));
    }
  }

  const docsFiltrados = documentos.filter(doc => {
    const matchTipo = !filtroTipo || doc.tipo_doc === filtroTipo;
    const matchBusqueda = !busqueda || 
      doc.id.toLowerCase().includes(busqueda.toLowerCase()) ||
      doc.descripcion.toLowerCase().includes(busqueda.toLowerCase());
    return matchTipo && matchBusqueda;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <p className="text-gray-500">Cargando documentos...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Documentos</h1>
              <p className="text-gray-600">Gestión de entregables de Instrumentación y Control</p>
            </div>
            <Link
              href="/documentos/nuevo"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              + Nuevo Documento
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-8">
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Buscar</label>
              <input
                type="text"
                placeholder="ID o descripción..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Documento</label>
              <select
                value={filtroTipo}
                onChange={e => setFiltroTipo(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Todos</option>
                {TIPOS_DOC.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
            <strong>Error:</strong> {error}
            <button onClick={() => setError(null)} className="float-right font-bold">×</button>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descripción</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">HH Pre.</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Hitos</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {docsFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    No se encontraron documentos
                  </td>
                </tr>
              ) : (
                docsFiltrados.map(doc => (
                  <tr key={doc.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{doc.id}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                        {doc.tipo_doc}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{doc.descripcion}</td>
                    <td className="px-6 py-4 font-medium text-gray-900">{doc.h_presupuesto}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500">
                        {doc.hitos?.length || 0} hitos
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Link
                          href={`/documentos/${doc.id}/editar`}
                          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          Editar
                        </Link>
                        <button
                          onClick={() => {
                            setDocAEliminar(doc);
                            setMostrarModal(true);
                          }}
                          className="text-red-600 hover:text-red-800 text-sm font-medium"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 text-sm text-gray-500">
          Mostrando {docsFiltrados.length} de {documentos.length} documentos
        </div>
      </main>

      {mostrarModal && docAEliminar && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Confirmar Eliminación</h3>
            <p className="text-gray-600 mb-4">
              ¿Estás seguro de eliminar el documento <strong>{docAEliminar.id}</strong>?
              Esta acción eliminará también todos los hitos y horas asociadas.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setMostrarModal(false);
                  setDocAEliminar(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => eliminarDocumento(docAEliminar.id)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-8 py-4">
        <Link href="/" className="text-blue-600 hover:text-blue-800 text-sm">
          ← Volver al Dashboard
        </Link>
      </div>
    </div>
  );
}
