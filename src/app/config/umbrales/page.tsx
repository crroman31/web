'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface ThresholdConfig {
  id: string;
  excelente_min: number;
  estable_min: number;
  alerta_min: number;
}

export default function UmbralesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [excelente, setExcelente] = useState('');
  const [estable, setEstable] = useState('');
  const [alerta, setAlerta] = useState('');

  useEffect(() => {
    async function cargar() {
      try {
        const res = await fetch('/api/config/thresholds');
        const data = await res.json();
        if (data.success) {
          setExcelente(data.data.excelente_min.toString());
          setEstable(data.data.estable_min.toString());
          setAlerta(data.data.alerta_min.toString());
        }
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    }
    cargar();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const excelenteVal = parseFloat(excelente);
    const estableVal = parseFloat(estable);
    const alertaVal = parseFloat(alerta);

    if (isNaN(excelenteVal) || isNaN(estableVal) || isNaN(alertaVal)) {
      setError('Todos los valores deben ser números');
      setSaving(false);
      return;
    }

    if (excelenteVal <= estableVal || estableVal <= alertaVal) {
      setError('Los valores deben cumplir: Excelente > Estable > Alerta');
      setSaving(false);
      return;
    }

    try {
      const res = await fetch('/api/config/thresholds', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          excelente_min: excelenteVal,
          estable_min: estableVal,
          alerta_min: alertaVal
        })
      });

      const data = await res.json();
      if (data.success) {
        setSuccess('Umbrales actualizados correctamente');
        setTimeout(() => router.push('/config'), 1500);
      } else {
        setError(data.error || 'Error al guardar');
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
        <p className="text-gray-500">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-3xl mx-auto px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Editar Umbrales PF</h1>
          <p className="text-gray-600">Configurar los rangos de Performance Factor</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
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

          <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-2">
              Rangos de Performance Factor
            </h2>

            <div className="p-4 bg-emerald-50 rounded-lg">
              <label className="block text-sm font-medium text-emerald-700 mb-1">
                Excelente (PF &gt;)
              </label>
              <input
                type="number"
                step="0.01"
                value={excelente}
                onChange={e => setExcelente(e.target.value)}
                className="w-full px-4 py-2 border border-emerald-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                required
              />
              <p className="text-xs text-emerald-600 mt-1">
                Cuando PF es mayor a este valor, el estado es EXCELENTE
              </p>
            </div>

            <div className="p-4 bg-blue-50 rounded-lg">
              <label className="block text-sm font-medium text-blue-700 mb-1">
                Estable (PF ≥)
              </label>
              <input
                type="number"
                step="0.01"
                value={estable}
                onChange={e => setEstable(e.target.value)}
                className="w-full px-4 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
              <p className="text-xs text-blue-600 mt-1">
                Rango: {estable} ≤ PF &lt; {excelente}
              </p>
            </div>

            <div className="p-4 bg-yellow-50 rounded-lg">
              <label className="block text-sm font-medium text-yellow-700 mb-1">
                Alerta Amarilla (PF ≥)
              </label>
              <input
                type="number"
                step="0.01"
                value={alerta}
                onChange={e => setAlerta(e.target.value)}
                className="w-full px-4 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500"
                required
              />
              <p className="text-xs text-yellow-600 mt-1">
                Rango: {alerta} ≤ PF &lt; {estable}
              </p>
            </div>

            <div className="p-4 bg-red-50 rounded-lg">
              <label className="block text-sm font-medium text-red-700 mb-1">
                Crítico (PF &lt;)
              </label>
              <input
                type="text"
                value={alerta}
                disabled
                className="w-full px-4 py-2 border border-red-200 rounded-lg bg-red-100 text-red-500"
              />
              <p className="text-xs text-red-600 mt-1">
                Cuando PF es menor a {alerta}, el estado es CRÍTICO
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="font-semibold text-gray-900 mb-3">Preview de Estados</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 bg-emerald-500 rounded"></span>
                <span>Excelente: PF &gt; {excelente || '?'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 bg-blue-500 rounded"></span>
                <span>Estable: {estable || '?'} ≤ PF ≤ {excelente || '?'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 bg-yellow-500 rounded"></span>
                <span>Alerta: {alerta || '?'} ≤ PF &lt; {estable || '?'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 bg-red-500 rounded"></span>
                <span>Crítico: PF &lt; {alerta || '?'}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 justify-end">
            <Link
              href="/config"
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
        <Link href="/config" className="text-blue-600 hover:text-blue-800 text-sm">
          ← Volver a Configuración
        </Link>
      </div>
    </div>
  );
}
