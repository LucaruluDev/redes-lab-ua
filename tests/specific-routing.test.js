import assert from 'node:assert/strict';
import test from 'node:test';
import { checkFields } from '../src/examen2/assessment.js';
import { questions } from '../src/examen2/data.js';
import { specificRouting } from '../src/examen2/specific-routing.js';

const [block] = specificRouting;
const V4_MASK = (1n << 32n) - 1n;

function ipv4(value) {
  assert.match(value, /^\d{1,3}(?:\.\d{1,3}){3}$/u);
  return value.split('.').map(Number).reduce((word, octet) => {
    assert.ok(octet >= 0 && octet <= 255);
    return (word << 8n) | BigInt(octet);
  }, 0n);
}

function interval(prefix) {
  const [address, length] = String(prefix).split('/');
  const bits = Number(length);
  assert.ok(Number.isInteger(bits) && bits >= 0 && bits <= 32);
  const hostBits = (1n << BigInt(32 - bits)) - 1n;
  const mask = V4_MASK ^ hostBits;
  const start = ipv4(address) & mask;
  return { start, end: start | hostBits, bits };
}

const contains = ({ start, end }, address) => address >= start && address <= end;

function visibleTopology(exercise) {
  const links = new Map();
  for (const [name, router, port, address, length] of exercise.context.rows) {
    const network = interval(`${address}/${length}`);
    const old = links.get(name);
    const interfaces = old?.interfaces ?? [];
    assert.ok(contains(network, ipv4(address)) && ipv4(address) !== network.start && ipv4(address) !== network.end);
    if (old) assert.deepEqual(network, old.network);
    assert.ok(!interfaces.some(other => other.router === router || other.address === address));
    interfaces.push({ router, port, address });
    links.set(name, { name, network, interfaces });
  }
  assert.equal(new Set([...links.values()].flatMap(link => link.interfaces.map(iface => iface.address))).size, exercise.context.rows.length);
  for (const link of links.values()) {
    if (link.name.startsWith('LAN ')) assert.equal(link.interfaces.length, 1);
    else {
      assert.equal(link.interfaces.length, 2);
      assert.equal(link.network.bits, 30);
    }
  }
  const entries = [...links.values()];
  for (let index = 0; index < entries.length; index++) {
    for (const other of entries.slice(index + 1)) {
      const { network } = entries[index];
      assert.ok(network.end < other.network.start || network.start > other.network.end, 'links cannot overlap');
    }
  }
  return links;
}

function answerTables(exercise, links) {
  return Object.fromEntries(exercise.answerTables.map(table => {
    const router = table.title.split(' ').at(-1);
    assert.deepEqual(table.headers, ['Destino/máscara', 'Puerta de enlace']);
    const entries = table.rows.map(([destinationIndex, gatewayIndex]) => {
      const prefix = exercise.fields[destinationIndex].answers[0];
      const range = interval(prefix);
      assert.equal(ipv4(prefix.split('/')[0]), range.start, 'destination must be canonical network address');
      const gateway = exercise.fields[gatewayIndex].answers[0];
      const connected = [...links.values()].filter(link => link.interfaces.some(iface => iface.router === router));
      const segment = connected.find(link => link.interfaces.some(iface => iface.address === gateway));
      assert.ok(segment, `${router} must use a reachable next hop: ${gateway}`);
      const next = segment.interfaces.find(iface => iface.address === gateway).router;
      const outgoing = segment.interfaces.find(iface => iface.router === router).port;
      if (next === router) assert.deepEqual(range, segment.network, 'direct row matches its local link');
      if (next !== router) {
        assert.equal(segment.interfaces.length, 2);
        assert.notEqual(range.bits === 0 && router === 'R1', true, 'hub has no default route');
      }
      return { prefix, range, gateway, next, outgoing };
    });
    const directLinks = [...links.values()].filter(link => link.interfaces.some(iface => iface.router === router));
    assert.deepEqual(entries.filter(entry => entry.next === router).map(entry => entry.range), directLinks.map(link => link.network));
    const remote = entries.filter(entry => entry.next !== router && entry.range.bits > 0);
    assert.ok(remote.every((entry, index) => !index || entry.range.start >= remote[index - 1].range.start), 'remote rows in task order');
    return [router, entries];
  }));
}

function select(routes, key) {
  return routes.reduce((best, entry) => {
    if (!contains(entry.range, key)) return best;
    if (best) assert.notEqual(best.range.bits, entry.range.bits, 'exercise cannot require ambiguous equal-prefix selection');
    return best && best.range.bits > entry.range.bits ? best : entry;
  }, null);
}

function follow(tables, start, destination, ttl = 9) {
  const routers = [];
  let router = start;
  const key = typeof destination === 'bigint' ? destination : ipv4(destination);
  while (ttl > 0) {
    routers.push(router);
    const entry = select(tables[router], key);
    if (!entry) return { routers, outcome: 'sin ruta' };
    if (--ttl === 0) break;
    if (entry.next === router) return { routers, outcome: 'entrega' };
    router = entry.next;
  }
  return { routers, outcome: 'TTL agotado' };
}

test('encaminamiento específico referencia ID del test auditado y presenta doce variantes distintas', () => {
  assert.equal(block.id, 'rutas');
  assert.equal(block.exercises.length, 12);
  assert.equal(new Set(block.exercises.map(exercise => exercise.prompt)).size, 12);
  assert.ok(new Set(block.exercises.map(exercise => exercise.difficulty)).size === 3);
  assert.ok(block.questionIds.every(id => questions.some(question => question.id === id && question.topic === 'p4-2')));
  assert.ok(block.questionIds.length >= 10);
});

for (const exercise of block.exercises) {
  test(`encaminamiento independiente de ${exercise.id} · ${exercise.title}`, () => {
    const allIndexes = exercise.answerTables.flatMap(table => table.rows.flat());
    assert.deepEqual(allIndexes, Array.from({ length: allIndexes.length }, (_, index) => index));
    assert.ok(exercise.fields.length > allIndexes.length && exercise.fields.length <= 40);
    const preferred = exercise.fields.map(field => field.answers[0]);
    assert.ok(checkFields(exercise, preferred).every(field => field.correct));
    assert.ok(checkFields(exercise, preferred.map(() => '??')).every(field => !field.correct));
    for (const [index, field] of exercise.fields.entries()) {
      for (const variant of field.answers) {
        const submission = []; submission[index] = variant;
        assert.equal(checkFields(exercise, submission)[index].correct, true, field.label);
      }
      assert.ok(field.feedback);
    }

    const links = visibleTopology(exercise);
    const tables = answerTables(exercise, links);
    const { path, allowDefault, fault, probe } = exercise.routingModel;
    const lans = [...links.values()].filter(link => link.name.startsWith('LAN '));
    const findLan = address => lans.find(lan => contains(lan.network, ipv4(address)));
    const from = findLan(path.from).interfaces[0].router;
    const to = findLan(path.to).interfaces[0].router;
    assert.deepEqual(follow(tables, from, path.to), { routers: path.expected, outcome: 'entrega' });
    assert.deepEqual(follow(tables, to, path.from), { routers: [...path.expected].reverse(), outcome: 'entrega' });
    assert.ok(exercise.solution.includes(path.expected.join(' → ')));
    assert.ok(exercise.fields[allIndexes.length].answers.includes(path.expected.join(' → ')));
    for (const [router, entries] of Object.entries(tables)) {
      const directLan = lans.filter(lan => lan.interfaces[0].router === router);
      for (const entry of entries.filter(route => route.next !== router)) {
        if (entry.range.bits === 0) { assert.ok(allowDefault); continue; }
        assert.ok(!directLan.some(lan => contains(entry.range, lan.network.start)), 'summary does not swallow own LAN');
        const totalRange = entry.range.end - entry.range.start + 1n;
        const represented = lans.filter(lan => contains(entry.range, lan.network.start) && contains(entry.range, lan.network.end));
        assert.equal(represented.reduce((sum, lan) => sum + lan.network.end - lan.network.start + 1n, 0n), totalRange, `extra addresses in ${entry.prefix}`);
      }
    }
    for (const lan of lans) {
      const start = lan.interfaces[0].router;
      for (const peer of lans) {
        if (peer === lan) continue;
        for (const destination of [peer.network.start + 2n, peer.network.end - 1n]) {
          const result = follow(tables, start, destination);
          assert.equal(result.outcome, 'entrega', `${lan.name} → ${peer.name}`);
          assert.equal(result.routers.at(-1), peer.interfaces[0].router, `${lan.name} → ${peer.name}`);
        }
      }
    }

    if (probe) {
      let actual;
      if (probe.kind === 'broadcast') actual = links.get(probe.link).network.end;
      else if (probe.kind === 'outcome') actual = follow(tables, probe.start, probe.destination).outcome;
      else {
        const selected = select(tables[probe.start], ipv4(probe.destination));
        actual = selected[{ port: 'outgoing', gateway: 'gateway', prefix: 'prefix' }[probe.kind]];
      }
      assert.equal(actual, probe.kind === 'broadcast' ? ipv4(probe.expected) : probe.expected);
      assert.ok(exercise.fields.at(-1).answers.includes(probe.expected));
    }
    if (fault) {
      const altered = structuredClone(tables);
      const entry = altered[fault.router].find(row => row.prefix === fault.prefix);
      assert.ok(entry);
      if (fault.wrongGateway) {
        const candidate = [...links.values()].flatMap(link => link.interfaces).find(iface => iface.address === fault.wrongGateway);
        assert.ok(candidate);
        entry.next = candidate.router;
      } else altered[fault.router] = altered[fault.router].filter(row => row !== entry);
      const result = follow(altered, fault.inverse ? to : from, fault.inverse ? path.from : path.to);
      assert.deepEqual(result.routers.slice(0, fault.path.length), fault.path);
      assert.equal(result.outcome, fault.outcome);
    }
  });
}
