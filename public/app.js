// La página: listar salas, ver las horas ocupadas, reservar y cancelar (docs/specs/004).
const SIN_CONEXION = 'No se pudo conectar con el servidor';

const $ = (id) => document.getElementById(id);

function crear(etiqueta, texto) {
  const nodo = document.createElement(etiqueta);
  nodo.textContent = texto;
  return nodo;
}

function crearOpcion(texto, valor) {
  const opcion = crear('option', texto);
  opcion.value = valor;
  return opcion;
}

// Hoy en America/Guayaquil, como AAAA-MM-DD, sin importar la zona del equipo.
function fechaDeHoy() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const valor = (tipo) => partes.find((parte) => parte.type === tipo).value;
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

// Las listas van en bloques de 30 min; se cuentan en minutos desde medianoche.
function llenarHoras(lista, desde, hasta) {
  for (let minutos = desde; minutos <= hasta; minutos += 30) {
    const hora = `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
    lista.appendChild(crearOpcion(hora, hora));
  }
}

// Llama a la API. Si no se puede conectar o la respuesta no es JSON, lanza un error.
async function pedir(ruta, metodo = 'GET', datos) {
  const opciones = { method: metodo };
  if (datos) {
    opciones.headers = { 'Content-Type': 'application/json' };
    opciones.body = JSON.stringify(datos);
  }
  const respuesta = await fetch(ruta, opciones);
  return { ok: respuesta.ok, cuerpo: await respuesta.json() };
}

function mostrarMensaje(id, texto, esError = false) {
  $(id).textContent = texto;
  $(id).className = esError ? 'error' : '';
}

// Solo se pinta la respuesta de la última consulta: una anterior puede llegar tarde.
let ultimaConsulta = 0;

async function verOcupadas() {
  const consulta = ++ultimaConsulta;
  const sala = $('sala').value;
  const lista = $('ocupadas');
  lista.replaceChildren();
  if (!sala) return;

  let lineas;
  try {
    const fecha = encodeURIComponent($('fecha').value);
    const { ok, cuerpo } = await pedir(`/api/salas/${sala}/reservas?fecha=${fecha}`);
    if (!ok) lineas = [cuerpo.error];
    else if (cuerpo.reservas.length === 0) lineas = ['Sin reservas ese día'];
    else lineas = cuerpo.reservas.map((r) => `${r.horaInicio} a ${r.horaFin}`);
  } catch {
    lineas = [SIN_CONEXION];
  }
  if (consulta !== ultimaConsulta) return;
  lista.replaceChildren(...lineas.map((linea) => crear('li', linea)));
}

async function reservar(evento) {
  evento.preventDefault();
  mostrarMensaje('mensaje-reservar', '');
  try {
    const { ok, cuerpo } = await pedir('/api/reservas', 'POST', {
      salaId: Number($('sala').value),
      fecha: $('fecha').value,
      horaInicio: $('horaInicio').value,
      horaFin: $('horaFin').value,
      nombre: $('nombre').value,
      correo: $('correo').value,
      asistentes: Number($('asistentes').value),
    });
    if (!ok) return mostrarMensaje('mensaje-reservar', cuerpo.error, true);
    mostrarMensaje('mensaje-reservar', `Reserva creada. Número ${cuerpo.id}: guárdalo para cancelar.`);
  } catch {
    return mostrarMensaje('mensaje-reservar', SIN_CONEXION, true);
  }
  await verOcupadas();
}

async function cancelar(evento) {
  evento.preventDefault();
  const id = $('reservaId').value.trim();
  if (!confirm(`¿Cancelar la reserva ${id}?`)) return;
  mostrarMensaje('mensaje-cancelar', '');
  try {
    const { ok, cuerpo } = await pedir(`/api/reservas/${encodeURIComponent(id)}`, 'DELETE', {
      correo: $('correoCancelar').value,
    });
    if (!ok) return mostrarMensaje('mensaje-cancelar', cuerpo.error, true);
    mostrarMensaje('mensaje-cancelar', cuerpo.mensaje);
  } catch {
    return mostrarMensaje('mensaje-cancelar', SIN_CONEXION, true);
  }
  await verOcupadas();
}

// Llena la tabla y la lista de salas; la primera queda elegida.
async function cargarSalas() {
  const tabla = $('salas');
  try {
    const { cuerpo: salas } = await pedir('/api/salas');
    tabla.replaceChildren();
    for (const sala of salas) {
      const fila = document.createElement('tr');
      fila.append(crear('td', sala.nombre), crear('td', sala.capacidad), crear('td', sala.piso));
      tabla.appendChild(fila);
      $('sala').appendChild(crearOpcion(sala.nombre, sala.id));
    }
  } catch {
    mostrarMensaje('mensaje', 'No se pudieron cargar las salas.', true);
  }
}

async function iniciar() {
  $('fecha').value = fechaDeHoy();
  llenarHoras($('horaInicio'), 8 * 60, 17 * 60 + 30);
  llenarHoras($('horaFin'), 8 * 60 + 30, 18 * 60);
  $('sala').addEventListener('change', verOcupadas);
  $('fecha').addEventListener('change', verOcupadas);
  $('form-reservar').addEventListener('submit', reservar);
  $('form-cancelar').addEventListener('submit', cancelar);
  await cargarSalas();
  await verOcupadas();
}

iniciar();
