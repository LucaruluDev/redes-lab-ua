import assert from 'node:assert/strict';
import test from 'node:test';
import { checkFields, createExam, gradeItem } from '../src/examen2/assessment.js';
import { examDefaults } from '../src/examen2/config.js';
import { exercises, questions } from '../src/examen2/data.js';
import { labCapture, routePacket, routingTables } from '../src/examen2/lab-engine.js';
import { emptyProgress, validateProgress } from '../src/progress.js';
import { assessmentKey, assessmentRevision } from '../src/revisions.js';
import { emptyStudy, validateStudy } from '../src/study-progress.js';

const exercise = id => exercises.find(entry => entry.id === id);
const marks = (id, values) => checkFields(exercise(id), values).map(result => result.correct);

test('acepta formas equivalentes de los filtros de visualización y rechaza condiciones diferentes o mal formadas', () => {
  assert.deepEqual(marks('E2-X3-002', ['(udp.port eq 7)', 'udp.dstport==7']), [true, true]);
  assert.deepEqual(marks('E2-X3-002', ['(0x7 eq udp.port)', 'udp.dstport==07']), [true, true]);
  assert.deepEqual(marks('E2-X3-002', ['UDP.PORT == 7', 'udp.srcport == 7']), [false, false]);
  const filter = 'tcp.flags.ack == False and (ip.dst eq 203.0.113.92 && tcp.flags.syn == True)';
  assert.deepEqual(marks('E2-X4-005', [filter]), [true]);
  for (const invalid of [filter.replace('False', 'True'), filter.replace(' and ', ' || '), filter.slice(0, -1), filter.replace('203.0.113.92', '203.0.113.93'), filter.replace('tcp.flags.syn == True', 'tcp.flags.syn')]) {
    assert.deepEqual(marks('E2-X4-005', [invalid]), [false], invalid);
  }
});

test('iPerf distingue mayúsculas y verifica la tasa en bit/s; B y b son magnitudes distintas', () => {
  assert.deepEqual(marks('E2-X3-017', ['-u', '-b 2000000', '-t 8']), [true, true, true]);
  assert.deepEqual(marks('E2-X3-017', ['-U', '-B 2000000', '-T 8']), [false, false, false]);
  assert.deepEqual(marks('E2-X3-006', ['32 B', '668 B', '1536 B']), [true, true, true]);
  assert.deepEqual(marks('E2-X3-006', ['32 b', '668 b', '1536 b']), [false, false, false]);
});

test('un sorteo pequeño favorece un bloque de mayor peso, respeta exclusiones y un índice inválido no penaliza', () => {
  const settings = { ...examDefaults(), count: 1, writtenPercent: 0, distribution: 'custom',
    weights: { 'p3-1': 1, 'p3-2': 10, 'p4-1': 0 }, wrongPenalty: 2 };
  const [picked] = createExam(questions, exercises, settings, pool => [...pool]);
  assert.equal(picked.topic, 'p3-2');
  const grade = gradeItem(picked, picked.options.length, settings);
  assert.equal(grade.given, null);
  assert.equal(grade.points, 0);
});

test('las versiones nuevas conservan los resultados históricos y marcadores en copias de progreso', () => {
  const first = emptyProgress();
  const id = 'B6-012';
  first.answers[id] = { correct: 0, wrong: 1, lastCorrect: false };
  first.answers[assessmentKey(id)] = { correct: 1, wrong: 0, lastCorrect: true };
  first.bookmarks.push(id);
  assert.deepEqual(validateProgress(first), first);
  const study = emptyStudy();
  const ex = exercise('E2-X3-017');
  const result = gradeItem(ex, ['-u', '-b 2000000', '-t 8'], examDefaults());
  assert.equal(result.revision, assessmentRevision(ex.id));
  const {revision, ...past} = {...result, given: ['-U', '-B 2000000', '-T 8']};
  study.second.completed.push(ex.id, assessmentKey(ex.id));
  study.second.exams.push(
    { date: '2026-12-10T12:00:00Z', score: 100, items: [past], expired: false },
    { date: '2026-12-11T12:00:00Z', score: 100, items: [result], expired: false },
  );
  assert.deepEqual(validateStudy(study), study);
});

test('la agregación amplia preserva las 5 LAN y descarta en R1 una dirección sobrante que coincide en R2', () => {
  const expected = new Map([[0, 'R1'], [1, 'R1'], [2, 'R1'], [8, 'R2'], [9, 'R3']]);
  for (const router of Object.keys(routingTables)) {
    for (const [subnet, endpoint] of expected) {
      for (let host = 2; host <= 254; host++) {
        const legs = routePacket({ startRouter: router, destination: `10.77.${subnet}.${host}`, ttl: 4 });
        assert.equal(legs.at(-1).router, endpoint);
        assert.equal(legs.at(-1).action, 'entrega por enlace directo');
        assert.equal(new Set(legs.map(leg => leg.router)).size, legs.length);
      }
    }
  }
  assert.deepEqual(routePacket({ startRouter: 'R2', destination: '10.77.99.1', ttl: 5 }).map(leg => [leg.router, leg.action]), [['R2', 'reenvío'], ['R1', 'sin ruta']]);
});

test('DHCP difunde en la LAN del ejemplo y conserva chaddr al llevar la respuesta al relay', () => {
  const [release, discover, offer, , request, ack] = labCapture('lan');
  assert.equal(release.dhcp.broadcast, 0);
  assert.notEqual(release.ethDst, 'ff:ff:ff:ff:ff:ff');
  assert.equal(release.dhcp.ciaddr, release.ipSrc);
  for (const packet of [discover, offer, request, ack]) {
    assert.equal(packet.dhcp.broadcast, 1);
    assert.equal(packet.ethDst, 'ff:ff:ff:ff:ff:ff');
    assert.equal(packet.dhcp.chaddr, discover.ethSrc);
  }
  assert.equal(offer.dhcp.yiaddr, ack.dhcp.yiaddr);
  for (const packet of labCapture('relay').filter(packet => [2, 5].includes(packet.dhcp.type))) {
    assert.equal(packet.dhcp.broadcast, 1);
    assert.equal(packet.ipDst, packet.dhcp.giaddr);
    assert.equal(packet.udp.dst, 67);
    assert.equal(packet.dhcp.chaddr, discover.ethSrc);
  }
});
