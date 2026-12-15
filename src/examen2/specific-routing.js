import { numberToIp, parsePrefix } from '../engine.js';

const source = 'Práctica 4, pp. 4–8 y 14–16 (§§3 y 5.2). REDES2627-P4S2, diapositivas 3–8. Ejemplo de tabla de encaminamiento de P4S2, diapositivas 1–3.';
const type = 'Tablas de encaminamiento';
const routers = ['R1', 'R2', 'R3'];
const defaultPrefix = '0.0.0.0/0';

function lan(block, [name, router, octet, length = 24, base = 0]) {
  return {
    name: `LAN ${name}`,
    prefix: `${block}.${octet}.${base}/${length}`,
    host: `${block}.${octet}.${base + 20}`,
    interfaces: [{ router, port: `lan${name}`, address: `${block}.${octet}.${base + 1}` }],
  };
}

function pointToPoint(block, [left, right, base]) {
  return {
    name: `PPP ${left}–${right}`,
    prefix: `${block}.252.${base}/30`,
    interfaces: [
      { router: left, port: `p${left[1]}${right[1]}`, address: `${block}.252.${base + 1}` },
      { router: right, port: `p${right[1]}${left[1]}`, address: `${block}.252.${base + 2}` },
    ],
  };
}

function localPrefix(block, value) {
  if (value === 'default') return defaultPrefix;
  const [thirdAndFourth, length] = String(value).split('/');
  return `${block}.${thirdAndFourth.includes('.') ? thirdAndFourth : `${thirdAndFourth}.0`}/${length ?? 24}`;
}

function routeRows(router, links, block, remoteEntries) {
  const direct = links.flatMap(link => link.interfaces.filter(port => port.router === router).map(port => ({
    prefix: link.prefix, gateway: port.address, port: port.port, link: link.name,
  })));
  const remote = remoteEntries.map(([destination, neighbor]) => {
    const link = links.find(link => !link.host && [router, neighbor].every(name => link.interfaces.some(port => port.router === name)));
    const outgoing = link.interfaces.find(port => port.router === router);
    return { prefix: localPrefix(block, destination), gateway: link.interfaces.find(port => port.router === neighbor).address, port: outgoing.port, link: link.name, neighbor };
  });
  return [...direct, ...remote];
}

function prefixField(label, route) {
  const [destination, length] = route.prefix.split('/');
  const hostBits = 32 - parsePrefix(length);
  const mask = numberToIp(2 ** 32 - 2 ** hostBits);
  return {
    label,
    answers: [route.prefix, `${destination} /${length}`, `${destination} / ${length}`, `${destination}/${mask}`, `${destination} ${mask}`, `${destination} / ${mask}`],
    feedback: route.neighbor
      ? `${route.prefix} se alcanza por ${route.port} hacia ${route.neighbor}. Su máscara decimal es ${mask}.`
      : `${route.link} se alcanza directamente por ${route.port}. La fila usa la dirección de red ${destination} y la máscara ${mask}.`,
  };
}

function gatewayField(label, route) {
  return {
    label,
    answers: [route.gateway],
    feedback: route.neighbor
      ? `La IP de ${route.neighbor} en el enlace ${route.link} es ${route.gateway}. Es el vecino inmediato por ${route.port}.`
      : `El formato de la práctica anota la IP propia ${route.gateway}, de la interfaz ${route.port}, al ser una red conectada directamente.`,
  };
}

function pathField(from, to, path) {
  return {
    label: `Recorrido ${from.host} → ${to.host} (solo routers, en orden)`,
    answers: [path.join(' → '), path.join('→'), path.join('->'), path.join(' -> '), path.join(', '), path.join(','), path.join(' ')],
    feedback: `El primer router es la puerta de ${from.name}. Cada salto consulta el destino ${to.host}; ${path.at(-1)} entrega en ${to.name}.`,
  };
}

function buildRoutingExercise({ number, block, title, difficulty, lans, pointLinks, remotes, route, rules, hint, extraFields = [], extraSolution = '', allowDefault = false, fault, probe }) {
  const localNetworks = lans.map(spec => lan(block, spec));
  const links = [...localNetworks, ...pointLinks.map(spec => pointToPoint(block, spec))];
  const names = routers.filter(router => Object.hasOwn(remotes, router));
  const [startName, endName, ...path] = route;
  const from = localNetworks.find(link => link.name === `LAN ${startName}`);
  const to = localNetworks.find(link => link.name === `LAN ${endName}`);
  const tables = Object.fromEntries(names.map(router => [router, routeRows(router, links, block, remotes[router])]));
  const fields = [];
  const answerTables = names.map(router => ({
    title: `Tabla de ${router}`,
    headers: ['Destino/máscara', 'Puerta de enlace'],
    rows: tables[router].map((row, index) => {
      const offset = fields.length;
      fields.push(prefixField(`${router} · Fila ${index + 1} · Destino/máscara`, row));
      fields.push(gatewayField(`${router} · Fila ${index + 1} · Puerta de enlace`, row));
      return [offset, offset + 1];
    }),
  }));
  fields.push(pathField(from, to, path), ...extraFields);
  const defaultRule = allowDefault ? 'Solo R2 y R3 pueden usar /0 y deben aprovecharla para respetar sus límites.' : 'No uses la ruta por defecto /0.';
  const tableLimit = names.map(router => `${router}: ${tables[router].length}`).join(', ');
  const routes = names.map(router => `${router}\n${tables[router].map(row => `${row.prefix} → ${row.gateway} por ${row.port}${row.neighbor ? ` hacia ${row.neighbor}` : ' (directa)'}`).join('\n')}`).join('\n\n');
  return {
    id: `E2-S6-${String(number).padStart(3, '0')}`,
    topic: 'p4-2',
    type,
    title,
    difficulty,
    prompt: `Completa las tablas para que todos los hosts de las LAN mostradas puedan comunicarse entre sí. No se piden rutas a las interfaces de los enlaces remotos. Límites de filas: ${tableLimit}. ${defaultRule}\n${rules}\nPara numerar las filas, empieza por las redes directamente conectadas en el orden de la tabla de interfaces. Continúa con las filas remotas ordenadas por destino e indica /0 al final si procede. Usa la IP propia para una fila directa y la IP del vecino inmediato para una fila remota. Escribe cada destino en CIDR o junto a su máscara decimal.\nTraza también la ida de ${from.host} (${from.name}) a ${to.host} (${to.name}) una vez completadas las tablas. Cada host tiene como puerta su router local.`,
    hint,
    source,
    context: {
      headers: ['Red o enlace', 'Router', 'Interfaz', 'IPv4 de interfaz', 'Longitud de prefijo'],
      rows: links.flatMap(link => link.interfaces.map(port => [link.name, port.router, port.port, port.address, link.prefix.split('/')[1]])),
    },
    diagram: {
      type: 'header',
      title: 'Topología didáctica por enlaces',
      items: links.map(link => ({ label: link.name, detail: link.interfaces.map(port => `${port.router}/${port.port}`).join(' ↔ ') })),
    },
    answerTables,
    fields,
    solution: `1. Obtén cada red directa aplicando la máscara indicada a la IP de su interfaz. Las interfaces de un mismo enlace PPP comparten subred.\n2. Para las LAN remotas, usa solo un vecino alcanzable por un enlace directo, con los resúmenes o excepciones indicados cuando proceda.\n\n${routes}\n\n3. Ida de ${from.host} a ${to.host}: ${path.join(' → ')}. Entrega ${path.at(-1)} en ${to.name}. Vuelta: ${[...path].reverse().join(' → ')}. Cada router conserva la IP del destino final al encaminar.${extraSolution ? `\n\n${extraSolution}` : ''}`,
    // Declaración de referencia para simular los recorridos y contrastar las celdas del ejercicio.
    routingModel: { allowDefault, path: { from: from.host, to: to.host, expected: path }, fault, probe },
  };
}

const exercises = [
  buildRoutingExercise({
    number: 1, block: '10.101', title: 'Dos routers y dos redes', difficulty: 'facil',
    lans: [['A', 'R1', 3], ['B', 'R2', 8]], pointLinks: [['R1', 'R2', 16]],
    remotes: { R1: [[8, 'R2']], R2: [[3, 'R1']] }, route: ['A', 'B', 'R1', 'R2'],
    rules: 'Conserva una fila por LAN remota.',
    hint: 'Cada router tiene una LAN y un enlace directo. La tercera fila va hacia la otra LAN a través del vecino por PPP.',
  }),
  buildRoutingExercise({
    number: 2, block: '10.112', title: 'Dos LAN con máscaras distintas', difficulty: 'facil',
    lans: [['A', 'R1', 5, 25, 128], ['B', 'R2', 6, 26, 64]], pointLinks: [['R1', 'R2', 44]],
    remotes: { R1: [['6.64/26', 'R2']], R2: [['5.128/25', 'R1']] }, route: ['B', 'A', 'R2', 'R1'],
    rules: 'Conserva una fila por LAN remota. Indica también la interfaz de salida de R2 para el destino 10.112.5.148.',
    hint: 'Los bloques de /25 avanzan de 128 en 128, los de /26 de 64 en 64 y los de /30 de cuatro en cuatro.',
    extraFields: [{ label: 'Interfaz de salida de R2 hacia 10.112.5.148', answers: ['p21'], feedback: 'El siguiente salto de R2 es 10.112.252.45, que está en el enlace de p21 con R1.' }],
    extraSolution: 'En R2, 10.112.5.148 cae en 10.112.5.128–10.112.5.255. La ruta /25 sale por p21. En R1, el destino ya está en la LAN A directamente conectada.',
    probe: { kind: 'port', start: 'R2', destination: '10.112.5.148', expected: 'p21' },
  }),
  buildRoutingExercise({
    number: 3, block: '10.123', title: 'Dos LAN remotas consecutivas', difficulty: 'facil',
    lans: [['A', 'R1', 12], ['B', 'R2', 22], ['C', 'R2', 23]], pointLinks: [['R1', 'R2', 72]],
    remotes: { R1: [['22/23', 'R2']], R2: [[12, 'R1']] }, route: ['A', 'C', 'R1', 'R2'],
    rules: 'El resumen de R1 debe incluir exactamente las dos LAN remotas.',
    hint: 'Los terceros octetos 22 y 23 forman un par alineado que comparte los 23 primeros bits.',
    extraSolution: 'El /23 comienza en 22, un número par, y termina en 23. Tanto 10.123.22.20 como 10.123.23.20 salen de R1 por p12. R2 distingue las dos LAN con sus rutas directas /24.',
  }),
  buildRoutingExercise({
    number: 4, block: '10.134', title: 'Tres routers en cadena', difficulty: 'media',
    lans: [['A', 'R1', 3], ['B', 'R2', 9], ['C', 'R3', 12]], pointLinks: [['R1', 'R2', 8], ['R2', 'R3', 12]],
    remotes: { R1: [[9, 'R2'], [12, 'R2']], R2: [[3, 'R1'], [12, 'R3']], R3: [[3, 'R2'], [9, 'R2']] }, route: ['A', 'C', 'R1', 'R2', 'R3'],
    rules: 'Usa una fila por LAN remota. Identifica también la IP que R2 usa como siguiente salto hacia la LAN C.',
    hint: 'Desde R1, el salto a C es R2. Desde R2, en cambio, el salto a C es R3.',
    extraFields: [{ label: 'Siguiente salto de R2 hacia la LAN C', answers: ['10.134.252.14'], feedback: 'R2 y R3 comparten 10.134.252.12/30. .13 es la interfaz de R2 y .14 es la de R3.' }],
    extraSolution: 'El enlace R2–R3 empieza en .12, dispone de .13 y .14, y acaba en la difusión .15. Por eso el siguiente salto de R2 hacia C es .14.',
    probe: { kind: 'gateway', start: 'R2', destination: '10.134.12.20', expected: '10.134.252.14' },
  }),
  buildRoutingExercise({
    number: 5, block: '10.145', title: 'Ruta por defecto en los extremos', difficulty: 'media',
    lans: [['A', 'R1', 16], ['B', 'R1', 19], ['C', 'R2', 23], ['D', 'R3', 25]], pointLinks: [['R1', 'R2', 24], ['R1', 'R3', 28]],
    remotes: { R1: [[23, 'R2'], [25, 'R3']], R2: [['default', 'R1']], R3: [['default', 'R1']] }, route: ['C', 'D', 'R2', 'R1', 'R3'], allowDefault: true,
    rules: 'Esta topología aislada admite /0 en los routers de un solo vecino, como en el ejemplo resuelto de P4S2. En R1 usa una fila por cada LAN remota. Indica qué prefijo elige R3 al enviar a 10.145.25.41.',
    hint: 'Las rutas directas de cada router periférico son más específicas que /0 y se mantienen.',
    extraFields: [{ label: 'Prefijo que usa R3 para 10.145.25.41', answers: ['10.145.25.0/24', '10.145.25.0 /24', '10.145.25.0 / 24', '10.145.25.0 255.255.255.0', '10.145.25.0/255.255.255.0', '10.145.25.0 / 255.255.255.0'], feedback: '10.145.25.41 coincide con 10.145.25.0/24 y con /0. /24 tiene más bits de coincidencia y entrega por el enlace directo.' }],
    extraSolution: 'En R3, 10.145.25.41 va por el /24 conectado y no llega a R1. Este uso de /0 corresponde al ejemplo aislado. El apartado §5.2 lo prohíbe en su otro escenario.',
    probe: { kind: 'prefix', start: 'R3', destination: '10.145.25.41', expected: '10.145.25.0/24' },
  }),
  buildRoutingExercise({
    number: 6, block: '10.156', title: 'Cinco LAN y tablas de 7, 3 y 5 filas', difficulty: 'dificil',
    lans: [['A', 'R1', 40], ['B', 'R1', 41], ['E', 'R1', 42], ['C', 'R2', 44], ['D', 'R3', 43]], pointLinks: [['R1', 'R2', 104], ['R1', 'R3', 108]],
    remotes: { R1: [[43, 'R3'], [44, 'R2']], R2: [['40/22', 'R1']], R3: [['40/23', 'R1'], [42, 'R1'], [44, 'R1']] }, route: ['C', 'D', 'R2', 'R1', 'R3'],
    rules: 'Los resúmenes deben cubrir exactamente las LAN remotas por cada vecino, sin incluir LAN propias ni huecos. Usa como modelo las restricciones del apartado §5.2.',
    hint: 'R2 ve cuatro terceros octetos consecutivos que arrancan en 40. Para R3, 43 ya es directo y no debe entrar en un resumen.',
    extraSolution: 'R2 resume 40, 41, 42 y 43 con /22. Para R3, 40 y 41 agrupan con /23, mientras 42 y 44 necesitan una fila /24 cada una. En R1, C y D salen por vecinos distintos.',
  }),
  buildRoutingExercise({
    number: 7, block: '10.167', title: 'Cinco LAN con un hueco fuera del resumen', difficulty: 'dificil',
    lans: [['A', 'R1', 104], ['B', 'R1', 106], ['E', 'R1', 107], ['C', 'R2', 108], ['D', 'R3', 105]], pointLinks: [['R1', 'R2', 216], ['R1', 'R3', 220]],
    remotes: { R1: [[105, 'R3'], [108, 'R2']], R2: [['104/22', 'R1']], R3: [[104, 'R1'], ['106/23', 'R1'], [108, 'R1']] }, route: ['E', 'C', 'R1', 'R2'],
    rules: 'Cada resumen debe cubrir exactamente las LAN remotas correspondientes. Al final indica qué decisión toma R2 para 10.167.109.20, una IP fuera de las LAN mostradas.',
    hint: 'Para R3, 106 y 107 admiten /23 pero 104 va por separado. Comprueba los límites del único resumen de R2.',
    extraFields: [{ label: 'Decisión de R2 para 10.167.109.20 (sin ruta o reenvío)', answers: ['sin ruta', 'descartar', 'descarta', 'no hay ruta'], feedback: 'El /22 de R2 termina en 10.167.107.255 y la LAN directa de R2 está en 108. El destino 109 queda fuera de ambas entradas y no existe /0.' }],
    extraSolution: 'El /22 comienza en 104 y termina en 107. A, B y E están detrás de R1; D se alcanza al reenviar a ese mismo R1. R2 descarta los paquetes hacia 10.167.109.20 por falta de coincidencia.',
    probe: { kind: 'outcome', start: 'R2', destination: '10.167.109.20', expected: 'sin ruta' },
  }),
  buildRoutingExercise({
    number: 8, block: '10.178', title: 'Prefijos consecutivos, pero desalineados', difficulty: 'media',
    lans: [['A', 'R1', 9], ['B', 'R2', 13], ['C', 'R2', 14]], pointLinks: [['R1', 'R2', 120]],
    remotes: { R1: [[13, 'R2'], [14, 'R2']], R2: [[9, 'R1']] }, route: ['C', 'A', 'R2', 'R1'],
    rules: 'Evita resumir si el prefijo resultante incluye LAN que no existen. Como comprobación, indica qué ocurre en R1 con un destino 10.178.15.20.',
    hint: 'Un /23 contiene un tercer octeto par y el impar siguiente. 13 y 14 están en pares distintos.',
    extraFields: [{ label: 'Decisión de R1 para 10.178.15.20 (sin ruta o reenvío)', answers: ['sin ruta', 'descartar', 'descarta', 'no hay ruta'], feedback: 'Las rutas /24 para 13 y 14 no admiten el tercer octeto 15. Un /22 de 12 abarcaría 12–15 y violaría la consigna.' }],
    extraSolution: 'El único /23 que incluye 13 empieza en 12. El que incluye 14 termina en 15. Se necesitan dos filas /24 y R1 queda sin ruta a 10.178.15.20.',
    probe: { kind: 'outcome', start: 'R1', destination: '10.178.15.20', expected: 'sin ruta' },
  }),
  buildRoutingExercise({
    number: 9, block: '10.189', title: 'Resumen con una excepción más específica', difficulty: 'dificil',
    lans: [['A', 'R1', 81], ['E', 'R2', 90], ['B', 'R3', 80], ['C', 'R3', 82], ['D', 'R3', 83]], pointLinks: [['R1', 'R2', 160], ['R2', 'R3', 164]],
    remotes: { R1: [[80, 'R2'], ['82/23', 'R2'], [90, 'R2']], R2: [['80/22', 'R3'], [81, 'R1']], R3: [[81, 'R2'], [90, 'R2']] }, route: ['B', 'A', 'R3', 'R2', 'R1'],
    rules: 'En R2 combina un resumen /22 y la excepción /24 necesaria para cubrir los terceros octetos 80–83 por el vecino correcto. En R1 y R3, resume sin incluir redes ajenas o locales. Añade el prefijo elegido por R2 para 10.189.81.20.',
    hint: 'El resumen 80–83 incluirá la LAN A. Una fila /24 compite con él y gana para 81.',
    extraFields: [{ label: 'Prefijo que elige R2 para 10.189.81.20', answers: ['10.189.81.0/24', '10.189.81.0 /24', '10.189.81.0 / 24', '10.189.81.0 255.255.255.0', '10.189.81.0/255.255.255.0', '10.189.81.0 / 255.255.255.0'], feedback: 'El destino coincide con 10.189.80.0/22 y 10.189.81.0/24. El /24 gana y sale hacia R1.' }],
    extraSolution: 'El /22 de R2 incluye 80–83. Para 81, /24 gana hacia R1. Sin la excepción, R2 enviaría esos paquetes hacia R3 y R3 los devolvería a R2.',
    probe: { kind: 'prefix', start: 'R2', destination: '10.189.81.20', expected: '10.189.81.0/24' },
  }),
  buildRoutingExercise({
    number: 10, block: '10.190', title: 'Detectar y corregir un bucle', difficulty: 'dificil',
    lans: [['A', 'R1', 5], ['B', 'R2', 17], ['C', 'R3', 31]], pointLinks: [['R1', 'R2', 196], ['R1', 'R3', 200]],
    remotes: { R1: [[17, 'R2'], [31, 'R3']], R2: [[5, 'R1'], [31, 'R1']], R3: [[5, 'R1'], [17, 'R1']] }, route: ['B', 'C', 'R2', 'R1', 'R3'],
    rules: 'Usa una entrada por LAN remota. En la tabla defectuosa se cambió únicamente la ruta de R1 a 10.190.31.0/24 para que apunte a 10.190.252.198 (R2). Completa las tablas corregidas e indica los primeros tres routers que visitaba, contando el de entrada, un paquete desde LAN B hacia LAN C antes de corregirla.',
    hint: 'La fila errónea apunta a un vecino real. Comprueba qué hace ese vecino con el mismo destino IP.',
    extraFields: [{ label: 'Tres primeros routers antes de corregir (LAN B → LAN C)', answers: ['R2 → R1 → R2', 'R2→R1→R2', 'R2->R1->R2', 'R2 -> R1 -> R2', 'R2, R1, R2', 'R2,R1,R2', 'R2 R1 R2'], feedback: 'R2 pasa C a R1 y la fila errónea de R1 se lo devuelve a R2. El TTL limita ese bucle y el paquete no alcanzará C.' }],
    extraSolution: 'Antes de corregir, el recorrido de B a C empieza R2 → R1 → R2. Cuando el TTL se agota, se descarta. La fila 10.190.31.0/24 de R1 debe apuntar a 10.190.252.202 por p13, hacia R3.',
    fault: { router: 'R1', prefix: '10.190.31.0/24', wrongGateway: '10.190.252.198', path: ['R2', 'R1', 'R2'], outcome: 'TTL agotado' },
  }),
  buildRoutingExercise({
    number: 11, block: '10.181', title: 'La ida funciona, falta la vuelta', difficulty: 'dificil',
    lans: [['A', 'R1', 76, 25, 128], ['B', 'R2', 92], ['C', 'R3', 111]], pointLinks: [['R1', 'R2', 64], ['R2', 'R3', 68]],
    remotes: { R1: [[92, 'R2'], [111, 'R2']], R2: [['76.128/25', 'R1'], [111, 'R3']], R3: [['76.128/25', 'R2'], [92, 'R2']] }, route: ['A', 'C', 'R1', 'R2', 'R3'],
    rules: 'Usa una entrada por LAN remota. La tabla defectuosa es igual a la correcta salvo que R3 carece de la ruta para la LAN A. Identifica en qué router se detiene el paquete de respuesta de C a A antes de reparar la tabla.',
    hint: 'Cada router decide por el destino de cada paquete. En la respuesta el destino es un host de A, no uno de C.',
    extraFields: [{ label: 'Router que detiene la respuesta C → A antes de reparar', answers: ['R3', 'router 3'], feedback: 'R3 recibe la respuesta de C pero no tiene una fila que coincida con 10.181.76.148 ni una ruta por defecto.' }],
    extraSolution: 'En la vuelta inicial, R3 no encuentra 10.181.76.148 y no reenvía. Se arregla con 10.181.76.128/25 vía 10.181.252.69 (R2). R3 → R2 → R1 completa entonces el camino inverso.',
    fault: { router: 'R3', prefix: '10.181.76.128/25', inverse: true, path: ['R3'], outcome: 'sin ruta' },
  }),
  buildRoutingExercise({
    number: 12, block: '10.192', title: 'Dos enlaces /30 y un resumen de dos /26', difficulty: 'dificil',
    lans: [['A', 'R1', 14, 26], ['B', 'R1', 14, 26, 64], ['C', 'R2', 16], ['D', 'R3', 17]], pointLinks: [['R1', 'R2', 28], ['R1', 'R3', 32]],
    remotes: { R1: [[16, 'R2'], [17, 'R3']], R2: [['14/25', 'R1'], [17, 'R1']], R3: [['14/25', 'R1'], [16, 'R1']] }, route: ['D', 'B', 'R3', 'R1'],
    rules: 'Resume con exactitud las dos LAN /26 a las que se llega por el mismo vecino. Indica además la dirección de difusión del enlace PPP R1–R3.',
    hint: 'Dos /26 ocupan 128 direcciones. El /30 que empieza en el octeto 32 reserva su último valor para difusión.',
    extraFields: [{ label: 'Dirección de difusión del enlace PPP R1–R3', answers: ['10.192.252.35'], feedback: 'El enlace es 10.192.252.32/30. Los extremos .33 y .34 dejan .35 como difusión del bloque.' }],
    extraSolution: 'Los /26 de 10.192.14.0 y 10.192.14.64 se agrupan en 10.192.14.0/25, que termina en .127. El PPP R1–R3 abarca 10.192.252.32–10.192.252.35.',
    probe: { kind: 'broadcast', link: 'PPP R1–R3', expected: '10.192.252.35' },
  }),
];

export const specificRouting = [{
  id: 'rutas',
  title: type,
  description: 'Construye tablas completas y comprueba la ida y la vuelta entre LAN. Practica enlaces /30, resúmenes, límites de filas y bucles.',
  concepts: ['Dirección de red', 'Máscara y prefijo', 'Red directamente conectada', 'Siguiente salto e interfaz de salida', 'Ruta por defecto', 'Resumen CIDR y coincidencia de prefijo más largo'],
  sections: [
    { title: 'Qué decide una tabla de encaminamiento', body: 'Una LAN conecta interfaces que comparten un prefijo. Un router conecta redes distintas. Cuando recibe un paquete IPv4, compara su IP de destino con las filas de su tabla y decide por dónde enviarlo. La tabla de la práctica tiene destino, máscara y puerta de enlace. El destino es una red, la máscara dice qué parte de la IP identifica esa red y la puerta indica el camino hacia ella.' },
    { title: 'Cómo calcular redes y máscaras', body: 'En CIDR, /n indica cuántos de los 32 bits pertenecen al prefijo. Para obtener la red, mantén los n primeros bits de la IP y pon a cero los restantes. Un /24 tiene máscara 255.255.255.0. En un /30, máscara 255.255.255.252, los últimos octetos avanzan en bloques de cuatro. Por ejemplo, 10.33.0.10/30 cae en 10.33.0.8/30. .8 es la red, .9 y .10 son los hosts y .11 es la difusión. Cada extremo de un enlace punto a punto necesita una de las dos direcciones de host.' },
    { title: 'Ruta directa, camino remoto y ruta por defecto', body: 'Una red directamente conectada tiene una interfaz del router en esa misma red. En el formato docente se anota la IPv4 propia en la columna de puerta de enlace. En una ruta remota se anota la IP del router vecino en un enlace directamente alcanzable. La interfaz de salida es el puerto local por el que se llega a ese vecino. 0.0.0.0/0 coincide con cualquier destino y solo se usa si ninguna ruta coincidente es más específica. El ejemplo resuelto P4S2 la usa en su topología aislada. El enunciado §5.2 la prohíbe.' },
    { title: 'Prefijo más largo y resumen exacto', body: 'Si varias filas coinciden, se usa la que fija más bits del destino. Entre 10.33.8.0/23 y 10.33.9.0/24, 10.33.9.21 se encamina por el /24. Para resumir rutas, agrupa prefijos alineados que comparten vecino. 10.33.8.0/24 y 10.33.9.0/24 caben exactamente en 10.33.8.0/23. 10.33.9.0/24 y 10.33.10.0/24 cruzan una frontera de /23 y necesitan dos filas si no quieres incluir más redes.' },
    { title: 'Comprueba los dos sentidos', body: 'Empieza por la puerta del host de origen y repite la búsqueda con la misma IP de destino en cada router. El recorrido debe terminar en el router de la LAN de destino. Repite el cálculo con las IP intercambiadas para la respuesta. Si una búsqueda no coincide con ninguna fila, el paquete no se reenvía. Si el mismo router reaparece mientras se mantiene el destino, hay un bucle y el TTL acabará deteniendo el paquete.' },
  ],
  procedure: [
    'Etiqueta cada interfaz con el router, puerto, IP y máscara. Calcula la dirección de red de cada LAN y de cada enlace.',
    'En cada tabla, rellena las filas directas con destino/máscara y la IP de su interfaz local, tal como pide la práctica.',
    'Para cada LAN remota, identifica el primer vecino en el camino y usa su IP en el enlace compartido.',
    'Si tienes un límite de filas, agrupa redes alineadas con el mismo vecino. Anota cualquier excepción más específica y comprueba la restricción sobre /0.',
    'Para varias IP de destino, elige el prefijo coincidente más largo en cada salto. Comprueba la entrega, el camino inverso y los destinos que deben quedar sin ruta.',
  ],
  example: {
    prompt: 'R1 tiene la LAN 10.33.1.0/24, con IP propia 10.33.1.1. R2 tiene 10.33.8.0/24 y 10.33.9.0/24, con IP propias .8.1 y .9.1. Se unen por PPP con 10.33.0.9/30 en R1 y 10.33.0.10/30 en R2. Construye ambas tablas con un resumen exacto en R1, sin /0.',
    steps: [
      'Al aplicar /30, .9 y .10 caen en 10.33.0.8/30. Ambos routers anotan ese destino como directo con su propia IP.',
      'En R1 las dos LAN remotas comparten el vecino 10.33.0.10. Los terceros octetos 8 y 9 forman el bloque alineado 10.33.8.0/23.',
      'R2 anota sus dos LAN como directas y alcanza 10.33.1.0/24 a través de 10.33.0.9.',
      'La ida desde 10.33.1.20 a 10.33.9.20 sigue R1 → R2 y usa /23 en R1, /24 en R2. La vuelta sigue R2 → R1 y necesita la ruta de R2 hacia 10.33.1.0/24.',
    ],
    answer: 'R1: 10.33.1.0/24 → 10.33.1.1, 10.33.0.8/30 → 10.33.0.9, 10.33.8.0/23 → 10.33.0.10. R2: 10.33.8.0/24 → 10.33.8.1, 10.33.9.0/24 → 10.33.9.1, 10.33.0.8/30 → 10.33.0.10, 10.33.1.0/24 → 10.33.0.9.',
  },
  traps: [
    'Escribir la IP de una interfaz como destino: 10.33.0.9/30 es una IP de interfaz; la fila para esa red empieza en 10.33.0.8/30.',
    'En una ruta remota, usar la IP del propio router o la IP del vecino en una LAN lejana. La puerta es la dirección del vecino inmediato en el enlace común.',
    'Agrupar redes solo porque son consecutivas. Comprueba la alineación, el rango completo y que compartan el vecino.',
    'Elegir la primera fila que aparece o usar /0 en una actividad que lo prohíbe. La selección depende de la longitud del prefijo coincidente y de las restricciones del ejercicio.',
    'Comprobar únicamente la ida. Una ruta ausente en la vuelta o una ruta que retrocede al router previo puede impedir la comunicación.',
  ],
  cheat: [
    'Red = IP AND máscara. /24 = 255.255.255.0. /30 = 255.255.255.252: bloques de cuatro, con dos IPv4 de host.',
    'Columnas de la práctica: destino/máscara y puerta. Directa: IP de la interfaz local. Remota: IP del vecino en el enlace compartido.',
    'Coincidencia de prefijo más largo: si coinciden /24, /23 y /0, gana /24. /0 solo cuando se permita y no haya coincidencia más específica.',
    'Resumen exacto: 10.33.8.0/24 y 10.33.9.0/24 → 10.33.8.0/23 si comparten salto. Un /23 parte de tercer octeto par. 9 y 10 no forman el mismo par.',
    'Simula de LAN a LAN y luego invierte las IP. Si reaparece el mismo router con el mismo destino, revisa el siguiente salto que forma el bucle.',
  ],
  source,
  questionIds: [29, 31, 32, 34, 35, 38, 39, 41, 42, 43, 45, 46, 47, 48, 49, 50, 52, 53, 56].map(number => `E2-P4-${String(number).padStart(3, '0')}`),
  exercises,
}];
function topology(links) {
  return {
    diagram: { title: 'Topología por enlaces', type: 'header', items: links.map(link => ({
      label: link.name, detail: link.interfaces.map(port => port.router + '/' + port.port).join(' ↔ '),
    })) },
    context: {
      headers: ['Red o enlace','Router','Interfaz','IP de interfaz','Prefijo'],
      rows: links.flatMap(link => link.interfaces.map(port => [link.name,port.router,port.port,port.address,'/' + link.prefix.split('/')[1]])),
    },
  };
}

// El ejemplo de P4S2 separa destino, máscara y puerta. La interfaz se pide fuera de la tabla.
function partialRoute(number, block, lanA, lanB, base, router) {
  const links = [lan(block, ['A','R1',...lanA]), lan(block, ['B','R2',...lanB]), pointToPoint(block, ['R1','R2',base])];
  const local = router === 'R1' ? 0 : 1;
  const remote = links[1 - local];
  const other = remote.interfaces[0].router;
  const [direct, ppp, target] = routeRows(router, links, block, [[remote.prefix.slice(block.length + 1), other]]);
  const mask = row => numberToIp(2 ** 32 - 2 ** (32 - Number(row.prefix.split('/')[1])));
  const network = row => row.prefix.split('/')[0];
  const length = target.prefix.split('/')[1];
  const rows = [
    [0, mask(direct), direct.gateway],
    [network(ppp), mask(ppp), ppp.gateway],
    [network(target), 1, 2],
  ];
  return {
    id: 'E2-S6-' + number, topic: 'p4-2', pool: 'partial', difficulty: length === '24' ? 'facil' : 'media',
    title: `Tabla de ${router} · Hacia ${remote.host}`,
    prompt: `Completa solo los huecos de ${router} para alcanzar las dos LAN. La primera fila es la LAN local y la última corresponde a ${remote.name}. No uses resúmenes ni /0. En las filas directas figura la IP propia. Escribe la máscara en decimal o como /prefijo. Después indica el nombre de la interfaz local de salida hacia ${remote.host}.`,
    ...topology(links),
    answerTables: [{ title: 'Tabla de ' + router, headers: ['Destino','Máscara','Puerta de enlace'], rows }],
    fields: [
      { label: 'Fila 1 · Red destino', answers: [network(direct)], feedback: `Aplica ${mask(direct)} a ${direct.gateway} para obtener la red de la LAN.` },
      { label: 'Fila 3 · Máscara', answers: [mask(target), '/' + length, length], feedback: `Usa el prefijo /${length} de ${remote.name}, no el del enlace PPP.` },
      gatewayField('Fila 3 · Puerta de enlace', target),
      { label: `Interfaz de salida de ${router} hacia ${remote.host}`, answers: [target.port], feedback: `Para llegar al vecino ${other}, usa el extremo local del enlace PPP.` },
    ],
    hint: 'Obtén la red local con la máscara. Localiza después los dos extremos del enlace entre routers.',
    solution: `1. La interfaz ${direct.port} pertenece a ${direct.prefix}. El enlace PPP es ${ppp.prefix}.\n2. La LAN remota ${target.prefix} lleva la máscara ${mask(target)}.\n3. Usa la IP de ${other} en PPP, ${target.gateway}, y la interfaz local ${target.port}. La vuelta exige en ${other} una ruta hacia ${direct.prefix} por ${ppp.gateway}.`,
    source,
  };
}

function transitRoute(number, block, left, right, destinationLeft) {
  const links = [
    lan(block, ['A','R1',left,25,128]), lan(block, ['B','R2',7]), lan(block, ['C','R3',right,26,64]),
    pointToPoint(block, ['R1','R2',8]), pointToPoint(block, ['R2','R3',12]),
  ];
  const routes = routeRows('R2', links, block, [[left + '.128/25','R1'],[right + '.64/26','R3']]);
  const [direct, west, east, a, c] = routes;
  const target = destinationLeft ? a : c;
  const destination = links[destinationLeft ? 0 : 2].host;
  const net = route => route.prefix.split('/')[0];
  return {
    id: 'E2-S6-' + number, topic: 'p4-2', pool: 'partial', difficulty: 'dificil',
    title: 'R2 entre dos vecinos · Destino ' + destination,
    prompt: `En la cadena R1 → R2 → R3, completa solo los huecos de R2. Las tres primeras filas son directas, con IP propia. Las dos últimas corresponden a las LAN A y C, en ese orden. No uses /0 ni resúmenes. Indica después por qué interfaz local sale un paquete dirigido a ${destination}. Se acepta máscara decimal o /prefijo.`,
    ...topology(links),
    answerTables: [{ title: 'Tabla de R2', headers: ['Destino','Máscara','Puerta de enlace'], rows: [
      [net(direct),'255.255.255.0',direct.gateway],
      [0,'255.255.255.252',west.gateway],
      [net(east),'255.255.255.252',east.gateway],
      [net(a),1,2],
      [3,'255.255.255.192',4],
    ] }],
    fields: [
      { label: 'Fila 2 · Destino', answers: [net(west)], feedback: 'El /30 que incluye .9 y .10 comienza en .8.' },
      { label: 'Fila 4 · Máscara', answers: ['255.255.255.128','/25','25'], feedback: 'La LAN A se conecta a R1 con prefijo /25.' },
      gatewayField('Fila 4 · Puerta de enlace', a),
      { label: 'Fila 5 · Destino', answers: [net(c)], feedback: 'La IPv4 de R3 en C pertenece al bloque /26 que empieza en .64.' },
      gatewayField('Fila 5 · Puerta de enlace', c),
      { label: 'Interfaz de R2 hacia ' + destination, answers: [target.port], feedback: 'El destino pertenece a ' + target.prefix + '. Elige el puerto local hacia ' + target.neighbor + '.' },
    ],
    hint: 'Marca cada extremo de los dos /30. Usa la IP del vecino para la puerta remota y el nombre del puerto de R2 para la salida.',
    solution: `Los dos enlaces son ${west.prefix} y ${east.prefix}. Para la LAN A (${a.prefix}) se sale por ${a.port} hacia R1, puerta ${a.gateway}. Para C (${c.prefix}) se sale por ${c.port} hacia R3, puerta ${c.gateway}.\n${destination} pertenece a ${target.prefix}. R2 usa ${target.port}.`,
    source,
  };
}

export const partialRoutes = [
  partialRoute(101, '10.61', [4,24], [7,24], 0, 'R1'),
  partialRoute(102, '10.62', [5,25,128], [9,26,64], 12, 'R2'),
  partialRoute(103, '10.63', [8,26,192], [6,27,96], 40, 'R1'),
  partialRoute(104, '10.64', [2,26,64], [4,27,160], 104, 'R2'),
  transitRoute(105, '10.65', 14, 18, true),
  transitRoute(106, '10.66', 21, 33, false),
];
