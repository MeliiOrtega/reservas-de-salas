// Función 4: la página (docs/specs/004-pagina-para-reservar.md).
// Carga public/app.js con node:vm y un document, fetch, confirm y reloj simulados.
//
// Lo que admite el DOM simulado:
// - document.getElementById (solo los ids de la especificación, más `salas` y `mensaje`; otro id da null),
//   querySelector/querySelectorAll (solo `#id` o una etiqueta), createElement, createTextNode,
//   createDocumentFragment, new Option(texto, valor).
// - appendChild, append, prepend, replaceChildren, removeChild, remove, add (select), innerHTML = '' (solo vaciar),
//   textContent, innerText, value, selected, selectedIndex, options, set/getAttribute, className, classList.
// - addEventListener y onsubmit/onchange/oninput, con burbujeo hasta document; preventDefault.
// - form.elements.<id>, form.<id>, new FormData(form) (usa el id como `name`: index.html debe repetirlo en `name`).
// El envío se simula con el evento `submit` del formulario (no con `click` en un botón).
// No se lee index.html: los campos existen aquí con los ids de la especificación.

process.env.TZ = 'UTC'; // Fija la zona de la máquina: la página debe calcular la de Guayaquil.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SALAS = require('../data/salas.json').filter((sala) => sala.id === 1 || sala.id === 3);
const RELOJ = '2026-12-21T10:00:00-05:00';

// ---------- DOM simulado ----------

class Nodo {
  constructor(tag, id = '') {
    this.tagName = tag.toUpperCase();
    this.nodeName = this.tagName;
    this.id = id;
    this.name = id;
    this.childNodes = [];
    this.parentNode = null;
    this.atributos = {};
    this.oyentes = {};
    this.texto = '';
    this.valor = null;
    this.elegida = null; // select: opción elegida
    this.ninguna = false; // select: se asignó un valor que no está
    this.className = '';
    this.dataset = {};
    this.style = {};
  }

  get children() { return this.childNodes.filter((n) => n.tagName !== '#TEXT'); }
  get parentElement() { return this.parentNode; }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get childElementCount() { return this.children.length; }

  get textContent() {
    return this.childNodes.length ? this.childNodes.map((n) => n.textContent).join('') : this.texto;
  }
  set textContent(valor) {
    this.replaceChildren();
    this.texto = valor === null ? '' : String(valor);
  }
  get innerText() { return this.textContent; }
  set innerText(valor) { this.textContent = valor; }
  get innerHTML() {
    return this.textContent;
  }
  set innerHTML(valor) {
    if (valor !== '') throw new Error("El DOM simulado solo admite innerHTML = '' (para escribir, textContent o createElement)");
    this.textContent = '';
  }

  appendChild(nodo) {
    if (nodo.tagName === '#FRAGMENT') {
      for (const hijo of [...nodo.childNodes]) this.appendChild(hijo);
      return nodo;
    }
    nodo.remove();
    if (!this.childNodes.length && this.texto) {
      const previo = new Nodo('#text');
      previo.texto = this.texto;
      previo.parentNode = this;
      this.childNodes.push(previo);
      this.texto = '';
    }
    nodo.parentNode = this;
    this.childNodes.push(nodo);
    return nodo;
  }
  append(...nodos) {
    for (const n of nodos) this.appendChild(n instanceof Nodo ? n : textoSuelto(n));
  }
  prepend(...nodos) {
    const antes = [...this.childNodes];
    this.append(...nodos, ...antes);
  }
  add(opcion) { this.appendChild(opcion); }
  removeChild(nodo) {
    this.childNodes = this.childNodes.filter((n) => n !== nodo);
    nodo.parentNode = null;
    return nodo;
  }
  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }
  replaceChildren(...nodos) {
    for (const hijo of [...this.childNodes]) this.removeChild(hijo);
    this.texto = '';
    this.elegida = null;
    this.ninguna = false;
    this.append(...nodos);
  }

  get options() { return this.children.filter((n) => n.tagName === 'OPTION'); }
  get opcionElegida() {
    if (this.options.includes(this.elegida)) return this.elegida;
    return this.ninguna ? null : this.options[0] || null;
  }
  get selectedIndex() { return this.options.indexOf(this.opcionElegida); }
  set selectedIndex(i) {
    this.elegida = this.options[i] || null;
    this.ninguna = !this.elegida;
  }
  get selected() { return this.parentNode?.opcionElegida === this; }
  set selected(si) {
    if (si && this.parentNode) this.parentNode.selectedIndex = this.parentNode.options.indexOf(this);
  }

  get value() {
    if (this.tagName === 'SELECT') return this.opcionElegida ? this.opcionElegida.value : '';
    if (this.tagName === 'OPTION') return this.valor ?? this.textContent;
    return this.valor ?? '';
  }
  set value(valor) {
    if (this.tagName === 'SELECT') this.selectedIndex = this.options.findIndex((o) => o.value === String(valor));
    else this.valor = String(valor);
  }
  get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); }

  setAttribute(nombre, valor) {
    this.atributos[nombre] = String(valor);
    if (nombre === 'value') this.value = valor;
    if (nombre === 'class') this.className = String(valor);
    if (nombre === 'id' || nombre === 'name') this[nombre] = String(valor);
  }
  getAttribute(nombre) { return this.atributos[nombre] ?? null; }
  removeAttribute(nombre) { delete this.atributos[nombre]; }

  get classList() {
    const clases = () => this.className.split(/\s+/).filter(Boolean);
    const poner = (lista) => { this.className = [...new Set(lista)].join(' '); };
    return {
      add: (...c) => poner([...clases(), ...c]),
      remove: (...c) => poner(clases().filter((x) => !c.includes(x))),
      contains: (c) => clases().includes(c),
      toggle: (c, si = !clases().includes(c)) => poner(si ? [...clases(), c] : clases().filter((x) => x !== c)),
    };
  }

  descendientes() { return this.children.flatMap((n) => [n, ...n.descendientes()]); }
  querySelectorAll(selector) {
    if (/^#[\w-]+$/.test(selector)) return this.descendientes().filter((n) => n.id === selector.slice(1));
    if (/^[a-z]+$/i.test(selector)) return this.descendientes().filter((n) => n.tagName === selector.toUpperCase());
    throw new Error(`El DOM simulado no admite el selector "${selector}" (solo #id o una etiqueta)`);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }

  get elements() {
    const campos = this.descendientes().filter((n) => ['INPUT', 'SELECT'].includes(n.tagName));
    for (const campo of [...campos]) campos[campo.id] = campo;
    campos.namedItem = (nombre) => campos[nombre] || null;
    return campos;
  }
  reset() {
    for (const campo of this.elements) {
      campo.valor = null;
      campo.elegida = null;
      campo.ninguna = false;
    }
  }

  addEventListener(tipo, oyente) { (this.oyentes[tipo] ||= []).push(oyente); }
  removeEventListener(tipo, oyente) { this.oyentes[tipo] = (this.oyentes[tipo] || []).filter((o) => o !== oyente); }
}

function textoSuelto(texto) {
  const nodo = new Nodo('#text');
  nodo.texto = String(texto);
  return nodo;
}

function disparar(destino, tipo) {
  const evento = {
    type: tipo,
    target: destino,
    currentTarget: null,
    defaultPrevented: false,
    detenido: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() { this.detenido = true; },
  };
  for (let nodo = destino; nodo && !evento.detenido; nodo = nodo.parentNode) {
    evento.currentTarget = nodo;
    const directo = nodo[`on${tipo}`];
    if (directo && directo.call(nodo, evento) === false) evento.preventDefault();
    for (const oyente of nodo.oyentes[tipo] || []) {
      if (typeof oyente === 'function') oyente.call(nodo, evento);
      else oyente.handleEvent(evento);
    }
  }
  return evento;
}

function crearDocumento() {
  const document = new Nodo('#document');
  const body = document.appendChild(new Nodo('body'));
  const crear = (padre, tag, id) => {
    const nodo = padre.appendChild(new Nodo(tag, id));
    if (padre.tagName === 'FORM') padre[id] = nodo;
    return nodo;
  };
  crear(body, 'tbody', 'salas');
  crear(body, 'p', 'mensaje');
  const reservar = crear(body, 'form', 'form-reservar');
  for (const id of ['sala', 'horaInicio', 'horaFin']) crear(reservar, 'select', id);
  for (const id of ['fecha', 'nombre', 'correo', 'asistentes']) crear(reservar, 'input', id);
  crear(body, 'p', 'mensaje-reservar');
  crear(body, 'ul', 'ocupadas');
  const cancelar = crear(body, 'form', 'form-cancelar');
  for (const id of ['reservaId', 'correoCancelar']) crear(cancelar, 'input', id);
  crear(body, 'p', 'mensaje-cancelar');

  document.body = body;
  document.readyState = 'complete';
  document.getElementById = (id) => document.descendientes().find((n) => n.id === id) || null;
  document.createElement = (tag) => new Nodo(tag);
  document.createTextNode = textoSuelto;
  document.createDocumentFragment = () => new Nodo('#fragment');
  return document;
}

// ---------- Reloj, fetch y carga de la página ----------

function crearReloj(instante) {
  const fijo = Date.parse(instante);
  function Reloj(...args) {
    if (!new.target) return new Date(fijo).toString();
    return Reflect.construct(Date, args.length ? args : [fijo], new.target);
  }
  Reloj.prototype = Date.prototype;
  Object.setPrototypeOf(Reloj, Date); // hereda parse y UTC
  Reloj.now = () => fijo;

  // Intl.DateTimeFormat().format() sin argumento también debe usar el reloj simulado.
  function Formato(...args) {
    const real = new Intl.DateTimeFormat(...args);
    return {
      format: (fecha = fijo) => real.format(fecha),
      formatToParts: (fecha = fijo) => real.formatToParts(fecha),
      resolvedOptions: () => real.resolvedOptions(),
    };
  }
  const intl = Object.create(Intl, { DateTimeFormat: { value: Formato } });
  return { Date: Reloj, Intl: intl };
}

// Deja que terminen las promesas pendientes de la página.
async function esperar() {
  for (let i = 0; i < 30; i++) await new Promise((listo) => setImmediate(listo));
}

// `respuestas` usa claves "MÉTODO /ruta?consulta" y valores [estado, cuerpo].
async function abrirPagina({ reloj = RELOJ, respuestas = {}, aceptaConfirmar = true } = {}) {
  const peticiones = [];
  const confirmaciones = [];
  const document = crearDocumento();

  async function fetch(url, opciones = {}) {
    const { pathname, search } = new URL(url, 'http://localhost/');
    const metodo = (opciones.method || 'GET').toUpperCase();
    const ruta = pathname + search;
    peticiones.push({ metodo, ruta, cabeceras: new Headers(opciones.headers), cuerpo: opciones.body });

    let respuesta = respuestas[`${metodo} ${ruta}`];
    if (!respuesta && metodo === 'GET' && pathname === '/api/salas') respuesta = [200, SALAS];
    const ocupadas = pathname.match(/^\/api\/salas\/(\d+)\/reservas$/);
    if (!respuesta && metodo === 'GET' && ocupadas) {
      const fecha = new URLSearchParams(search).get('fecha');
      respuesta = [200, { salaId: Number(ocupadas[1]), fecha, reservas: [] }];
    }
    const [estado, cuerpo] = respuesta || [404, { error: 'Ruta no encontrada' }];
    return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });
  }

  function FormData(form) {
    const datos = new URLSearchParams();
    for (const campo of form ? form.elements : []) datos.append(campo.name, campo.value);
    return datos;
  }

  function Option(texto = '', valor, porDefecto = false, elegida = false) {
    const opcion = new Nodo('option');
    opcion.textContent = texto;
    if (valor !== undefined) opcion.value = valor;
    opcion.elegidaAlCrear = porDefecto || elegida;
    return opcion;
  }

  const contexto = {
    document,
    fetch,
    confirm: (texto) => {
      confirmaciones.push(texto);
      return aceptaConfirmar;
    },
    ...crearReloj(reloj),
    FormData,
    Option,
    Headers,
    URL,
    URLSearchParams,
    AbortController,
    console,
    setTimeout,
    clearTimeout,
    queueMicrotask,
  };
  contexto.window = contexto;
  const oyentesVentana = new Nodo('window');
  contexto.addEventListener = oyentesVentana.addEventListener.bind(oyentesVentana);

  const codigo = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  vm.runInNewContext(codigo, contexto, { filename: 'public/app.js' });
  disparar(document, 'DOMContentLoaded');
  disparar(oyentesVentana, 'load');
  if (typeof contexto.onload === 'function') contexto.onload();
  await esperar();

  const $ = (id) => document.getElementById(id);
  const texto = (id) => $(id).textContent.trim();

  // Escribe o elige un valor, como la persona: asigna y avisa con input y change.
  async function escribir(id, valor) {
    const campo = $(id);
    // Las listas de horas pueden venir escritas en index.html, que aquí no se lee.
    if (campo.tagName === 'SELECT' && !campo.options.some((o) => o.value === valor)) {
      campo.appendChild(Option(valor, valor));
    }
    campo.value = valor;
    disparar(campo, 'input');
    disparar(campo, 'change');
    await esperar();
  }

  // La sala se elige por su nombre, como la ve la persona.
  async function elegirSala(nombre) {
    const lista = $('sala');
    const opcion = lista.options.find((o) => o.textContent.trim() === nombre);
    assert.ok(opcion, `la lista \`sala\` no tiene la opción "${nombre}"`);
    opcion.selected = true;
    disparar(lista, 'input');
    disparar(lista, 'change');
    await esperar();
  }

  async function enviar(id) {
    const evento = disparar($(id), 'submit');
    await esperar();
    return evento;
  }

  const de = (metodo) => peticiones.filter((p) => p.metodo === metodo);
  return { $, texto, escribir, elegirSala, enviar, de, peticiones, confirmaciones };
}

async function enviarReservaDeAna(pagina) {
  await pagina.elegirSala('Sala Andes');
  await pagina.escribir('fecha', '2026-12-22');
  await pagina.escribir('horaInicio', '10:00');
  await pagina.escribir('horaFin', '11:00');
  await pagina.escribir('nombre', 'Ana Prueba');
  await pagina.escribir('correo', 'ana@ejemplo.com');
  await pagina.escribir('asistentes', '4');
  return pagina.enviar('form-reservar');
}

async function enviarCancelacion(pagina) {
  await pagina.escribir('reservaId', '1');
  await pagina.escribir('correoCancelar', 'ana@ejemplo.com');
  return pagina.enviar('form-cancelar');
}

const sinRecargar = (evento, formulario) =>
  assert.ok(evento.defaultPrevented, `el envío de ${formulario} debe llamar a preventDefault (si no, la página se recarga)`);

const tipoDe = (peticion) => (peticion.cabeceras.get('content-type') || '').split(';')[0].trim();

// ---------- Criterios ----------

test('CA-01 al abrir, la fecha es la de hoy en Guayaquil y se ve que no hay reservas', async () => {
  const pagina = await abrirPagina({
    reloj: '2026-12-22T02:00:00Z',
    respuestas: { 'GET /api/salas/1/reservas?fecha=2026-12-21': [200, { salaId: 1, fecha: '2026-12-21', reservas: [] }] },
  });

  assert.strictEqual(pagina.$('fecha').value, '2026-12-21', 'el campo `fecha` debe traer el día de hoy en Guayaquil');
  assert.ok(
    pagina.peticiones.some((p) => p.metodo === 'GET' && p.ruta === '/api/salas/1/reservas?fecha=2026-12-21'),
    'al abrir se deben consultar las ocupadas de la sala 1 en esa fecha'
  );
  assert.strictEqual(pagina.texto('ocupadas'), 'Sin reservas ese día');
});

test('CA-02 al elegir sala y fecha se ven las dos horas ocupadas', async () => {
  const pagina = await abrirPagina({
    respuestas: {
      'GET /api/salas/3/reservas?fecha=2026-12-23': [200, {
        salaId: 3,
        fecha: '2026-12-23',
        reservas: [{ horaInicio: '09:00', horaFin: '10:00' }, { horaInicio: '11:00', horaFin: '12:00' }],
      }],
    },
  });

  await pagina.elegirSala('Sala Caribe');
  await pagina.escribir('fecha', '2026-12-23');

  assert.deepStrictEqual(
    pagina.$('ocupadas').children.map((n) => n.textContent.trim()),
    ['09:00 a 10:00', '11:00 a 12:00']
  );
});

test('CA-03 reservar envía un solo POST y muestra el número de la reserva', async () => {
  const pagina = await abrirPagina({
    respuestas: { 'POST /api/reservas': [201, { mensaje: 'Reserva creada', id: 1 }] },
  });

  const evento = await enviarReservaDeAna(pagina);

  const posts = pagina.de('POST');
  assert.strictEqual(posts.length, 1, 'debe hacerse un solo POST');
  assert.strictEqual(posts[0].ruta, '/api/reservas');
  assert.strictEqual(tipoDe(posts[0]), 'application/json');
  assert.deepStrictEqual(JSON.parse(posts[0].cuerpo), {
    salaId: 1,
    fecha: '2026-12-22',
    horaInicio: '10:00',
    horaFin: '11:00',
    nombre: 'Ana Prueba',
    correo: 'ana@ejemplo.com',
    asistentes: 4,
  });
  assert.strictEqual(pagina.texto('mensaje-reservar'), 'Reserva creada. Número 1: guárdalo para cancelar.');
  sinRecargar(evento, 'form-reservar');
});

test('CA-04 si la API rechaza la reserva se muestra su mensaje de error', async () => {
  const pagina = await abrirPagina({
    respuestas: { 'POST /api/reservas': [409, { error: 'La sala ya está reservada de 09:00 a 10:00' }] },
  });

  const evento = await enviarReservaDeAna(pagina);

  assert.strictEqual(pagina.texto('mensaje-reservar'), 'La sala ya está reservada de 09:00 a 10:00');
  sinRecargar(evento, 'form-reservar');
});

test('CA-05 cancelar con confirmación aceptada envía un solo DELETE y muestra el mensaje', async () => {
  const pagina = await abrirPagina({
    respuestas: { 'DELETE /api/reservas/1': [200, { mensaje: 'Reserva cancelada', id: 1 }] },
  });

  const evento = await enviarCancelacion(pagina);

  assert.deepStrictEqual(pagina.confirmaciones, ['¿Cancelar la reserva 1?'], 'debe pedirse la confirmación una vez');
  const borrados = pagina.de('DELETE');
  assert.strictEqual(borrados.length, 1, 'debe hacerse un solo DELETE');
  assert.strictEqual(borrados[0].ruta, '/api/reservas/1');
  assert.strictEqual(tipoDe(borrados[0]), 'application/json');
  assert.deepStrictEqual(JSON.parse(borrados[0].cuerpo), { correo: 'ana@ejemplo.com' });
  assert.strictEqual(pagina.texto('mensaje-cancelar'), 'Reserva cancelada');
  sinRecargar(evento, 'form-cancelar');
});

test('CA-06 si no se acepta la confirmación no se envía ningún DELETE', async () => {
  const pagina = await abrirPagina({ aceptaConfirmar: false });

  const evento = await enviarCancelacion(pagina);

  // Sin esta comprobación el criterio pasaría con una página que ignora el formulario.
  assert.deepStrictEqual(pagina.confirmaciones, ['¿Cancelar la reserva 1?'], 'debe pedirse la confirmación una vez');
  assert.strictEqual(pagina.de('DELETE').length, 0, 'no debe enviarse ningún DELETE');
  sinRecargar(evento, 'form-cancelar');
});
