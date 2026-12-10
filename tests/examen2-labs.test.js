import assert from 'node:assert/strict';
import test from 'node:test';
import {filterPackets} from '../src/engine.js';
import {inspectFilter, labCapture, routePacket, routingTables, simulatePmtud, translatePat} from '../src/examen2/lab-engine.js';
import {labCount} from '../src/examen2/labs.js';

test('Exam 2 offers four independent labs', () => {
  assert.equal(labCount, 4);
});

test('PMTUD drops the oversized DF packet, then resegments without allocating new sequence numbers', () => {
  const {trace, firstPayload, firstDelivered, needsIcmp} = simulatePmtud({bytes: 1800, receiverMss: 1460, bottleneckMtu: 1000});
  assert.equal(firstPayload, 1460);
  assert.equal(needsIcmp, true);
  assert.equal(firstDelivered, 960);
  assert.deepEqual(trace.slice(0, 3).map(p => [p.tcp.syn, p.tcp.ackFlag, p.tcp.seq, p.tcp.ack]), [[1, 0, 1000, undefined], [1, 1, 7000, 1001], [0, 1, 1001, 7001]]);
  const [discarded, error, retry, ack, final, lastAck] = trace.slice(3);
  assert.deepEqual([discarded.df, discarded.total, discarded.dropped], [1, 1500, true]);
  assert.deepEqual([error.icmpType, error.icmpCode, error.nextMtu, error.quoted], [3, 4, 1000, discarded]);
  assert.deepEqual([retry.tcp.seq, retry.tcp.payload, retry.total], [1001, 960, 1000]);
  assert.deepEqual([ack.tcp.ack, final.tcp.seq, final.tcp.payload, lastAck.tcp.ack], [1961, 1961, 840, 2801]);
  assert.equal(trace.filter(packet => packet.tcp?.syn).length, 2);
});

test('PMTUD accounts for smaller MSS, small transfers and IPv4 header space', () => {
  const reducedMss = simulatePmtud({bytes: 1800, receiverMss: 100, bottleneckMtu: 200});
  assert.equal(reducedMss.needsIcmp, false);
  assert.equal(reducedMss.firstDelivered, 100);
  const reducedMtu = simulatePmtud({bytes: 1800, receiverMss: 1460, bottleneckMtu: 200});
  assert.equal(reducedMtu.firstDelivered, 160);
  const shortTransfer = simulatePmtud({bytes: 10, receiverMss: 1460, bottleneckMtu: 200});
  assert.equal(shortTransfer.needsIcmp, false);
  assert.equal(shortTransfer.firstDelivered, 10);
  assert.throws(() => simulatePmtud({bytes: 10, receiverMss: 1460, bottleneckMtu: 67}), /MTU/);
});

test('routing tables respect the three budgets and reach every LAN without a default route', () => {
  assert.deepEqual(Object.values(routingTables).map(table => table.length), [7, 3, 5]);
  for (const [router, table] of Object.entries(routingTables)) {
    assert.ok(table.every(route => route.prefix > 0));
    for (const [network, link] of [[0, 'A'], [1, 'B'], [2, 'E'], [8, 'C'], [9, 'D']]) {
      const last = routePacket({startRouter: router, destination: `10.77.${network}.60`, ttl: 4}).at(-1);
      assert.equal(last.chosen.link, link);
      assert.equal(last.action, 'entrega por enlace directo');
    }
  }
});

test('routing selects the most specific prefix, decrements TTL and handles no-route or local delivery', () => {
  const through = routePacket({startRouter: 'R2', destination: '10.77.9.36', ttl: 3});
  assert.deepEqual(through.map(step => [step.router, step.remainingTtl, step.chosen.nextHop]), [['R2', 3, '10.77.50.1'], ['R1', 2, '10.77.50.6'], ['R3', 1, undefined]]);
  assert.equal(through.at(-1).action, 'TTL agotado');
  const connected = routePacket({startRouter: 'R2', destination: '10.77.8.37', ttl: 2})[0];
  assert.deepEqual(connected.matches.map(route => route.prefix), [24, 16]);
  assert.equal(connected.action, 'entrega por enlace directo');
  assert.equal(routePacket({startRouter: 'R2', destination: '10.77.8.1', ttl: 1})[0].action, 'entrega en el router');
  assert.equal(routePacket({startRouter: 'R2', destination: '203.0.113.12', ttl: 80})[0].action, 'sin ruta');
  assert.throws(() => routePacket({startRouter: 'R2', destination: '10.77.256.1', ttl: 80}), /Octeto/);
});

test('PAT applies the lab allocation policy to distinct tuples and reuses an existing tuple', () => {
  const flow = {source: '192.168.22.10', sourcePort: 50000, destination: '198.51.100.80', destinationPort: 80};
  const first = translatePat([], flow);
  const second = translatePat(first.entries, {...flow, source: '192.168.22.11'});
  const differentPort = translatePat(second.entries, {...flow, destinationPort: 443});
  const differentHost = translatePat(differentPort.entries, {...flow, destination: '203.0.113.80'});
  const repeated = translatePat(differentHost.entries, flow);
  assert.deepEqual(differentHost.entries.map(entry => entry.publicPort), [4096, 4097, 4098, 4099]);
  assert.equal(repeated.mapping, first.mapping);
  assert.equal(repeated.reused, true);
  assert.equal(repeated.entries.length, 4);
  assert.throws(() => translatePat([], {...flow, sourcePort: 0}), /Puerto/);
});

test('the simulated capture filters TCP, UDP, ICMP and DHCP with the shared parser', () => {
  const tcp = labCapture('tcp');
  assert.deepEqual(inspectFilter(tcp, 'tcp.port == 512 && (tcp.flags.syn == 1 && tcp.flags.ack == 0)').map(p => p.number), [1]);
  assert.equal(inspectFilter(tcp, 'icmp.type == 3 && icmp.code == 4 && icmp.mtu == 1000').length, 1);
  assert.equal(inspectFilter(tcp, 'ip.flags.df == 1 && ip.len == 1500').at(0).event, 'Segmento descartado');
  assert.deepEqual(inspectFilter(labCapture('udp'), 'udp.port == 7').map(p => p.number), [1, 2, 5]);
  assert.equal(inspectFilter(labCapture('udp'), 'icmp && udp').length, 0);
  assert.throws(() => inspectFilter(tcp, 'tcp.flags.syn == 2'), /entre 0 y 1/);
  assert.throws(() => filterPackets(tcp, 'tcp.port == 512'), /Campo no admitido/);
});

test('DHCP traces distinguish client/server transport, option 54 and relay address', () => {
  const lan = labCapture('lan');
  assert.deepEqual(lan.map(p => p.dhcp.type), [7, 1, 2, 2, 3, 5]);
  assert.equal(lan[1].ipDst, '255.255.255.255');
  assert.equal(lan[1].ethDst, 'ff:ff:ff:ff:ff:ff');
  assert.equal(lan[1].dhcp.server, undefined);
  assert.equal(lan[4].dhcp.server, lan[2].dhcp.server);
  assert.equal(lan[5].dhcp.yiaddr, lan[4].dhcp.requested);
  assert.equal(lan[5].dhcp.lease, 3600);
  const relay = labCapture('relay');
  assert.equal(relay.every(p => p.udp.src === 67 && p.udp.dst === 67), true);
  const requests = inspectFilter(relay, 'dhcp.option.dhcp == 3 && dhcp.option.dhcp_server_id == 192.168.40.10');
  assert.equal(requests.length, 2);
  assert.equal(requests[0].ipSrc, requests[0].dhcp.giaddr);
  assert.notEqual(requests[0].ipSrc, requests[0].dhcp.server);
});
