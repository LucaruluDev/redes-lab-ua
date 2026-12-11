import assert from 'node:assert/strict';
import test from 'node:test';
import { checkFields } from '../src/examen2/assessment.js';
import { questions } from '../src/examen2/practica3.js';
import { specificTransport } from '../src/examen2/specific-transport.js';

const [syn, udp, ack] = specificTransport;

function verify(block, expected) {
  assert.equal(block.exercises.length, expected.length);
  block.exercises.forEach((exercise, index) => {
    const answers = expected[index].map(String);
    assert.equal(exercise.fields.length, answers.length, exercise.id);
    for (const [position, result] of checkFields(exercise, answers).entries()) {
      assert.equal(result.correct, true, `${exercise.id}, ${exercise.fields[position].label}: ${result.given}`);
    }
    assert.ok(checkFields(exercise, answers.map(() => '?')).every(result => !result.correct), exercise.id);
  });
}

function lastAcknowledgedPosition(sequence, octets) {
  return Number(BigInt.asUintN(32, BigInt(sequence) + BigInt(octets)));
}

test('preparación de transporte: resuelve los ocho casos de llegada del SYN y capacidad TCP', () => {
  const mss = mtu => mtu - 40;
  // RFC 9293 §3.7.1, MMS_S es la capacidad aportada por la capa IP a TCP.
  const effective = (remoteMss, pmtu, ipHeader = 20, tcpHeader = 20) => Math.min(remoteMss + 20, pmtu - 20) - tcpHeader - (ipHeader - 20);
  const firstOptionLimit = effective(800, 1400, 24, 32);
  const otherOptionLimit = effective(900, 1040, 24, 28);
  verify(syn, [
    ['[SYN, ACK]', 8080, mss(1000)],
    ['RST + ACK', 0, 'No'],
    ['No hay respuesta', 'No'],
    [mss(1500), effective(mss(1500), 1500, 20, 32)],
    [mss(1500), mss(1280), effective(mss(1280), 1100), effective(mss(1500), 1250)],
    [24 + 32 - 40, firstOptionLimit, 24 + 32 + firstOptionLimit],
    ['SYN / ACK', 'RST,ACK', 'Ninguna'],
    [mss(1200), otherOptionLimit, effective(mss(1200), 1100), 24 + 28 + otherOptionLimit],
  ]);
  assert.equal(effective(960, 920, 20, 32), 868);
  assert.equal(checkFields(syn.exercises[1], ['RST', 0, 'No'])[0].correct, false);
  assert.equal(checkFields(syn.exercises[5], ['16 B', '800 B', '840 B'])[1].correct, false);
});

test('preparación de transporte: verifica carga, cabeceras, relleno, Ethernet y fragmentos de los nueve casos UDP', () => {
  function independentFragments(totalPayload, mtu, firstHeader, subsequentHeader = firstHeader) {
    let remaining = totalPayload;
    let previous = 0;
    const output = [];
    while (remaining > 0) {
      const header = output.length ? subsequentHeader : firstHeader;
      let payload = remaining;
      while (payload + header > mtu || (payload < remaining && (payload & 7) !== 0)) payload--;
      assert.ok(payload > 0);
      output.push({ payload, length: payload + header, offset: previous >>> 3, mf: Number(payload < remaining) });
      previous += payload;
      remaining -= payload;
    }
    return output;
  }

  const [f1000, tail1000] = independentFragments(1000, 1000, 20);
  const [, middle, tail] = independentFragments(1768, 620, 20);
  const [options, next, final] = independentFragments(1304, 620, 28, 20);
  const lastOffset = 97 << 3;
  const reassembled = lastOffset + 268 - 20;
  verify(udp, [
    [1000 - 8, 1000 + 20, 0x11, 1000 + 20 + 14],
    [7 << 2, 744 - (7 << 2), 744 - (7 << 2) - 8, 744 + 18],
    [1252 + 8, 1252 + 8 + 20, 0],
    [6 + 8, 6 + 8 + 20, 46 - (6 + 8 + 20), 46 + 18],
    [f1000.length, tail1000.length, tail1000.offset, f1000.mf, tail1000.mf],
    [middle.length, middle.offset, tail.length, tail.offset, tail.mf],
    [1240 + 20, 0, 3, 4],
    [lastOffset, reassembled, reassembled - 8, 'No'],
    [options.payload, next.offset, final.offset, final.length],
  ]);
  assert.ok(1252 + 8 + 20 <= 1280);
  assert.ok(1240 + 20 > 1100);
  assert.equal(f1000.payload + tail1000.payload, 1000);
  assert.equal(checkFields(udp.exercises[0], ['992 bytes', '1020 B', '0x11', '1034 B']).every(result => result.correct), true);
});

test('preparación de transporte: resuelve las doce trazas SEQ/ACK de forma independiente', () => {
  function advance(received, sequence, count) {
    for (let i = 0; i < count; i++) received.add(lastAcknowledgedPosition(sequence, i));
  }

  function nextGap(received, firstMissing) {
    let candidate = firstMissing;
    while (received.has(candidate)) candidate = lastAcknowledgedPosition(candidate, 1);
    return candidate;
  }

  const received = new Set();
  advance(received, 3600, 130);
  const firstGap = nextGap(received, 3500);
  advance(received, 3500, 100);
  const secondGap = nextGap(received, 3500);
  const aBeforeFin = lastAcknowledgedPosition(1, 240);
  const bBeforeFin = lastAcknowledgedPosition(1, 55);
  const finData = 196 - (6 + 8) * 4;
  const optionData = 1120 - (7 + 9) * 4;
  verify(ack, [
    [lastAcknowledgedPosition(0, 1), 8080, 49162],
    [24000, lastAcknowledgedPosition(24000, 309), lastAcknowledgedPosition(24000, 310)],
    [0, lastAcknowledgedPosition(4521, 0), 'No'],
    [lastAcknowledgedPosition(22100, 1), 'ACK'],
    [finData, lastAcknowledgedPosition(5000, finData + 1)],
    [optionData, lastAcknowledgedPosition(6500, optionData)],
    [1, 1, 1, lastAcknowledgedPosition(300000, 1)],
    [lastAcknowledgedPosition(11000, 220), lastAcknowledgedPosition(11000, 220 + 180)],
    [firstGap, secondGap, 3600 - firstGap],
    [lastAcknowledgedPosition(4294967280, 47), lastAcknowledgedPosition(4294967280, 48)],
    [aBeforeFin, aBeforeFin, bBeforeFin, lastAcknowledgedPosition(aBeforeFin, 1), lastAcknowledgedPosition(bBeforeFin, 1)],
    [lastAcknowledgedPosition(760, 80), Math.max(900, lastAcknowledgedPosition(760, 80)), 321],
  ]);
  assert.equal(lastAcknowledgedPosition(4100, 112 - (6 + 8) * 4 + 1), 4157);
  assert.equal(checkFields(ack.exercises[2], [0, 4521, 'Sí'])[2].correct, false);
});

test('preparación de transporte: referencias a preguntas auditadas y consistencia de las capturas', () => {
  const bank = new Set(questions.map(question => question.id));
  const ids = specificTransport.flatMap(block => block.questionIds);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(id => bank.has(id)));
  for (const exercise of ack.exercises) {
    const { capture } = exercise;
    assert.ok(capture.title.startsWith('Wireshark simulado'), exercise.id);
    assert.ok(capture.rows.length && capture.rows.every(row => row.length === capture.columns.length), exercise.id);
    if (!capture.layers.length) continue;
    const ip = Object.fromEntries(capture.layers[0].fields);
    const tcp = Object.fromEntries(capture.layers[1].fields);
    const headerSize = value => Number.parseInt(value, 10);
    const total = headerSize(ip['Total Length']);
    const ipHeader = headerSize(ip['Header Length (IHL)']);
    const tcpHeader = headerSize(tcp['Header Length']);
    assert.equal(ipHeader % 4, 0);
    assert.equal(tcpHeader % 4, 0);
    assert.ok(total >= ipHeader + tcpHeader);
    if (tcp['TCP Segment Len'] !== '—') assert.equal(total - ipHeader - tcpHeader, headerSize(tcp['TCP Segment Len']));
    assert.ok(capture.rows[0][4].includes(`${tcp['Source Port']} → ${tcp['Destination Port']}`));
    assert.ok(capture.rows[0][4].includes(`Seq=${tcp['Sequence Number']} Ack=${tcp['Acknowledgment Number']}`));
  }
});
