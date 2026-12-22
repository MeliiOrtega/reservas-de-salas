const test = require('node:test');
const assert = require('node:assert');
const { crearApp } = require('../src/app');
const { reservas, limpiarReservas } = require('../src/reservas');

// Reloj fijo: lunes 2026-12-21 10:00, hora de America/Guayaquil (UTC-5).
const AHORA = new Date('2026-12-21T10:00:00-05:00');

let servidor;
let base;
test.before(async () => {
  servidor = crearApp({ ahora: () => AHORA }).listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
test.after(() => servidor.close());
test.beforeEach(() => limpiarReservas());

const RESERVA = {
  salaId: 1,
  fecha: '2026-12-22',
  horaInicio: '10:00',
  horaFin: '11:00',
  nombre: 'Ana Prueba',
  correo: 'ana@ejemplo.com',
  asistentes: 4,
};

function enviar(tipo, datos = RESERVA) {
  return fetch(`${base}/api/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': tipo },
    body: JSON.stringify(datos),
  });
}

test('un POST con un cuerpo de más de 10 KB responde 400 y no crea la reserva', async () => {
  const res = await enviar('application/json', { ...RESERVA, nombre: 'a'.repeat(20000) });
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(await res.json(), { error: 'El cuerpo debe ser un JSON válido' });
  assert.strictEqual(reservas.length, 0);
});

test('un POST con Content-Type text/plain responde 400 y no crea la reserva', async () => {
  const res = await enviar('text/plain');
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(await res.json(), { error: 'El Content-Type debe ser application/json' });
  assert.strictEqual(reservas.length, 0);
});

test('un POST con Content-Type application/json y charset se acepta', async () => {
  const res = await enviar('application/json; charset=utf-8');
  assert.strictEqual(res.status, 201);
});
