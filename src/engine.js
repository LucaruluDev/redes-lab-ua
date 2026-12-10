// Pure calculations and deterministic educational simulations. No external requests.
const MAX_IPV4 = 2 ** 32 - 1;

function integer(value, name, min, max) {
  if (typeof value === 'string' && !/^\d+$/.test(value.trim())) throw new Error(`${name}: introduce un número entero.`);
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error(`${name}: debe estar entre ${min} y ${max}.`);
  return n;
}

export function ipToNumber(ip) {
  if (typeof ip !== 'string' || !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip.trim())) throw new Error('Dirección IPv4 inválida: usa cuatro octetos decimales.');
  return ip.trim().split('.').reduce((n, octet) => n * 256 + integer(octet, 'Octeto IPv4', 0, 255), 0);
}

export function numberToIp(value) {
  const n = integer(value, 'IPv4 numérica', 0, MAX_IPV4);
  return [24, 16, 8, 0].map(shift => Math.floor(n / 2 ** shift) % 256).join('.');
}

export function parsePrefix(value) {
  if (typeof value === 'number' || /^\/?\d{1,2}$/.test(String(value).trim())) return integer(String(value).trim().replace(/^\//, ''), 'Prefijo', 0, 32);
  const mask = ipToNumber(String(value));
  // Contiguous ones followed by zeroes, including the all-zero and all-one masks.
  const bits = mask.toString(2).padStart(32, '0');
  if (!/^1*0*$/.test(bits)) throw new Error('Máscara inválida: los bits a 1 deben ser contiguos.');
  return bits.indexOf('0') === -1 ? 32 : bits.indexOf('0');
}

function block(network, prefix) {
  const total = 2 ** (32 - prefix);
  const end = network + total - 1;
  const special = prefix >= 31;
  return {
    network: numberToIp(network), broadcast: special ? null : numberToIp(end), prefix,
    mask: numberToIp(MAX_IPV4 - total + 1), total,
    hosts: special ? total : total - 2,
    first: numberToIp(special ? network : network + 1),
    last: numberToIp(special ? end : end - 1),
    ...(prefix === 31 ? {note: '/31: dos extremos utilizables en un enlace punto a punto (RFC 3021); sin broadcast dirigido.'} : {}),
    ...(prefix === 32 ? {note: '/32: ruta de un único host; sin broadcast dirigido.'} : {})
  };
}

export function subnet(ip, prefixOrMask, bits = 0) {
  const n = ipToNumber(ip);
  const basePrefix = parsePrefix(prefixOrMask);
  const extra = integer(bits, 'Bits adicionales', 0, 32 - basePrefix);
  const prefix = basePrefix + extra;
  const baseSize = 2 ** (32 - basePrefix);
  const size = 2 ** (32 - prefix);
  const baseNetwork = Math.floor(n / baseSize) * baseSize;
  const currentNetwork = Math.floor(n / size) * size;
  const subnetCount = 2 ** extra;
  return {
    ...block(currentNetwork, prefix), basePrefix, baseNetwork: numberToIp(baseNetwork),
    subnetCount, truncated: subnetCount > 256,
    subnets: Array.from({length: Math.min(256, subnetCount)}, (_, i) => block(baseNetwork + size * i, prefix))
  };
}

export function fragment(total, mtu, header = 20, df = false) {
  const h = integer(header, 'Cabecera IPv4', 20, 60);
  if (h % 4) throw new Error('La cabecera IPv4 debe medir un múltiplo de 4 bytes.');
  const length = integer(total, 'Longitud total IPv4', h, 65535);
  const maximum = integer(mtu, 'MTU', h, 65535);
  if (typeof df !== 'boolean') throw new Error('DF debe ser verdadero o falso.');
  if (length > maximum && df) throw new Error('DF=1: la fragmentación está prohibida. Un router que necesite fragmentar descarta el datagrama y puede informar ICMP tipo 3, código 4. Si el fallo se detecta en el emisor, puede ser un error local.');
  if (length <= maximum) return [{index: 1, data: length - h, total: length, offset: 0, offsetBytes: 0, mf: 0, df: Number(df)}];
  const capacity = Math.floor((maximum - h) / 8) * 8;
  if (!capacity) throw new Error('La MTU no permite alojar la cabecera y al menos 8 bytes de datos para fragmentar.');
  const result = [];
  let remaining = length - h;
  let consumed = 0;
  while (remaining > 0) {
    // Only non-final fragments must be a multiple of eight. Let a final
    // fragment use the remaining non-aligned MTU capacity when it fits.
    const data = remaining <= maximum - h ? remaining : capacity;
    result.push({index: result.length + 1, data, total: data + h, offset: consumed / 8, offsetBytes: consumed, mf: Number(remaining > data), df: 0});
    remaining -= data;
    consumed += data;
  }
  return result;
}

// The course uses sample standard deviation (denominator n-1).
export function stats(values) {
  if (!Array.isArray(values) || values.length < 2 || values.some(n => typeof n !== 'number' || !Number.isFinite(n) || n < 0)) throw new Error('Introduce al menos dos retardos finitos y no negativos.');
  // Welford avoids cancellation when measurements share a large baseline.
  let mean = 0;
  let m2 = 0;
  values.forEach((value, index) => { const delta = value - mean; mean += delta / (index + 1); m2 += delta * (value - mean); });
  const sd = Math.sqrt(Math.max(0, m2 / (values.length - 1)));
  return {mean, sd, cv: mean === 0 ? null : 100 * sd / mean};
}

const A = {ip: '192.168.10.10', mac: '02:00:00:00:10:10'};
const LOCAL = {ip: '192.168.10.20', mac: '02:00:00:00:10:20'};
const R1 = {ip: '192.168.10.1', mac: '02:00:00:00:10:01'};
const R2 = {ip: '192.168.20.1', mac: '02:00:00:00:20:01'};
const B = {ip: '192.168.20.20', mac: '02:00:00:00:20:20'};
const BROADCAST = 'ff:ff:ff:ff:ff:ff';

function arpRequest(sender, targetIP, explanation) {
  return {protocol: 'ARP', title: `ARP Request · ¿Quién tiene ${targetIP}?`, explanation, ethSrc: sender.mac, ethDst: BROADCAST,
    arp: {op: 1, senderIP: sender.ip, senderMAC: sender.mac, targetIP, targetMAC: '00:00:00:00:00:00'}, length: 60};
}
function arpReply(sender, target) {
  return {protocol: 'ARP', title: `ARP Reply · ${sender.ip} es ${sender.mac}`, explanation: 'Respuesta unicast. El solicitante guarda la asociación. En este escenario el receptor ya aprendió la asociación del emisor al procesar su ARP Request.', ethSrc: sender.mac, ethDst: target.mac,
    arp: {op: 2, senderIP: sender.ip, senderMAC: sender.mac, targetIP: target.ip, targetMAC: target.mac}, length: 60};
}
function echo(from, to, ipSrc, ipDst, type, ttl, explanation) {
  return {protocol: 'ICMP', title: type === 8 ? 'ICMP Echo Request' : 'ICMP Echo Reply', explanation, ethSrc: from.mac, ethDst: to.mac, ipSrc, ipDst, icmpType: type, icmpCode: 0, ttl, length: 74};
}

export function arpScenario(scenario, cache = false) {
  if (!['local', 'remote', 'router', 'failed'].includes(scenario)) throw new Error('Escenario desconocido.');
  const result = [];
  // In "failed", no valid mapping exists; a cache checkbox cannot conjure it.
  if (scenario === 'failed') {
    for (let i = 0; i < 3; i++) result.push(arpRequest(A, '192.168.10.99', `Intento ${i + 1} de 3 en este modelo didáctico: destino local sin respuesta ARP. No sale ningún Echo Request por este enlace. Número y temporización de reintentos dependen del sistema.`));
    return result;
  }
  const nextHop = scenario === 'local' ? LOCAL : R1;
  if (!cache) {
    result.push(arpRequest(A, nextHop.ip, scenario === 'local' ? 'Ambos equipos usan /24. El destino está en la LAN; A necesita su MAC.' : 'A usa /24 y ruta por defecto 192.168.10.1. Resuelve la MAC del siguiente salto, nunca la IP remota con ARP en esta LAN.'));
    result.push(arpReply(nextHop, A));
  }
  if (scenario === 'local') {
    result.push(echo(A, LOCAL, A.ip, LOCAL.ip, 8, 64, 'Unicast en la misma LAN. El switch no decrementa TTL.'));
    result.push(echo(LOCAL, A, LOCAL.ip, A.ip, 0, 64, 'Respuesta por la misma LAN; se usa la asociación ARP ya aprendida.'));
  } else if (scenario === 'router') {
    result.push(echo(A, R1, A.ip, R2.ip, 8, 1, 'Destino IP 192.168.20.1: es del propio router. Entra por 192.168.10.1 y se entrega localmente, sin reenvío ni decremento de TTL. Se acepta TTL=1 (RFC 1812 §4.2.2.9). Supuesto: modelo de host débil, sin filtros que bloqueen el eco.'));
    result.push(echo(R1, A, R2.ip, A.ip, 0, 64, 'El router crea un Echo Reply con origen 192.168.20.1 y sale directamente por su interfaz 192.168.10.1. No se emite ninguna trama en la LAN 192.168.20.0/24.'));
  } else {
    result.push(echo(A, R1, A.ip, B.ip, 8, 64, 'Primera LAN: MAC destino del router; IP destino del PC B.'));
    if (!cache) {
      result.push(arpRequest(R2, B.ip, 'El router tiene ruta conectada a 192.168.20.0/24. Resuelve la MAC del destino en esa LAN. Este ARP no cruza a la primera LAN.'));
      result.push(arpReply(B, R2));
    }
    result.push(echo(R2, B, A.ip, B.ip, 8, 63, 'Segunda LAN: el router sustituye la cabecera Ethernet y reduce TTL de 64 a 63. IP origen y destino se mantienen, sin NAT.'));
    result.push(echo(B, R2, B.ip, A.ip, 0, 64, 'B crea una respuesta nueva con TTL inicial 64 y la envía a su puerta de enlace 192.168.20.1; su caché contiene la MAC aprendida.'));
    result.push(echo(R1, A, B.ip, A.ip, 0, 63, 'El router reenvía a la primera LAN con TTL=63. Reutiliza la asociación de A aprendida antes; no hace falta otra resolución ARP en este modelo.'));
  }
  return result;
}

const baseFields = {
  'eth.src': p => [p.ethSrc], 'eth.dst': p => [p.ethDst], 'eth.addr': p => [p.ethSrc, p.ethDst],
  'ip.src': p => [p.ipSrc], 'ip.dst': p => [p.ipDst], 'ip.addr': p => [p.ipSrc, p.ipDst],
  'ip.ttl': p => [p.ipSrc !== undefined ? p.ttl : undefined],
  'ip.proto': p => [p.ipSrc !== undefined ? (p.ipProto ?? p.protocolNumber ?? (p.icmpType !== undefined ? 1 : undefined)) : undefined],
  'arp.src.proto_ipv4': p => [p.arp?.senderIP], 'arp.dst.proto_ipv4': p => [p.arp?.targetIP],
  'arp.opcode': p => [p.arp?.op],
  'icmp.type': p => [p.icmpType], 'icmp.code': p => [p.icmpCode]
};
const baseProtocols = {
  eth: p => p.ethSrc !== undefined && p.ethDst !== undefined,
  ip: p => p.ipSrc !== undefined && p.ipDst !== undefined,
  arp: p => Boolean(p.arp), icmp: p => p.icmpType !== undefined
};

const filterHelp = 'Este laboratorio admite eth, arp, ip, icmp; eth.src/dst/addr, ip.src/dst/addr/ttl/proto, arp.src.proto_ipv4, arp.dst.proto_ipv4, arp.opcode, icmp.type/code; ==, !=, and (&&), or (||), not (!) y paréntesis. Es un subconjunto de filtros de visualización, no de captura.';

function tokenize(expression, filterError) {
  if (expression.length > 1200) throw filterError('Filtro demasiado largo.');
  const tokens = [];
  let remaining = expression.trim();
  while (remaining) {
    const match = /^(\s+|==|!=|&&|\|\||!|\(|\)|[a-zA-Z0-9_.:]+)/.exec(remaining);
    if (!match) throw filterError(`Carácter u operador no admitido: ${remaining.slice(0, 12)}.`);
    remaining = remaining.slice(match[0].length);
    if (!/^\s+$/.test(match[0])) tokens.push({'&&': 'and', '||': 'or', '!': 'not'}[match[0]] ?? match[0]);
    if (tokens.length > 180) throw filterError('Demasiadas condiciones.');
  }
  return tokens;
}

function compareField(fields, numericMax, field, operator, value, filterError) {
  if (!Object.hasOwn(fields, field)) throw filterError(`Campo no admitido: ${field}.`);
  let expected;
  if (field.startsWith('eth.')) {
    if (!/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(value)) throw filterError('Dirección MAC inválida.');
    expected = value.toLowerCase();
  } else if (Object.hasOwn(numericMax, field)) expected = integer(value, `Valor de ${field}`, 0, numericMax[field]);
  else expected = numberToIp(ipToNumber(value));
  return packet => {
    const present = fields[field](packet).filter(value => value !== undefined && value !== null).map(value => typeof value === 'string' ? value.toLowerCase() : value);
    if (!present.length) return false;
    return operator === '==' ? present.some(value => value === expected) : present.every(value => value !== expected);
  };
}

const baseNumericMax = {'icmp.type': 255, 'icmp.code': 255, 'ip.ttl': 255, 'ip.proto': 255, 'arp.opcode': 65535};

export function filterPackets(packets, expression, additions = {}) {
  const filterError = message => new Error(`${message} ${additions.help ?? filterHelp}`);
  if (!Array.isArray(packets) || typeof expression !== 'string') throw filterError('Entrada inválida.');
  if (!expression.trim()) return [...packets];
  const fields = {...baseFields, ...additions.fields};
  const protocols = {...baseProtocols, ...additions.protocols};
  const numericMax = {...baseNumericMax, ...additions.numericMax};
  const tokens = tokenize(expression, filterError);
  let cursor = 0;
  const take = () => tokens[cursor++];
  const peek = () => tokens[cursor];
  function atom() {
    if (peek() === '(') {
      take();
      const inner = or();
      if (take() !== ')') throw filterError('Falta cerrar un paréntesis.');
      return inner;
    }
    const field = take();
    if (!field) throw filterError('Falta una condición.');
    if (peek() === '==' || peek() === '!=') {
      const operator = take();
      const value = take();
      if (!value || ['(', ')', 'and', 'or', 'not'].includes(value)) throw filterError('Falta el valor de comparación.');
      return compareField(fields, numericMax, field, operator, value, filterError);
    }
    if (Object.hasOwn(protocols, field)) return protocols[field];
    if (Object.hasOwn(fields, field)) return packet => fields[field](packet).some(v => v !== undefined && v !== null);
    throw filterError(`Protocolo o campo no admitido: ${field}.`);
  }
  function not() {
    if (peek() === 'not') { take(); const operand = not(); return packet => !operand(packet); }
    return atom();
  }
  function and() {
    let left = not();
    while (peek() === 'and') { take(); const right = not(); const previous = left; left = packet => previous(packet) && right(packet); }
    return left;
  }
  function or() {
    let left = and();
    while (peek() === 'or') { take(); const right = and(); const previous = left; left = packet => previous(packet) || right(packet); }
    return left;
  }
  const predicate = or();
  if (cursor !== tokens.length) throw filterError(`Sintaxis no admitida cerca de ${peek()}.`);
  return packets.filter(predicate);
}
