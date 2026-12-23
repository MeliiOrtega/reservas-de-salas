const test = require('node:test');
const assert = require('node:assert');
const { crearApp } = require('../src/app');
const { limpiarReservas } = require('../src/reservas');

// Reloj fijo de las pruebas: lunes 2026-12-21 10:00, hora de America/Guayaquil (UTC-5).
const AHORA = new Date('2026-12-21T10:00:00-05:00');
// CA-06 adelanta el reloj cambiando esta variable; antes de cada prueba vuelve a AHORA.
let reloj = AHORA;

// Levanta la app en un puerto libre para cada archivo de pruebas, con el reloj controlado.
let servidor;
let base;
test.before(async () => {
  servidor = crearApp({ ahora: () => reloj }).listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
test.after(() => servidor.close());
test.beforeEach(() => {
  limpiarReservas();
  reloj = AHORA;
});

const DATOS_VALIDOS = { nombre: 'Ana Prueba', correo: 'ana@ejemplo.com', asistentes: 4 };

// Crea una reserva en la sala 1; como no hay reservas previas, recibe el id 1.
async function reservar(fecha, horaInicio, horaFin) {
  const res = await fetch(`${base}/api/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...DATOS_VALIDOS, salaId: 1, fecha, horaInicio, horaFin }),
  });
  assert.strictEqual(res.status, 201, 'la reserva previa debe crearse');
  assert.strictEqual((await res.json()).id, 1, 'la reserva previa debe recibir el id 1');
}

// La reserva 1 de la especificación.
const reserva1 = () => reservar('2026-12-22', '09:00', '10:00');

function cancelar(correo) {
  return fetch(`${base}/api/reservas/1`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo }),
  });
}

// Comprueba el código HTTP y el cuerpo exacto.
async function comprobar(res, estado, cuerpo) {
  assert.strictEqual(res.status, estado);
  assert.deepStrictEqual(await res.json(), cuerpo);
}

const verDia = () => fetch(`${base}/api/salas/1/reservas?fecha=2026-12-22`);

const ERROR_NO_HAY = { error: 'No hay una reserva 1 con ese correo' };

test('CA-01 cancelar con el correo en otras mayúsculas responde 200', async () => {
  await reserva1();
  await comprobar(await cancelar('Ana@Ejemplo.com'), 200, { mensaje: 'Reserva cancelada', id: 1 });
});

test('CA-02 después de cancelar, las horas quedan libres', async () => {
  await reserva1();
  await cancelar('ana@ejemplo.com');
  await comprobar(await verDia(), 200, { salaId: 1, fecha: '2026-12-22', reservas: [] });
});

test('CA-03 cancelar con otro correo responde 404', async () => {
  await reserva1();
  await comprobar(await cancelar('luis@ejemplo.com'), 404, ERROR_NO_HAY);
});

test('CA-04 un intento con otro correo no borra la reserva', async () => {
  await reserva1();
  await cancelar('luis@ejemplo.com');
  await comprobar(await verDia(), 200, {
    salaId: 1,
    fecha: '2026-12-22',
    reservas: [{ horaInicio: '09:00', horaFin: '10:00' }],
  });
});

test('CA-05 cancelar otra vez una reserva ya cancelada responde 404', async () => {
  await reserva1();
  await cancelar('ana@ejemplo.com');
  await comprobar(await cancelar('ana@ejemplo.com'), 404, ERROR_NO_HAY);
});

test('CA-06 cancelar una reserva que ya empezó responde 409', async () => {
  await reservar('2026-12-21', '10:30', '11:00');
  reloj = new Date('2026-12-21T10:30:00-05:00');
  await comprobar(await cancelar('ana@ejemplo.com'), 409, { error: 'No se puede cancelar una reserva que ya empezó' });
});
