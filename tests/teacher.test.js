import test from 'node:test';
import assert from 'node:assert/strict';
import { exam2Config, examDefaults, specificDefaults } from '../src/examen2/config.js';
import { specificExercises as bank, specificByType } from '../src/examen2/specific-data.js';
import { selectSpecific, gradeSpecific, failedSlots } from '../src/examen2/specific-assessment.js';
import { checkFields } from '../src/examen2/assessment.js';
import { fieldsFor, compareCriteria } from '../src/examen2/components.js';
import { guide, contrasts } from '../src/examen2/teacher-guide.js';
import { emptyStudy, combinedBackup, readBackup } from '../src/study-progress.js';
import { emptyProgress } from '../src/progress.js';

const item = id => bank.get('E2-S' + id);
const expected = exercise => exercise.fields.map(f => f.answers[0]);
const numbers = id => expected(item(id)).map(Number);
const run = { id: '39e458f0-075c-49df-a2fe-66779c418788', mode: 'screen' };

test('las reglas confirmadas no convierten los pesos ni el número de preguntas en oficiales', () => {
  const { official } = exam2Config;
  assert.equal(official.status, 'partial');
  assert.equal(official.durationMinutes, 45);
  assert.equal(official.wrongPenalty, 0);
  assert.equal(official.questionCount, null);
  assert.equal(official.weights, null);
  assert.equal(official.writtenPercent, null);
  assert.equal(official.specific.types, null);
  assert.equal(specificDefaults().minutes, 45);
  assert.equal(examDefaults().minutes, 45);
  assert.equal(examDefaults().distribution, 'balanced');
});

test('el caso de MTU intermedia distingue anuncio local, recibido, mínimo de clase y límite efectivo', () => {
  assert.deepEqual(numbers('1-101'), [1460,960,960,460,2,140]);
  assert.deepEqual(numbers('1-102'), [2460,2460,2460,2460,2,40]);
  assert.deepEqual(numbers('1-103'), [1560,1360,1360,860,3,180]);
  assert.deepEqual(numbers('1-104'), [1160,1460,1160,1160,2,1160]);
});

test('datos UDP, totales IPv4, desplazamientos, MF e ID se contabilizan por separado', () => {
  assert.deepEqual(numbers('2-101'), [1508,1528,1472,1500,0,0,1,412,28,48,1480,185,0,412]);
  assert.deepEqual(numbers('2-102'), [3008,3028,1472,1500,0,0,1,713,1480,1500,1480,185,1,713,48,68,2960,370,0,713]);
  for (const [id,bytes,mtu] of [['2-103',1800,1000],['2-104',2400,1200]]) {
    const [length,total,...values] = numbers(id);
    assert.equal(length, bytes + 8);
    assert.equal(total, bytes + 28);
    let consumed = 0;
    while (values.length) {
      const [data,ip,offset,encoded,mf] = values.splice(0,6);
      assert.equal(offset, consumed);
      assert.equal(encoded * 8, offset);
      assert.equal(ip, data + (offset ? 20 : 28));
      assert.ok(ip <= mtu);
      assert.equal(mf, Number(values.length > 0));
      consumed += ip - 20;
    }
    assert.equal(consumed, length);
  }
});

test('en las seis capturas se resuelven los dos sentidos y solo se conoce la ventana del emisor', () => {
  const answers = [
    [7001,401,8192,12,400], [31002,9801,16384,20,9800], [501,2101,4096,4,2100],
    [3000,701,12000,0], [9171,301,6400,12], [1301,910,4096,0],
  ];
  answers.forEach(([ack,seq,win,options,...initial], i) => {
    const exercise = item('3-' + (101 + i));
    assert.deepEqual(expected(exercise), [ack,seq,win,'desconocida',options,...initial].map(String));
    assert.equal(checkFields(exercise, [ack,seq,win,win])[3].correct, false);
    assert.equal(exercise.capture.layers[1].fields.at(-1)[1] * 4, options + 20);
  });
});

test('cada tabla P4S2 combina datos dados, tres huecos e interfaz adicional', () => {
  const answers = [
    ['10.61.4.0','255.255.255.0','10.61.252.2','p12'],
    ['10.62.9.64','255.255.255.128','10.62.252.13','p21'],
    ['10.63.8.192','255.255.255.224','10.63.252.42','p12'],
    ['10.64.4.160','255.255.255.192','10.64.252.105','p21'],
  ];
  answers.forEach((values, i) => {
    const exercise = item('6-' + (101 + i));
    assert.deepEqual(expected(exercise), values);
    assert.deepEqual(exercise.answerTables[0].headers, ['Destino','Máscara','Puerta de enlace']);
    assert.equal(fieldsFor(exercise, exercise.id).match(/given-cell/g).length, 6);
    assert.equal(fieldsFor(exercise, exercise.id, [], false, true).match(/____/g).length, 3);
    assert.ok(exercise.diagram.items.length);
  });
});

test('el repaso enlaza variantes reales y documenta cada discrepancia', () => {
  const notes = new Set();
  for (const unit of guide) {
    assert.ok(unit.ids.length >= 2 && unit.examples.length && unit.formula);
    for (const id of unit.ids) assert.ok(item(id), id);
    for (const key of unit.notes) notes.add(key);
  }
  assert.deepEqual(notes, new Set(Object.keys(contrasts)));
  for (const key of notes) {
    const html = compareCriteria([key]);
    assert.match(html, /Criterio explicado en clase/);
    assert.match(html, /Funcionamiento técnicamente correcto/);
    assert.match(html, /rfc-editor.org/);
  }
});

test('los test admiten una sola elección correcta y se pueden resolver también en papel', () => {
  const tests = [...bank.values()].filter(x => x.choices);
  assert.equal(tests.length,20);
  for (const exercise of tests) {
    const choices = exercise.choices;
    assert.equal(new Set(choices).size,4);
    assert.equal(choices.filter(option => checkFields(exercise,[option])[0].correct).length,1);
    const paper = fieldsFor(exercise, exercise.id, [], false, true);
    assert.ok(choices.every(choice => paper.includes(choice)));
    const resumed = fieldsFor(exercise, exercise.id, [choices[2]]);
    assert.equal(resumed.match(/ checked/g).length,1);
    assert.ok(resumed.includes('value="' + choices[2] + '" checked'));
  }
  assert.match(expected(item('1-204'))[0],/Rechazar/);
  assert.match(expected(item('4-202'))[0],/cuádruplas/);
  assert.match(expected(item('5-201'))[0],/Todavía/);
});

test('cada intento mezcla test y ejercicios, rota variantes y conserva el progreso de 2.2', () => {
  let previous = [];
  for (let i=0; i<30; i++) {
    const slots = selectSpecific(specificDefaults().types,specificByType,previous);
    assert.equal(slots.length,13);
    const entries = slots.map(slot => bank.get(slot.id));
    assert.equal(entries.filter(x => x.choices).length,6);
    assert.equal(entries.filter(x => x.capture).length,3);
    assert.ok(entries.some(x => x.formatId === 'nat-pat' && x.context));
    assert.ok(entries.some(x => x.formatId === 'dhcp' && x.capture));
    for (const name of ['partial','fragment','mss','opening','data']) assert.ok(entries.some(x => x.pool === name));
    assert.equal(new Set(slots.map(slot => slot.id)).size,13);
    assert.ok(slots.every(slot => !previous.includes(slot.id)));
    previous = slots.map(slot => slot.id);
  }
  const slots = selectSpecific(specificDefaults().types,specificByType);
  const answers = Object.fromEntries(slots.map(({ id }) => [id,expected(bank.get(id))]));
  assert.equal(gradeSpecific({...run, slots, answers},bank).score,100);
  const wrong = slots.find(slot => bank.get(slot.id).choices);
  answers[wrong.id] = ['error'];
  const result = gradeSpecific({...run, slots, answers},bank);
  assert.equal(result.score,95);
  assert.equal(result.items.find(x => x.id === wrong.id).points,0);
  assert.deepEqual(failedSlots(result),[wrong]);
  const study = emptyStudy();
  const old = item('6-006');
  study.second.specific.attempts[old.id] = {correct:2,total:old.fields.length};
  study.second.specific.exams.push(result);
  assert.deepEqual(readBackup(combinedBackup(emptyProgress(),study),emptyStudy()).study,study);
  assert.equal([...bank.values()].filter(x => !x.pool).length,60);
});
test('R2 elige el vecino de cada red y la interfaz local según el destino', () => {
  assert.deepEqual(expected(item('6-105')), ['10.65.252.8','255.255.255.128','10.65.252.9','10.65.18.64','10.65.252.14','p21']);
  assert.deepEqual(expected(item('6-106')), ['10.66.252.8','255.255.255.128','10.66.252.9','10.66.33.64','10.66.252.14','p23']);
  const links = new Set(guide.flatMap(unit => unit.ids));
  for (const exercise of bank.values()) if (exercise.pool) assert.ok(links.has(exercise.id.slice(4)),exercise.id);
});
