# ControlAvance I&C - Guía de Producción

## Requisitos

- Node.js 18+
- Python 3.11+ (para scripts de ejecución)
- npm 9+

## Instalación

```bash
# 1. Instalar dependencias
cd web
npm install

# 2. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local según entorno
```

## Variables de Entorno

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `DATA_PATH` | Ruta a datos | `../` |
| `DATA_MASTER` | Archivo CSV | `master_list.csv` |
| `DATA_HH_REALES` | Archivo HH | `hh_reales.json` |
| `LOG_LEVEL` | Nivel de log | `info` |
| `LOG_PATH` | Directorio logs | `../logs` |
| `NODE_ENV` | Entorno | `production` |
| `AUTH_ENABLED` | Auth activa | `false` |

## Scripts

```bash
# Desarrollo
npm run dev

# Producción
npm run build
npm run start

# O todo en uno
npm run start:prod
```

## Estructura de Datos

### master_list.csv
```
ID_DOC;TIPO_DOC;DESCRIPCION;H_PRESUPUESTO;HITOS
DOC-001;Hoja de Datos;Transmisor PT-101;8;HT-001:2026-03-02:Pre-Rev A|...
```

### hh_reales.json
```json
{
  "semanas": [
    {
      "semana": 1,
      "rango": "2026-03-02 al 2026-03-08",
      "hh_cargadas": [
        {"doc_id": "DOC-001", "hh": 2.0, "hito": "HT-001"}
      ]
    }
  ]
}
```

## API Endpoints

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/pf` | GET | Calcula PF global y por documento |
| `/api/forecast` | GET | Predicción evolutiva IA |

## Logging

En producción, los logs se escriben en:
- `../logs/api.log` - Logs de APIs

## Monitoreo

Para monitorear la aplicación en producción:

```bash
# Ver logs en tiempo real
tail -f ../logs/api.log

# Verificar estado de salud
curl http://localhost:3000/api/pf
```

## Troubleshooting

### Error "Archivo no encontrado"
Verificar que `DATA_PATH` apunte al directorio correcto con `master_list.csv` y `hh_reales.json`.

### Error de conexión a datos
Verificar que los archivos CSV/JSON tengan el formato correcto.

### PF muestra 0 o incorrecto
Revisar que las horas en `hh_reales.json` coincidan con los `doc_id` en `master_list.csv`.
