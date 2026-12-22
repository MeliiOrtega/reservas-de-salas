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

function reservar(campos) {
  return fetch(`${base}/api/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...DATOS_VALIDOS, ...campos }),
  });
}

// Deja la sala 1 reservada el 2026-12-22 de 09:00 a 10:00.
async function reservaExistente() {
  const res = await reservar({ salaId: 1, fecha: '2026-12-22', horaInicio: '09:00', horaFin: '10:00' });
  assert.strictEqual(res.status, 201, 'la reserva previa debe crearse');
}

test('CA-01 una reserva que empieza donde termina otra se crea y responde 201', async () => {
  await reservaExistente();
  const res = await reservar({ salaId: 1, fecha: '2026-12-22', horaInicio: '10:00', horaFin: '11:00' });
  assert.strictEqual(res.status, 201);
  const cuerpo = await res.json();
  assert.strictEqual(typeof cuerpo.id, 'number');
  assert.deepStrictEqual(cuerpo, {
    mensaje: 'Reserva creada',
    id: cuerpo.id,
    salaId: 1,
    fecha: '2026-12-22',
    horaInicio: '10:00',
    horaFin: '11:00',
    nombre: 'Ana Prueba',
    correo: 'ana@ejemplo.com',
    asistentes: 4,
  });
});

test('CA-02 una reserva que se cruza con otra de la misma sala responde 409', async () => {
  await reservaExistente();
  const res = await reservar({ salaId: 1, fecha: '2026-12-22', horaInicio: '09:30', horaFin: '10:30' });
  assert.strictEqual(res.status, 409);
  assert.deepStrictEqual(await res.json(), { error: 'La sala ya está reservada de 09:00 a 10:00' });
});

test('CA-03 más asistentes que la capacidad de la sala responde 409', async () => {
  const res = await reservar({ salaId: 3, fecha: '2026-12-22', horaInicio: '09:00', horaFin: '10:00', asistentes: 5 });
  assert.strictEqual(res.status, 409);
  assert.deepStrictEqual(await res.json(), { error: 'La sala admite hasta 4 personas' });
});

test('CA-04 una reserva fuera del horario de 08:00 a 18:00 responde 400', async () => {
  const res = await reservar({ salaId: 1, fecha: '2026-12-22', horaInicio: '17:30', horaFin: '18:30' });
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(await res.json(), { error: 'La reserva debe estar entre 08:00 y 18:00' });
});

test('CA-05 una reserva que no empieza y termina en :00 o :30 responde 400', async () => {
  const res = await reservar({ salaId: 1, fecha: '2026-12-22', horaInicio: '09:00', horaFin: '09:45' });
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(await res.json(), { error: 'La reserva debe empezar y terminar en :00 o :30' });
});

test('CA-06 una reserva que empieza antes de ahora responde 400', async () => {
  const res = await reservar({ salaId: 1, fecha: '2026-12-21', horaInicio: '09:00', horaFin: '10:00' });
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(await res.json(), { error: 'No se puede reservar en el pasado' });
});
