#!/usr/bin/env node
/**
 * Script de inicio para ControlAvance I&C
 * Uso: node scripts/start.js [production]
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const isProduction = process.argv.includes('production');
const logDir = path.join(__dirname, '..', 'logs');

if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
  console.log(`[START] Directorio de logs creado: ${logDir}`);
}

console.log(`[START] ControlAvance I&C - ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'}`);
console.log(`[START] PID: ${process.pid}`);
console.log(`[START] Timestamp: ${new Date().toISOString()}`);

const env = { ...process.env };
env.NODE_ENV = isProduction ? 'production' : 'development';
env.DATA_PATH = process.env.DATA_PATH || '../';
env.LOG_LEVEL = isProduction ? 'info' : 'debug';

const npmCmd = isProduction ? 'start' : 'dev';
const server = spawn('npm', ['run', npmCmd], {
  env,
  cwd: __dirname,
  stdio: 'inherit'
});

server.on('error', (err) => {
  console.error(`[START] Error al iniciar servidor: ${err.message}`);
  process.exit(1);
});

server.on('exit', (code) => {
  console.log(`[START] Servidor terminado con código: ${code}`);
  process.exit(code);
});

process.on('SIGTERM', () => {
  console.log('[START] SIGTERM recibido, cerrando servidor...');
  server.kill('SIGTERM');
});

process.on('SIGINT', () => {
  console.log('[START] SIGINT recibido, cerrando servidor...');
  server.kill('SIGINT');
});
