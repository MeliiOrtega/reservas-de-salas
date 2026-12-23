// La aplicación: recibe cada petición y decide qué responder.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { listarSalas } = require('./salas');
const { crearReserva, verReservas, cancelarReserva } = require('./reservas');

const CARPETA_PUBLICA = path.join(__dirname, '..', 'public');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

function responderJson(res, estado, datos) {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(datos));
}

const MAX_CUERPO = 10 * 1024; // bytes

// Lee el cuerpo JSON de un POST, PUT o DELETE. Si no es JSON válido o pasa de MAX_CUERPO, devuelve null.
async function leerCuerpo(req) {
  const partes = [];
  let bytes = 0;
  // Lo que pasa del máximo se lee y se descarta: cortar la conexión impediría responder.
  for await (const parte of req) {
    bytes += parte.length;
    if (bytes <= MAX_CUERPO) partes.push(parte);
  }
  if (bytes > MAX_CUERPO) return null;
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8') || '{}');
  } catch {
    return null;
  }
}

// Exigir application/json obliga al navegador a pedir permiso antes de un POST desde otra web.
function esJson(req) {
  const tipo = req.headers['content-type'] || '';
  return tipo.split(';')[0].trim().toLowerCase() === 'application/json';
}

function servirArchivo(res, ruta) {
  const archivo = path.join(CARPETA_PUBLICA, ruta === '/' ? 'index.html' : ruta);
  if (!archivo.startsWith(CARPETA_PUBLICA) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
    return responderJson(res, 404, { error: 'Ruta no encontrada' });
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream' });
  fs.createReadStream(archivo).pipe(res);
}

async function manejar(req, res, ahora) {
  const url = new URL(req.url, 'http://localhost');
  const ruta = url.pathname;

  if (req.method === 'GET' && ruta === '/api/salud') {
    return responderJson(res, 200, { estado: 'ok' });
  }
  if (req.method === 'GET' && ruta === '/api/salas') {
    return responderJson(res, 200, listarSalas());
  }
  const reservasDeSala = ruta.match(/^\/api\/salas\/([^/]+)\/reservas$/);
  if (req.method === 'GET' && reservasDeSala) {
    const { estado, cuerpo } = verReservas(reservasDeSala[1], url.searchParams.get('fecha'));
    return responderJson(res, estado, cuerpo);
  }
  if (req.method === 'POST' && ruta === '/api/reservas') {
    if (!esJson(req)) {
      return responderJson(res, 400, { error: 'El Content-Type debe ser application/json' });
    }
    const { estado, cuerpo } = crearReserva(await leerCuerpo(req), ahora());
    return responderJson(res, estado, cuerpo);
  }
  const unaReserva = ruta.match(/^\/api\/reservas\/([^/]+)$/);
  if (req.method === 'DELETE' && unaReserva) {
    if (!esJson(req)) {
      return responderJson(res, 400, { error: 'El Content-Type debe ser application/json' });
    }
    const { estado, cuerpo } = cancelarReserva(unaReserva[1], await leerCuerpo(req), ahora());
    return responderJson(res, estado, cuerpo);
  }
  if (ruta.startsWith('/api/')) {
    return responderJson(res, 404, { error: 'Ruta no encontrada' });
  }
  if (req.method === 'GET') {
    return servirArchivo(res, ruta);
  }
  return responderJson(res, 405, { error: 'Método no permitido' });
}

// `ahora` devuelve la fecha y hora actuales; las pruebas lo reemplazan para fijar el reloj.
function crearApp({ ahora = () => new Date() } = {}) {
  return http.createServer((req, res) => {
    manejar(req, res, ahora).catch(() => responderJson(res, 500, { error: 'Error interno' }));
  });
}

module.exports = { crearApp, leerCuerpo, responderJson };
