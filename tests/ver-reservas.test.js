const test = require('node:test');
const assert = require('node:assert');
const { crearApp } = require('../src/app');
const { limpiarReservas } = require('../src/reservas');

// Reloj fijo de las pruebas: lunes 2026-12-21 10:00, hora de America/Guayaquil (UTC-5).
const AHORA = new Date('2026-12-21T10:00:00-05:00');

// Levanta la app en un puerto libre para cada archivo de pruebas, con el reloj fijo.
let servidor;
let base;
test.before(async () => {
  servidor = crearApp({ ahora: () => AHORA }).listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
test.after(() => servidor.close());
test.beforeEach(() => limpiarReservas());

const DATOS_VALIDOS = { nombre: 'Ana Prueba', correo: 'ana@ejemplo.com', asistentes: 4 };

async function reservar(salaId, fecha, horaInicio, horaFin) {
  const res = await fetch(`${base}/api/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...DATOS_VALIDOS, salaId, fecha, horaInicio, horaFin }),
  });
  assert.strictEqual(res.status, 201, 'la reserva previa debe crearse');
}

// Pide la ruta y comprueba el código HTTP y el cuerpo exacto.
async function comprobar(ruta, estado, cuerpo) {
  const res = await fetch(`${base}${ruta}`);
  assert.strictEqual(res.status, estado);
  assert.deepStrictEqual(await res.json(), cuerpo);
}

const ERROR_FECHA = { error: 'La fecha debe tener el formato AAAA-MM-DD' };

test('CA-01 responde solo las horas de esa sala y ese día, ordenadas por inicio', async () => {
  await reservar(1, '2026-12-23', '11:00', '12:00');
  await reservar(1, '2026-12-23', '09:00', '10:00');
  await reservar(1, '2026-12-24', '14:00', '15:00');
  await reservar(3, '2026-12-23', '15:00', '16:00');
  await comprobar('/api/salas/1/reservas?fecha=2026-12-23', 200, {
    salaId: 1,
    fecha: '2026-12-23',
    reservas: [
      { horaInicio: '09:00', horaFin: '10:00' },
      { horaInicio: '11:00', horaFin: '12:00' },
    ],
  });
});

test('CA-02 una sala sin reservas responde 200 con la lista vacía', async () => {
  await comprobar('/api/salas/1/reservas?fecha=2026-12-23', 200, { salaId: 1, fecha: '2026-12-23', reservas: [] });
});

test('CA-03 un sábado ya pasado responde 200 con la lista vacía', async () => {
  await comprobar('/api/salas/1/reservas?fecha=2026-12-19', 200, { salaId: 1, fecha: '2026-12-19', reservas: [] });
});

test('CA-04 sin fecha responde 400', async () => {
  await comprobar('/api/salas/1/reservas', 400, ERROR_FECHA);
});

test('CA-05 una sala que no existe responde 404', async () => {
  await comprobar('/api/salas/99/reservas?fecha=2026-12-23', 404, { error: 'La sala 99 no existe' });
});

test('CA-06 con fecha mal escrita y sala inexistente se informa la fecha (400)', async () => {
  await comprobar('/api/salas/99/reservas?fecha=23-12-2026', 400, ERROR_FECHA);
});
