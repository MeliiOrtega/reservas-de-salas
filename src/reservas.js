// Reservas en memoria: se pierden al reiniciar el servidor (no hay base de datos).
const { buscarSala } = require('./salas');

const reservas = [];
let siguienteId = 1;

// Las pruebas llaman a esto para empezar cada caso sin reservas.
function limpiarReservas() {
  reservas.length = 0;
  siguienteId = 1;
}

const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MINUTOS_DIA_INICIO = 8 * 60;
const MINUTOS_DIA_FIN = 18 * 60;
const DIAS_MAX = 30;

const aMinutos = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));
const error = (estado, mensaje) => ({ estado, cuerpo: { error: mensaje } });

function fechaValida(fecha) {
  if (typeof fecha !== 'string' || !FECHA.test(fecha)) return false;
  const d = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === fecha;
}

// Valida y crea una reserva. Devuelve { estado, cuerpo }. `ahora` es un Date.
// Orden de errores: campos → sala → fecha/horario/duración/anticipación → capacidad → cruce.
function crearReserva(datos, ahora) {
  if (datos === null || typeof datos !== 'object' || Array.isArray(datos)) {
    return error(400, 'El cuerpo debe ser un JSON válido');
  }
  const { salaId, fecha, horaInicio, horaFin, nombre, correo, asistentes } = datos;

  if (!Number.isInteger(salaId)) return error(400, 'La sala es obligatoria');
  if (!fechaValida(fecha)) return error(400, 'La fecha debe tener el formato AAAA-MM-DD');
  if (typeof horaInicio !== 'string' || !HORA.test(horaInicio)) return error(400, 'La hora de inicio debe tener el formato HH:MM');
  if (typeof horaFin !== 'string' || !HORA.test(horaFin)) return error(400, 'La hora de fin debe tener el formato HH:MM');
  if (typeof nombre !== 'string' || nombre.trim() === '') return error(400, 'El nombre es obligatorio');
  if (typeof correo !== 'string' || !CORREO.test(correo)) return error(400, 'El correo no es válido');
  if (!Number.isInteger(asistentes) || asistentes < 1) return error(400, 'Los asistentes deben ser un número entero de 1 o más');

  const sala = buscarSala(salaId);
  if (!sala) return error(404, `La sala ${salaId} no existe`);

  const inicio = aMinutos(horaInicio);
  const fin = aMinutos(horaFin);
  const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  if (dia === 0 || dia === 6) return error(400, 'Solo se puede reservar de lunes a viernes');
  if (inicio < MINUTOS_DIA_INICIO || fin > MINUTOS_DIA_FIN) return error(400, 'La reserva debe estar entre 08:00 y 18:00');
  if (inicio % 30 !== 0 || fin % 30 !== 0) return error(400, 'La reserva debe empezar y terminar en :00 o :30');
  if (fin - inicio < 30 || fin - inicio > 240) return error(400, 'La reserva debe durar entre 30 minutos y 4 horas');

  // Hora local de America/Guayaquil (UTC-5).
  const momentoInicio = new Date(`${fecha}T${horaInicio}:00-05:00`);
  if (momentoInicio <= ahora) return error(400, 'No se puede reservar en el pasado');
  if (momentoInicio > new Date(ahora.getTime() + DIAS_MAX * 24 * 60 * 60 * 1000)) {
    return error(400, `Solo se puede reservar hasta ${DIAS_MAX} días adelante`);
  }

  if (asistentes > sala.capacidad) return error(409, `La sala admite hasta ${sala.capacidad} personas`);

  const cruce = reservas.find(
    (r) => r.salaId === salaId && r.fecha === fecha && inicio < aMinutos(r.horaFin) && aMinutos(r.horaInicio) < fin
  );
  if (cruce) return error(409, `La sala ya está reservada de ${cruce.horaInicio} a ${cruce.horaFin}`);

  const reserva = { id: siguienteId++, salaId, fecha, horaInicio, horaFin, nombre, correo, asistentes };
  reservas.push(reserva);
  return { estado: 201, cuerpo: { mensaje: 'Reserva creada', ...reserva } };
}

// Horas ocupadas de una sala en un día, sin datos de quién reservó. `idSala` es el texto de la ruta.
// Orden de errores: fecha → sala.
function verReservas(idSala, fecha) {
  if (!fechaValida(fecha)) return error(400, 'La fecha debe tener el formato AAAA-MM-DD');
  const sala = /^\d+$/.test(idSala) ? buscarSala(idSala) : null;
  if (!sala) return error(404, `La sala ${idSala} no existe`);

  const ocupadas = reservas
    .filter((r) => r.salaId === sala.id && r.fecha === fecha)
    .map(({ horaInicio, horaFin }) => ({ horaInicio, horaFin }))
    .sort((a, b) => aMinutos(a.horaInicio) - aMinutos(b.horaInicio));
  return { estado: 200, cuerpo: { salaId: sala.id, fecha, reservas: ocupadas } };
}

module.exports = { reservas, limpiarReservas, crearReserva, verReservas };
