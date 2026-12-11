import test from 'node:test';
import assert from 'node:assert/strict';
import {checkFields, gradeItem} from '../src/examen2/assessment.js';
import {exercises} from '../src/examen2/practica4.js';

const exercise = number => exercises.find(item => item.id === `E2-X4-${number}`);

test('PAT and routing accept independently calculated values and reject wrong fields', () => {
  const examples = [
    ['001', ['198.51.100.20:4098', '10.4.3.8:5160', '203.0.113.72:443', '203.0.113.72:443']],
    ['002', ['203.0.113.72:443', '10.4.3.8:5160']],
    ['003', ['4096', '4098', '4096']],
    ['007', ['10.68.9.33/30', '10.68.9.34/30', '10.68.9.35']],
    ['008', ['10.21.8.70', '10.21.8.1', '10.21.8.2', '10.21.8.3']],
    ['009', ['10.75.44.0/22', '10.75.240.1']],
    ['010', ['10.79.4.1', '10.79.244.2', '10.79.0.0/22', '10.79.244.1']],
    ['012', ['10.10.0.0/24', '10.10.9.1']],
    ['013', ['10.2.3.1', '10.2.9.44']],
  ];
  for (const [number, correct] of examples) {
    const item = exercise(number);
    assert.equal(checkFields(item, correct).length, correct.length);
    assert.ok(checkFields(item, correct.map(value => `  ${value}  `)).every(field => field.correct), item.id);
    assert.ok(checkFields(item, correct.map(() => '123.123.123.123')).every(field => !field.correct), item.id);
    assert.ok(checkFields(item, []).every(field => !field.correct), item.id);
  }
});

test('the SYN filter accepts conjunctive variants and rejects broader and narrower filters', () => {
  const item = exercise('005');
  const matching = [
    'ip.dst == 203.0.113.92 && tcp.flags.syn == 1 && tcp.flags.ack == 0',
    '(tcp.flags.ack == false and ip.dst == 203.0.113.92) && tcp.flags.syn == true',
    'tcp.flags.syn eq 1 and (tcp.flags.ack eq 0 and ip.dst eq 203.0.113.92)',
  ];
  for (const input of matching) assert.equal(checkFields(item, [input])[0].correct, true, input);
  const mismatching = [
    'ip.dst == 203.0.113.92 && tcp.flags.syn == 1',
    'ip.dst == 203.0.113.92 && tcp.flags.syn == 1 && tcp.flags.ack == 1',
    'ip.dst == 203.0.113.92 || tcp.flags.syn == 1 && tcp.flags.ack == 0',
    'ip.src == 203.0.113.92 && tcp.flags.syn == 1 && tcp.flags.ack == 0',
    'ip.dst == 203.0.113.92 && tcp.flags.syn == 1 && tcp.flags.ack == 0 && tcp.flags.ack == 1',
    '(ip.dst == 203.0.113.92 && tcp.flags.syn == 1 && tcp.flags.ack == 0',
  ];
  for (const input of mismatching) assert.equal(checkFields(item, [input])[0].correct, false, input);
});

test('the DHCP acquisition trace distinguishes offered and confirmed leases', () => {
  const item = exercise('016');
  const proposals = item.context.rows.filter(row => row[1] === 'Offer');
  assert.deepEqual(proposals.map(row => row[4]), ['51 = 5400 s', '51 = 7200 s']);
  assert.ok(checkFields(item, ['10.9.5.4', '10.9.2.19', ' 120 MIN ']).every(field => field.correct));
  assert.ok(checkFields(item, ['10.9.5.3', '10.9.2.20', '90']).every(field => !field.correct));
});

test('DHCP grading accepts equivalent MAC, duration and message forms and rejects incorrect ones', () => {
  const examples = [
    ['014', ['DHCPDiscover', ' offer ', 'REQUEST', 'Dhcp ack', 'release', '68', '67']],
    ['015', ['0.0.0.0', '255.255.255.255', 'FFFF.FFFF.FFFF']],
    ['017', ['10.4.1.76/24', '10.4.1.1', '10.4.8.53', '2 horas 30 minutos']],
    ['018', ['10.12.3.1', '10.12.8.5', '10.12.3.19']],
    ['020', ['AUSENTE', '10.40.4.6', '180 min', '13:05']],
  ];
  for (const [number, correct] of examples) {
    const item = exercise(number);
    assert.equal(checkFields(item, correct).length, correct.length);
    assert.ok(checkFields(item, correct).every(field => field.correct), item.id);
    assert.ok(checkFields(item, correct.map(() => 'dato incorrecto')).every(field => !field.correct), item.id);
  }
  assert.equal(checkFields(exercise('015'), ['0.0.0.0', '255.255.255.255', 'ff-ff-ff-ff-ff-fe'])[2].correct, false);
  assert.equal(checkFields(exercise('017'), ['', '', '', '2:03'])[3].correct, false);
  assert.equal(checkFields(exercise('020'), ['ausente', '10.40.4.6', '180', '13:03'])[3].correct, false);

  const result = gradeItem(exercise('015'), ['0.0.0.0', '', 'FF-FF-FF-FF-FF-FE'], {
    writtenWeight: 3, wrongPenalty: 0.75,
  });
  assert.equal(result.correct, 1);
  assert.equal(result.total, 3);
  assert.equal(result.points, 0.75);
});
