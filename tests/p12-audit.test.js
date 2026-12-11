import test from 'node:test';
import assert from 'node:assert/strict';
import { filterPackets } from '../src/engine.js';
import { emptyProgress, exportProgress, grade, validateProgress } from '../src/progress.js';
import { questions } from '../src/questions.js';

test('el filtro del banco identifica el protocolo IPv4 incluso sin cabecera ICMP visible', () => {
  const question = questions.find(q => q.id === 'B6-012');
  const packets = [
    { ipSrc: '192.0.2.10', ipDst: '192.0.2.20', ipProto: 1, icmpType: 8, icmpCode: 0 },
    { ipSrc: '192.0.2.10', ipDst: '192.0.2.20', ipProto: 1 },
    { ipSrc: '192.0.2.10', ipDst: '192.0.2.20', ipProto: 17 },
    { arp: { op: 1 } },
  ];
  assert.deepEqual(filterPackets(packets, question.options[question.answer]), [packets[2]]);
});

test('los formatos de los campos escritos aceptan equivalencias y distinguen errores de blancos', () => {
  const items = [
    { id: 'F-offset', topic: 4, kind: 'text', expected: '185', answerFormat: 'integer' },
    { id: 'F-mf', topic: 4, kind: 'text', expected: '0', answerFormat: 'integer' },
    { id: 'H-mac', topic: 2, kind: 'text', expected: '02:00:00:00:10:01', answerFormat: 'mac' },
  ];
  for (const mac of [' 02:00:00:00:10:01 ', '02-00-00-00-10-01', '0200.0000.1001', '020000001001']) {
    assert.equal(grade(items, { 0: ' +0185 ', 1: '00', 2: mac }).correct, 3);
  }
  const result = grade(items, { 0: '0xB9', 1: '  ', 2: '02-00:00:00:10:01' });
  assert.equal(result.correct, 0);
  assert.equal(result.wrong, 2);
  assert.equal(result.blank, 1);
  assert.equal(result.details[1].given, null);
});

test('una revisión conserva sus criterios de corrección tras exportar e importar', () => {
  const original = {
    id: 'F-offset', topic: 4, kind: 'text', prompt: 'Offset del último fragmento',
    expected: '185', explanation: 'Los 1480 bytes previos ocupan 185 unidades.',
  };
  const exams = [original, { ...original, answerFormat: 'integer' }].map(item => ({
    score: 0, date: '2026-10-29T12:00:00.000Z', review: { items: [item], answers: { 0: '0185' } },
  }));
  const restored = validateProgress(JSON.parse(exportProgress({ ...emptyProgress(), exams })));
  assert.deepEqual(restored.exams.map(({ review }) => grade(review.items, review.answers).correct), [0, 1]);
});
