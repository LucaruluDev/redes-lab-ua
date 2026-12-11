import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyProgress } from '../src/progress.js';
import { combinedBackup, emptyStudy, readBackup, validateStudy } from '../src/study-progress.js';
import { checkFields } from '../src/examen2/assessment.js';
import { exam2Config, specificDefaults } from '../src/examen2/config.js';
import { questions, exercises } from '../src/examen2/data.js';
import { relatedQuestions, specificBlocks, specificByType, specificExercises } from '../src/examen2/specific-data.js';
import { fieldFeedback, fieldsFor, scenario } from '../src/examen2/components.js';
import { failedSlots, gradeSpecific, recordSpecific, selectSpecific, specificCounts } from '../src/examen2/specific-assessment.js';

const identity = items => [...items];
const runId = 'c0d80bbe-8eba-4457-a51e-6b81d8f321d4';
const sourceDate = '2026-12-11T12:00:00.000Z';
const sixTypes = ['syn-mss', 'udp-ip', 'tcp-ack', 'nat-pat', 'dhcp', 'rutas'].map(id => ({ id, count: 1, weight: 1 }));

test('la preparación enlaza preguntas auditadas y cada ejercicio original tiene solución, pistas y referencias', () => {
  assert.ok(specificExercises.size >= 55);
  const sourceIds = new Set([...questions, ...exercises].map(entry => entry.id));
  const prompts = new Set();
  for (const block of specificBlocks) {
    assert.ok(block.sections.length && block.procedure.length && block.cheat.length && block.example.steps.length);
    assert.equal(relatedQuestions(block).length, block.questionIds.length);
    assert.ok(block.questionIds.length && block.exercises.length);
    for (const item of block.exercises) {
      assert.match(item.id, /^E2-S\d+-\d{3}$/);
      assert.ok(!sourceIds.has(item.id), item.id);
      sourceIds.add(item.id);
      assert.ok(!prompts.has(item.prompt), item.id);
      prompts.add(item.prompt);
      assert.ok(item.source && item.hint && item.solution && item.fields.length && item.fields.length <= 40, item.id);
      assert.ok(item.fields.every(field => field.label && field.feedback && field.answers.length), item.id);
      assert.ok(checkFields(item, item.fields.map(field => field.answers[0])).every(field => field.correct), item.id);
      assert.ok(checkFields(item, []).every(field => !field.correct), item.id);
    }
  }
});

test('sortea un ejercicio escrito de cada tipo y evita repetir todos los IDs del intento anterior', () => {
  const first = selectSpecific(sixTypes, specificByType, [], identity);
  assert.equal(first.length, 6);
  assert.deepEqual(first.map(slot => specificExercises.get(slot.id).formatId), sixTypes.map(type => type.id));
  const second = selectSpecific(sixTypes, specificByType, first.map(slot => slot.id), identity);
  assert.ok(second.every(slot => !first.some(entry => entry.id === slot.id)));
  const current = specificDefaults().types;
  const configured = selectSpecific(current, specificByType, [], identity);
  assert.equal(configured.length, current.reduce((sum, type) => sum + type.count, 0));
});

test('usa los cambios confirmados de duración, cantidad y peso por tipo sin alterar el simulacro completo', () => {
  const types = [{ id: 'rutas', count: 2, weight: 2.5 }, { id: 'tcp-ack', count: 0, weight: 1 }];
  const specific = { minutes: 45, types: sixTypes };
  const official = { ...exam2Config.official, status: 'provisional', specific: { minutes: 52, types } };
  assert.deepEqual(specificDefaults({ official, specific }), specific);
  const confirmed = specificDefaults({ official: { ...official, status: 'confirmed' }, specific });
  assert.deepEqual(confirmed, { minutes: 52, types });
  const result = selectSpecific(confirmed.types, specificByType, [], identity);
  assert.equal(result.length, 2);
  assert.ok(result.every(item => item.weight === 2.5 && specificExercises.get(item.id).formatId === 'rutas'));
  assert.throws(() => selectSpecific([{ id: 'rutas', count: 500, weight: 2 }], specificByType), /Revisa/);
  assert.throws(() => selectSpecific([types[0], types[0]], specificByType), /Revisa/);
  assert.throws(() => selectSpecific([types[1]], specificByType), /entre 1/);
});

test('guarda crédito parcial y peso decimal exacto, y la repetición incluye solo ejercicios fallados', () => {
  const slots = selectSpecific([{ id: 'syn-mss', count: 1, weight: 0.1 }, { id: 'udp-ip', count: 1, weight: 0.3 }], specificByType, [], identity);
  const answers = Object.fromEntries(slots.map(({ id }) => [id, specificExercises.get(id).fields.map(field => field.answers[0])]));
  answers[slots[1].id][0] = 'incorrecta';
  const run = { id: runId, mode: 'paper', expired: true, retry: false, slots, answers };
  const result = gradeSpecific(run, specificExercises, sourceDate);
  assert.equal(result.items[0].points, 0.1);
  assert.equal(result.items[1].given[0], 'incorrecta');
  assert.ok(result.items[1].points > 0 && result.items[1].points < 0.3);
  assert.deepEqual(failedSlots(result), [slots[1]]);
  assert.equal(result.mode, 'paper');
  const study = emptyStudy();
  study.second.specific.exams.push(result);
  assert.deepEqual(validateStudy(study).second.specific.exams[0], result);
});

test('el progreso local registra el último estado de cada variante y las copias anteriores conservan la actividad nueva', () => {
  const study = emptyStudy();
  const block = specificByType.get('rutas');
  const exercise = block.exercises[0];
  recordSpecific(study.second.specific, exercise, ['valor incorrecto']);
  assert.equal(specificCounts(block, study.second.specific).pending, 1);
  recordSpecific(study.second.specific, exercise, exercise.fields.map(field => field.answers[0]));
  assert.equal(specificCounts(block, study.second.specific).solved, 1);
  const current = combinedBackup(emptyProgress(), study);
  assert.deepEqual(readBackup(current, emptyStudy()).study, study);
  const olderStudy = emptyStudy();
  delete olderStudy.second.specific;
  olderStudy.second.bookmarks.push(questions[0].id);
  const older = { ...olderStudy, first: emptyProgress() };
  const updated = readBackup(older, study).study;
  assert.deepEqual(updated.second.specific, study.second.specific);
  assert.deepEqual(updated.second.bookmarks, [questions[0].id]);
  assert.deepEqual(validateStudy(older).second.specific, emptyStudy().second.specific);
});

test('las variantes admiten tablas en pantalla y en papel, y la revisión escapa respuestas del usuario', () => {
  for (const item of specificExercises.values()) {
    const form = fieldsFor(item, item.id);
    assert.equal(form.match(/data-field=/g)?.length, item.fields.length);
    const paper = fieldsFor(item, item.id, [], false, true);
    assert.ok(!paper.includes('<input'));
    if (item.answerTables) assert.ok(paper.includes('____'));
    if (item.capture) assert.match(scenario(item), /Captura didáctica simulada/);
  }
  const exercise = specificByType.get('syn-mss').exercises[0];
  const review = fieldFeedback(checkFields(exercise, ['<script>']));
  assert.ok(review.includes('&lt;script&gt;') && !review.includes('<script>'));
  assert.ok(review.includes('Valor esperado') && review.includes('Motivo'));
});
