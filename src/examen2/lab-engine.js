import {filterPackets, ipToNumber, numberToIp, parsePrefix} from '../engine.js';

const TCP_HEADERS = 40;
const TCP_CLIENT = '192.168.70.10';
const TCP_SERVER = '198.51.100.70';
const ROUTER_ICMP = '192.168.70.1';

function whole(value, name, min, max) {
  if (String(value).trim() === '' || !Number.isInteger(Number(value)) || Number(value) < min || Number(value) > max) {
    throw new Error(`${name} debe ser un entero entre ${min} y ${max}.`);
  }
  return Number(value);
}

function tcpPacket(event, values = {}, reverse = false) {
  const {syn = 0, ackFlag = 1, fin = 0, psh = 0, seq, ack, mss, payload = 0, df = 1} = values;
  return {
    event, protocol: 'TCP', ipProto: 6, from: reverse ? 'B' : 'A', to: reverse ? 'A' : 'B',
    ipSrc: reverse ? TCP_SERVER : TCP_CLIENT, ipDst: reverse ? TCP_CLIENT : TCP_SERVER,
    total: TCP_HEADERS + (mss ? 4 : 0) + payload, df,
    tcp: {src: reverse ? 512 : 48000, dst: reverse ? 48000 : 512, seq, ack, syn, ackFlag, fin, psh, mss, payload}
  };
}

export function simulatePmtud({bytes, receiverMss, bottleneckMtu}) {
  const count = whole(bytes, 'Datos TCP', 1, 8000);
  const mss = whole(receiverMss, 'MSS anunciado', 28, 1460);
  const mtu = whole(bottleneckMtu, 'MTU del cuello de botella', 68, 1500);
  const firstPayload = Math.min(count, mss, 1500 - TCP_HEADERS);
  const needsIcmp = firstPayload + TCP_HEADERS > mtu;
  const maxData = Math.min(mss, (needsIcmp ? mtu : 1500) - TCP_HEADERS);
  const trace = [
    tcpPacket('SYN', {syn: 1, ackFlag: 0, seq: 1000, mss: 1460}),
    tcpPacket('SYN + ACK', {syn: 1, seq: 7000, ack: 1001, mss}, true),
    tcpPacket('ACK', {seq: 1001, ack: 7001})
  ];
  if (needsIcmp) {
    const dropped = {...tcpPacket('Segmento descartado', {seq: 1001, ack: 7001, payload: firstPayload}), to: 'R', dropped: true};
    trace.push(dropped, {
      event: 'ICMP Fragmentation Needed', protocol: 'ICMP', ipProto: 1, from: 'R', to: 'A',
      ipSrc: ROUTER_ICMP, ipDst: TCP_CLIENT, total: 56, df: 0,
      icmpType: 3, icmpCode: 4, nextMtu: mtu, quoted: dropped
    });
  }
  for (let sent = 0; sent < count;) {
    const payload = Math.min(count - sent, maxData);
    const event = sent === 0 && needsIcmp ? 'Reenvío resegmentado' : 'Datos TCP';
    trace.push(tcpPacket(event, {seq: 1001 + sent, ack: 7001, payload}));
    sent += payload;
    trace.push(tcpPacket('ACK de datos', {seq: 7001, ack: 1001 + sent}, true));
  }
  return {trace, firstPayload, firstDelivered: Math.min(count, maxData), needsIcmp};
}

const connected = (network, prefix, link) => ({network, prefix, link});
const via = (network, prefix, link, nextHop, nextRouter) => ({network, prefix, link, nextHop, nextRouter});

export const routingTables = {
  R1: [
    connected('10.77.0.0', 24, 'A'), connected('10.77.1.0', 24, 'B'), connected('10.77.2.0', 24, 'E'),
    connected('10.77.50.0', 30, 'PPP A'), connected('10.77.50.4', 30, 'PPP B'),
    via('10.77.8.0', 24, 'PPP A', '10.77.50.2', 'R2'), via('10.77.9.0', 24, 'PPP B', '10.77.50.6', 'R3')
  ],
  R2: [
    connected('10.77.8.0', 24, 'C'), connected('10.77.50.0', 30, 'PPP A'),
    via('10.77.0.0', 16, 'PPP A', '10.77.50.1', 'R1')
  ],
  R3: [
    connected('10.77.9.0', 24, 'D'), connected('10.77.50.4', 30, 'PPP B'),
    via('10.77.0.0', 23, 'PPP B', '10.77.50.5', 'R1'), via('10.77.2.0', 24, 'PPP B', '10.77.50.5', 'R1'),
    via('10.77.8.0', 24, 'PPP B', '10.77.50.5', 'R1')
  ]
};

const routingInterfaces = {
  R1: ['10.77.0.1', '10.77.1.1', '10.77.2.1', '10.77.50.1', '10.77.50.5'],
  R2: ['10.77.8.1', '10.77.50.2'],
  R3: ['10.77.9.1', '10.77.50.6']
};

export function findRoutes(destination, table) {
  const address = ipToNumber(destination);
  return table.filter(route => {
    const size = 2 ** (32 - parsePrefix(route.prefix));
    return Math.floor(address / size) === Math.floor(ipToNumber(route.network) / size);
  }).sort((left, right) => parsePrefix(right.prefix) - parsePrefix(left.prefix));
}

export function routePacket({startRouter, destination, ttl}) {
  if (!Object.hasOwn(routingTables, startRouter)) throw new Error('Selecciona un router de entrada.');
  const steps = [];
  const ip = numberToIp(ipToNumber(destination));
  let router = startRouter;
  let remainingTtl = whole(ttl, 'TTL', 1, 255);
  while (remainingTtl) {
    const matches = findRoutes(ip, routingTables[router]);
    const chosen = matches[0];
    let action = 'sin ruta';
    if (routingInterfaces[router].includes(ip)) action = 'entrega en el router';
    else if (chosen) {
      if (remainingTtl === 1) action = 'TTL agotado';
      else action = chosen.nextRouter ? 'reenvío' : 'entrega por enlace directo';
    }
    steps.push({router, ip, matches, chosen, remainingTtl, action});
    if (action !== 'reenvío') break;
    router = chosen.nextRouter;
    remainingTtl--;
  }
  return steps;
}

export const patPublicIp = '203.0.113.44';

export function translatePat(entries, flow) {
  const request = {
    source: numberToIp(ipToNumber(flow.source)), sourcePort: whole(flow.sourcePort, 'Puerto de origen', 1, 65535),
    destination: numberToIp(ipToNumber(flow.destination)), destinationPort: whole(flow.destinationPort, 'Puerto de destino', 1, 65535)
  };
  const previous = entries.find(entry => Object.keys(request).every(field => entry[field] === request[field]));
  if (previous) return {entries, mapping: previous, reused: true};
  const ports = new Set(entries.map(entry => entry.publicPort));
  let publicPort = 4096;
  while (ports.has(publicPort)) publicPort++;
  if (publicPort > 65535) throw new Error('Se agotaron los puertos de esta tabla.');
  const mapping = {...request, publicPort};
  return {entries: [...entries, mapping], mapping, reused: false};
}

function udpPacket(event, ipSrc, src, ipDst, dst, payload) {
  return {event, protocol: 'UDP', ipProto: 17, ipSrc, ipDst, total: 28 + payload, df: 0, udp: {src, dst, length: 8 + payload}};
}

function udpCapture() {
  const client = '192.168.70.10';
  const peer = '192.168.70.20';
  const failed = udpPacket('Datagrama sin servicio', client, 48120, peer, 3007, 16);
  return [
    udpPacket('Echo · solicitud', client, 48120, peer, 7, 16),
    udpPacket('Echo · respuesta', peer, 7, client, 48120, 16),
    failed,
    {event: 'ICMP Port Unreachable', ipProto: 1, protocol: 'ICMP', ipSrc: peer, ipDst: client, total: 56, df: 0, icmpType: 3, icmpCode: 3, quoted: failed},
    {...udpPacket('Echo · broadcast local', client, 48121, '255.255.255.255', 7, 8), ethDst: 'ff:ff:ff:ff:ff:ff'}
  ];
}

const DHCP_BROADCAST = '255.255.255.255';
const DHCP_CLIENT_IP = '192.168.33.100';
const DHCP_RELAY = '192.168.33.1';
const DHCP_CLIENT_MAC = '02:00:00:00:33:64';
const DHCP_TYPES = {Discover: 1, Offer: 2, Request: 3, ACK: 5, Release: 7};

function dhcpPacket(type, opts, transport, note) {
  const {ipSrc, src, ipDst, dst, ethSrc, ethDst} = transport;
  // Synthetic options occupy the shown DHCP message with padding to 300 bytes.
  const packet = udpPacket(`DHCP ${type}`, ipSrc, src, ipDst, dst, 300);
  const release = type === 'Release';
  return {...packet, protocol: 'DHCP', note, ethSrc,
    ethDst: ipDst === DHCP_BROADCAST ? 'ff:ff:ff:ff:ff:ff' : ethDst,
    dhcp: {type: DHCP_TYPES[type], xid: release ? '0x4ab12009' : '0x4ab1200a',
      broadcast: Number(!release), chaddr: DHCP_CLIENT_MAC, ciaddr: '0.0.0.0', yiaddr: '0.0.0.0', giaddr: '0.0.0.0', ...opts}};
}

function dhcpCapture(relaySide) {
  const primary = relaySide ? '192.168.40.10' : '192.168.33.10';
  const secondary = relaySide ? '192.168.40.11' : '192.168.33.11';
  const serverMac = server => server === primary ? '02:00:00:00:33:0a' : '02:00:00:00:33:0b';
  const clientTx = {ipSrc: '0.0.0.0', src: 68, ipDst: DHCP_BROADCAST, dst: 67, ethSrc: DHCP_CLIENT_MAC};
  const serverTx = server => ({ipSrc: server, src: 67, ipDst: DHCP_BROADCAST, dst: 68, ethSrc: serverMac(server)});
  const reply = (server, address) => ({server, yiaddr: address, mask: '255.255.255.0', gateway: DHCP_RELAY, lease: 3600});
  const discover = {requested: DHCP_CLIENT_IP};
  const request = {server: primary, requested: DHCP_CLIENT_IP};
  if (!relaySide) return [
    dhcpPacket('Release', {server: primary, ciaddr: DHCP_CLIENT_IP}, {ipSrc: DHCP_CLIENT_IP, src: 68, ipDst: primary, dst: 67, ethSrc: DHCP_CLIENT_MAC, ethDst: serverMac(primary)}, 'El cliente libera una concesión anterior mediante un mensaje unicast.'),
    dhcpPacket('Discover', discover, clientTx, 'La opción 50 sugiere la IP usada antes. El cliente aún no la ha configurado.'),
    dhcpPacket('Offer', reply(primary, DHCP_CLIENT_IP), serverTx(primary), 'Primera oferta. La dirección ofrecida figura en yiaddr.'),
    dhcpPacket('Offer', reply(secondary, '192.168.33.101'), serverTx(secondary), 'Segunda oferta para la misma transacción; en esta traza se elige la primera.'),
    dhcpPacket('Request', request, clientTx, 'El broadcast anuncia la elección; la opción 54 identifica el servidor elegido.'),
    dhcpPacket('ACK', reply(primary, DHCP_CLIENT_IP), serverTx(primary), 'El ACK confirma la concesión y sus parámetros.')
  ];
  const toServer = server => ({ipSrc: DHCP_RELAY, src: 67, ipDst: server, dst: 67});
  const toRelay = server => ({ipSrc: server, src: 67, ipDst: DHCP_RELAY, dst: 67});
  return [
    dhcpPacket('Discover', {...discover, giaddr: DHCP_RELAY}, toServer(primary), 'El relay envía una copia unicast al primer servidor y rellena giaddr.'),
    dhcpPacket('Discover', {...discover, giaddr: DHCP_RELAY}, toServer(secondary), 'La misma transacción se reenvía también al segundo servidor.'),
    dhcpPacket('Offer', {...reply(primary, DHCP_CLIENT_IP), giaddr: DHCP_RELAY}, toRelay(primary), 'El primer servidor devuelve su oferta al relay por UDP 67.'),
    dhcpPacket('Offer', {...reply(secondary, '192.168.33.101'), giaddr: DHCP_RELAY}, toRelay(secondary), 'El relay recibe otra oferta del segundo servidor.'),
    dhcpPacket('Request', {...request, giaddr: DHCP_RELAY}, toServer(primary), 'Origen IPv4 192.168.33.1 es el relay; opción 54 indica el servidor elegido.'),
    dhcpPacket('Request', {...request, giaddr: DHCP_RELAY}, toServer(secondary), 'El segundo servidor recibe el Request que identifica al primero.'),
    dhcpPacket('ACK', {...reply(primary, DHCP_CLIENT_IP), giaddr: DHCP_RELAY}, toRelay(primary), 'El servidor elegido confirma la asignación al relay.')
  ];
}

const field = getter => packet => [getter(packet)];
const labFields = {
  'ip.flags.df': field(p => p.df), 'ip.len': field(p => p.total), 'icmp.mtu': field(p => p.nextMtu),
  'tcp.srcport': field(p => p.tcp?.src), 'tcp.dstport': field(p => p.tcp?.dst), 'tcp.port': p => [p.tcp?.src, p.tcp?.dst],
  'tcp.flags.syn': field(p => p.tcp?.syn), 'tcp.flags.ack': field(p => p.tcp?.ackFlag), 'tcp.len': field(p => p.tcp?.payload),
  'udp.srcport': field(p => p.udp?.src), 'udp.dstport': field(p => p.udp?.dst), 'udp.port': p => [p.udp?.src, p.udp?.dst],
  'udp.length': field(p => p.udp?.length), 'dhcp.option.dhcp': field(p => p.dhcp?.type),
  'dhcp.option.dhcp_server_id': field(p => p.dhcp?.server)
};
const labNumericMax = {
  'ip.flags.df': 1, 'ip.len': 65535, 'icmp.mtu': 65535, 'tcp.srcport': 65535, 'tcp.dstport': 65535, 'tcp.port': 65535,
  'tcp.flags.syn': 1, 'tcp.flags.ack': 1, 'tcp.len': 65535, 'udp.srcport': 65535, 'udp.dstport': 65535, 'udp.port': 65535,
  'udp.length': 65535, 'dhcp.option.dhcp': 255
};

export function inspectFilter(packets, expression) {
  return filterPackets(packets, expression, {
    fields: labFields, numericMax: labNumericMax,
    protocols: {tcp: p => Boolean(p.tcp), udp: p => Boolean(p.udp), dhcp: p => Boolean(p.dhcp)},
    help: 'Consulta la lista de campos y operadores debajo del filtro.'
  });
}

export function labCapture(name) {
  const captures = {
    tcp: () => simulatePmtud({bytes: 1800, receiverMss: 1460, bottleneckMtu: 1000}).trace,
    udp: udpCapture,
    lan: () => dhcpCapture(false),
    relay: () => dhcpCapture(true)
  };
  if (!Object.hasOwn(captures, name)) throw new Error('Captura desconocida.');
  return captures[name]().map((packet, index) => ({...packet, number: index + 1}));
}
