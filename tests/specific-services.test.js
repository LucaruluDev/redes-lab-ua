import assert from 'node:assert/strict';
import { isIPv4 } from 'node:net';
import test from 'node:test';
import { checkFields } from '../src/examen2/assessment.js';
import { questions } from '../src/examen2/practica4.js';
import { specificServices } from '../src/examen2/specific-services.js';

const [nat, dhcp] = specificServices;
const [protocol, outsideClient, insideClient, insideServer, outsideServer] = ['Pro', 'Inside global', 'Inside local', 'Outside local', 'Outside global'];
const parseEndpoint = value => value.split(':');
const ip = value => parseEndpoint(value)[0];
const port = value => Number(parseEndpoint(value)[1]);

function isPrivate(value) {
  const [a, b] = value.split('.').map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

function natTable(exercise) {
  const { headers, rows } = exercise.context;
  assert.deepEqual(headers, [protocol, outsideClient, insideClient, insideServer, outsideServer]);
  return rows.map(row => Object.fromEntries(headers.map((heading, index) => [heading, row[index]])));
}

function findRow(rows, criteria) {
  const matches = rows.filter(row => criteria.every(([key, value]) => row[key] === value));
  assert.equal(matches.length, 1, 'el paquete debe identificar una sola fila');
  return matches[0];
}

function returning(rows, type, from, to) {
  const entry = findRow(rows, [[protocol, type], [outsideServer, from], [outsideClient, to]]);
  return { origin: entry[insideServer], destination: entry[insideClient] };
}

function outbound(rows, type, from, to) {
  const entry = findRow(rows, [[protocol, type], [insideClient, from], [insideServer, to]]);
  return { origin: entry[outsideClient], destination: entry[outsideServer] };
}

function nextFree(occupied) {
  for (let candidate = 4096; candidate <= 65535; candidate++) {
    if (!occupied.has(candidate)) { occupied.add(candidate); return candidate; }
  }
  throw Error('sin puertos libres en la fixture');
}

const resolveNat = new Map([
  ['E2-S4-001', rows => [ip(rows[0][outsideServer]), ip(rows[1][outsideServer]), ip(rows[1][insideClient])]],
  ['E2-S4-002', rows => {
    const packet = returning(rows, 'udp', '203.0.113.111:53', '192.0.2.44:5403');
    return [ip(packet.destination), port(packet.destination), ip(packet.origin)];
  }],
  ['E2-S4-003', rows => ['tcp', 'udp'].map(type => returning(rows, type, '203.0.113.81:443', '198.51.100.112:6100').destination)],
  ['E2-S4-004', rows => ['198.51.100.33:6400', '198.51.100.32:6400'].map(to => returning(rows, 'udp', '203.0.113.123:5000', to).destination)],
  ['E2-S4-005', rows => {
    const first = outbound(rows, 'udp', '10.85.2.15:53010', '203.0.113.55:5353');
    const second = outbound(rows, 'udp', '10.85.2.15:53010', '203.0.113.56:53');
    return [first.origin, second.origin, second.destination];
  }],
  ['E2-S4-006', rows => {
    const entry = findRow(rows, [[protocol, 'udp']]);
    assert.ok(isPrivate(ip(entry[outsideClient])));
    return [ip(entry[insideClient]), ip(entry[outsideServer]), entry[outsideClient], 'no'];
  }],
  ['E2-S4-007', (_rows, exercise) => {
    const [inside, outside] = exercise.tables[0].rows;
    assert.equal(inside[1], 'udp');
    assert.equal(outside[1], 'udp');
    return [outside[2], inside[2], inside[3], outside[3]];
  }],
  ['E2-S4-008', (rows, exercise) => {
    const exterior = ip(rows[0][outsideClient]);
    const occupied = new Set(rows.map(entry => port(entry[outsideClient])));
    const udp = nextFree(occupied);
    occupied.delete(4096);
    const tcp = nextFree(occupied);
    const remotePort = Number(exercise.prompt.match(/SYN TCP .*? a [\d.]+:(\d+)/u)?.[1]);
    return [`${exterior}:${udp}`, `${exterior}:${tcp}`, remotePort];
  }],
  ['E2-S4-009', rows => {
    const sent = outbound(rows, 'udp', '10.77.0.8:33501', '192.0.2.190:5300');
    const reply = returning(rows, 'udp', sent.destination, sent.origin);
    return [sent.origin, sent.destination, reply.origin, reply.destination];
  }],
]);

const message = 'Option 53 · DHCP Message Type';
const xid = 'Transaction ID (xid)';
const mac = 'Client MAC Address (chaddr)';
const client = 'Client IP Address (ciaddr)';
const offered = 'Your IP Address (yiaddr)';
const requested = 'Option 50 · Requested IP Address';
const server = 'Option 54 · DHCP Server Identifier';
const relay = 'Relay Agent IP Address (giaddr)';
const mask = 'Option 1 · Subnet Mask';
const gateway = 'Option 3 · Router';
const lease = 'Option 51 · IP Address Lease Time';
const zero = '0.0.0.0';
const absent = '—';

function packetsFrom({ rows, layers }) {
  return rows.map(([number, seconds, source, destination, displayedProtocol, info]) => {
    const layer = name => Object.fromEntries(layers.find(entry => entry.title === `Trama ${number} · ${name}`).fields);
    const data = layer('DHCP');
    const udp = layer('UDP');
    return { number, seconds: Number(seconds), source, destination, displayedProtocol, info, data, udp, kind: data[message].split(' ')[0] };
  });
}

function matchingAck(request, packets) {
  const matches = packets.filter(candidate => candidate.kind === 'ACK' && candidate.data[xid] === request.data[xid] &&
    candidate.data[mac] === request.data[mac] && (request.data[server] === absent || request.data[server] === candidate.data[server]));
  assert.equal(matches.length, 1, 'debe haber un ACK para la MAC, xid y servidor');
  return matches[0];
}

function expiryTime(clock, duration) {
  const time = new Date(`2000-01-01T${clock}Z`);
  time.setUTCSeconds(time.getUTCSeconds() + duration);
  return time.toISOString().slice(11, 19);
}

const minutes = packet => parseInt(packet.data[lease], 10) / 60;
const resolveDhcp = new Map([
  ['E2-S5-001', ([discover]) => [discover.data[client], discover.data[requested], discover.data[mac], discover.udp['Destination Port']]],
  ['E2-S5-002', packets => {
    const [offer] = packets;
    return [offer.kind, offer.data[offered], offer.data[server], offer.udp['Destination Port'], packets.some(packet => packet.kind === 'ACK') ? 'sí' : 'no'];
  }],
  ['E2-S5-003', packets => {
    const request = packets.find(packet => packet.kind === 'Request');
    const chosen = packets.find(packet => packet.kind === 'Offer' && packet.data[server] === request.data[server]);
    assert.equal(chosen.data[offered], request.data[requested]);
    return [request.data[server], chosen.data[offered], request.destination, request.data[client]];
  }],
  ['E2-S5-004', packets => {
    const ack = matchingAck(packets[0], packets);
    return [ack.data[offered], ack.data[mask], ack.data[gateway], ack.data[server], minutes(ack)];
  }],
  ['E2-S5-005', ([request]) => {
    assert.equal(request.source, request.data[client]);
    assert.notEqual(request.destination, '255.255.255.255');
    return [request.source, client.match(/\(([^)]+)\)/u)[1], request.destination, request.data[requested] === absent ? 'no' : 'sí'];
  }],
  ['E2-S5-006', ([release]) => [release.kind, release.data[client], release.data[server], release.destination === release.data[server] ? 'sí' : 'no']],
  ['E2-S5-007', packets => {
    const request = packets.find(packet => packet.kind === 'Request' && packet.data[mac] === '02:60:2e:00:00:01');
    const ack = matchingAck(request, packets);
    return [ack.number, ack.data[offered], minutes(ack)];
  }],
  ['E2-S5-008', packets => {
    const offers = packets.filter(packet => packet.kind === 'Offer');
    const selected = offers.find(packet => packet.data[server] === '10.180.9.4');
    assert.equal(selected.destination, selected.data[relay]);
    return [selected.destination, selected.data[mac], selected.data[offered], selected.udp['Destination Port'], new Set(offers.map(packet => packet.data[server])).size];
  }],
  ['E2-S5-009', packets => {
    const [discover, offer] = packets;
    return [discover.data[client], discover.data[requested], offer.data[offered], packets.find(packet => packet.kind === 'ACK')?.data[offered] ?? 'no consta'];
  }],
  ['E2-S5-010', (packets, exercise) => {
    const request = packets.find(packet => packet.kind === 'Request');
    const ack = matchingAck(request, packets);
    const clock = exercise.prompt.match(/\d{2}:\d{2}:\d{2}/u)[0];
    return [request.data[server], ack.data[offered], ack.data[gateway], minutes(ack), expiryTime(clock, parseInt(ack.data[lease], 10))];
  }],
]);

for (const exercise of nat.exercises) {
  test(`preparación específica ${exercise.id}: resuelve la tabla PAT por sentidos`, () => {
    const rows = natTable(exercise);
    for (const row of rows) {
      assert.match(row[protocol], /^(?:tcp|udp)$/u);
      for (const key of [outsideClient, insideClient, insideServer, outsideServer]) {
        if (row[key] === '?') continue;
        assert.ok(isIPv4(ip(row[key])) && port(row[key]) > 0 && port(row[key]) <= 65535);
      }
      if (row[insideClient] !== '?') assert.ok(isPrivate(ip(row[insideClient])));
    }
    const values = resolveNat.get(exercise.id)(rows, exercise).map(String);
    assert.deepEqual(exercise.fields.map(field => field.answers[0]), values);
    assert.ok(checkFields(exercise, values).every(field => field.correct));
  });
}

for (const exercise of dhcp.exercises) {
  test(`preparación específica ${exercise.id}: reconstruye la traza DHCP y sus campos`, () => {
    const packets = packetsFrom(exercise.capture);
    for (const packet of packets) {
      const { source, destination, data, udp, kind, displayedProtocol, info } = packet;
      assert.equal(displayedProtocol, 'DHCP');
      assert.ok(isIPv4(source) && isIPv4(destination));
      assert.ok(info.startsWith(kind) && info.endsWith(data[xid]));
      assert.match(data[mac], /^02:(?:[\da-f]{2}:){4}[\da-f]{2}$/u);
      assert.match(data[xid], /^0x[\da-f]{8}$/u);
      const viaRelay = data[relay] !== zero;
      const reply = ['Offer', 'ACK'].includes(kind);
      const expectedPorts = viaRelay ? ['67', '67'] : reply ? ['67', '68'] : ['68', '67'];
      assert.deepEqual([udp['Source Port'], udp['Destination Port']], expectedPorts);
      if (reply) {
        assert.equal(source, data[server]);
        assert.ok(isIPv4(data[offered]) && data[offered] !== zero);
        if (viaRelay) assert.equal(destination, data[relay]);
      } else if (data[client] !== zero) {
        assert.equal(source, data[client]);
        assert.equal(data[requested], absent);
      }
      if (kind === 'ACK') {
        const request = packets.find(candidate => candidate.kind === 'Request' && candidate.data[xid] === data[xid] && candidate.data[mac] === data[mac]);
        assert.ok(request);
        assert.equal(request.data[requested] === absent ? request.data[client] : request.data[requested], data[offered]);
        assert.ok(parseInt(data[lease], 10) > 0);
      }
    }
    const values = resolveDhcp.get(exercise.id)(packets, exercise).map(String);
    assert.deepEqual(exercise.fields.map(field => field.answers[0]), values);
    assert.ok(checkFields(exercise, values).every(field => field.correct));
  });
}

test('preparación NAT y DHCP: reutiliza preguntas existentes y comprueba variantes de escritura', () => {
  for (const block of specificServices) {
    const topics = new Set(block.exercises.map(exercise => exercise.topic));
    assert.ok(block.questionIds.every(id => questions.some(question => question.id === id && topics.has(question.topic))));
    assert.equal(new Set(block.questionIds).size, block.questionIds.length);
    for (const exercise of block.exercises) {
      assert.ok(exercise.source.includes('Práctica 4') && exercise.fields.length >= 2);
      const wrong = checkFields(exercise, exercise.fields.map(() => '??'));
      assert.ok(wrong.every(field => !field.correct && field.feedback));
      for (const [index, field] of exercise.fields.entries()) {
        for (const alternative of field.answers) {
          const sample = exercise.fields.map(entry => entry.answers[0]);
          sample[index] = `  ${alternative.toUpperCase()}  `;
          assert.ok(checkFields(exercise, sample).every(result => result.correct));
        }
      }
    }
  }
});
