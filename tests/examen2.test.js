import assert from 'node:assert/strict';
import test from 'node:test';
import { questions as firstQuestions } from '../src/questions.js';
import { emptyProgress, readProgress } from '../src/progress.js';
import { combinedBackup, emptyStudy, legacyKey, readBackup, readStudy, storeBackup, studyKey, validateStudy } from '../src/study-progress.js';
import { checkFields, createExam, finishResult, gradeItem } from '../src/examen2/assessment.js';
import { exam2Config, examDefaults, provisionalNotice } from '../src/examen2/config.js';
import { exercises, flashcards, glossary, questions, topics } from '../src/examen2/data.js';

const topicMap = new Map(topics.map(topic => [topic.id, topic.practice]));
const identity = values => [...values];
const memory = (entries = []) => {
  const contents = new Map(entries);
  return {
    setItem: (key, data) => contents.set(key, data),
    getItem: key => contents.get(key) ?? null,
    removeItem: key => contents.delete(key),
  };
};

test('examen 2: banco independiente, soluciones, tipos y fuentes', () => {
  assert.ok(questions.length >= 150);
  assert.ok(exercises.length >= 30);
  assert.ok(topics.length >= 8);
  assert.ok(flashcards.length >= 60);
  assert.ok(glossary.length >= 60);
  const ids = [...firstQuestions, ...questions, ...exercises, ...flashcards].map(entry => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  const prompts = questions.map(entry => entry.prompt.trim().replace(/\s+/gu, ' ').toLowerCase());
  assert.equal(new Set(prompts).size, prompts.length);
  for (const question of questions) {
    assert.match(question.id, new RegExp(`^E2-P${question.practice}-\\d{3}$`));
    assert.equal(question.exam, 2);
    assert.equal(topicMap.get(question.topic), question.practice);
    assert.ok(['facil','media','dificil'].includes(question.difficulty));
    assert.ok(question.options[question.answer]);
    assert.equal(new Set(question.options.map(option => option.trim().toLowerCase())).size, 4);
    assert.ok(question.explanation.length >= 60);
    assert.ok(question.source);
  }
  for (const exercise of exercises) {
    assert.equal(topicMap.get(exercise.topic), exercise.practice);
    assert.ok(exercise.solution && exercise.prompt && exercise.hint);
    assert.ok(exercise.fields.length || exercise.rubric.length);
    for (const field of exercise.fields) assert.ok(field.answers.length && field.feedback);
    assert.ok(checkFields(exercise, exercise.fields.map(field => field.answers[0])).every(field => field.correct));
    assert.ok(checkFields(exercise, []).every(field => !field.correct));
  }
  for (const topic of topics) {
    assert.ok(questions.some(question => question.topic === topic.id));
    assert.ok(exercises.some(exercise => exercise.topic === topic.id));
    assert.ok(flashcards.some(card => card.topic === topic.id));
  }
});

test('simulacro provisional conserva parámetros de entrenamiento independientes de la evaluación', () => {
  assert.match(provisionalNotice, /pendiente de confirmación/);
  const official = { ...exam2Config.official, status: 'provisional', durationMinutes: 54, questionCount: 30, priorityTopics: ['p3-1'] };
  assert.deepEqual(examDefaults({ official, training: exam2Config.training }), exam2Config.training);
  const confirmed = examDefaults({ official: { ...official, status: 'confirmed' }, training: exam2Config.training });
  assert.equal(confirmed.minutes, 54);
  assert.equal(confirmed.count, 30);
  assert.equal(confirmed.distribution, 'custom');
  const settings = { ...exam2Config.training, count: 10, writtenPercent: 40 };
  const items = createExam(questions, exercises, settings, identity);
  assert.equal(items.length, 10);
  assert.equal(items.filter(item => item.fields).length, 4);
  assert.equal(new Set(items.map(item => item.id)).size, 10);
  assert.ok(items.every(item => !item.fields || item.fields.length));
});

test('simulacro aplica el reparto, la dificultad y la exclusión de bloques', () => {
  const settings = { ...exam2Config.training, count: 4, writtenPercent: 0, distribution: 'custom', difficulty: 'facil', weights: { 'p3-1': 3, 'p3-2': 1 } };
  const items = createExam(questions, exercises, settings, identity);
  assert.ok(items.every(item => item.difficulty === 'facil'));
  assert.equal(items.filter(item => item.topic === 'p3-1').length, 3);
  assert.equal(items.filter(item => item.topic === 'p3-2').length, 1);
  assert.throws(() => createExam(questions, exercises, { ...settings, count: 100 }, identity), /Ajusta/);
  assert.throws(() => createExam(questions, exercises, { ...settings, weights: { 'p3-1': 11 } }, identity), /peso/);
  assert.throws(() => createExam(questions, exercises, { ...settings, count: 0 }, identity), /Revisa/);
});

test('simulacro da crédito parcial, diferencia erróneas y vacías y conserva puntuaciones', () => {
  const exam = { testWeight: 3, writtenWeight: 6, wrongPenalty: 1 };
  const question = questions[0];
  const exercise = { id: 'E2-X3-001', topic: question.topic, fields: [
    { label: 'Longitud', answers: ['8', '8 B'], feedback: 'Tamaño de UDP.' },
    { label: 'Protocolo', answers: ['UDP'], feedback: 'Protocolo de transporte.' },
    { label: 'Otro campo', answers: ['0'], feedback: 'Supuesto del ejercicio.' },
  ] };
  assert.equal(gradeItem(question, null, exam).points, 0);
  assert.equal(gradeItem(question, (question.answer + 1) % 4, exam).points, -1);
  assert.equal(gradeItem(exercise, [' 8  B ', 'TCP', ' '], exam).points, 5 / 3);
  const result = finishResult([question, exercise], { [question.id]: question.answer, [exercise.id]: ['8', 'UDP', '0'] }, exam, true);
  assert.equal(result.score, 100);
  assert.equal(result.expired, true);
  assert.deepEqual(validateStudy({ ...emptyStudy(), second: { ...emptyStudy().second, exams: [result] } }).second.exams, [result]);
});

test('carga y exportación conservan marcador, fallo, historial y formato v1 junto al avance de P3–P4', () => {
  const first = emptyProgress();
  const id = firstQuestions[0].id;
  first.answers[id] = { correct: 0, wrong: 2, lastCorrect: false };
  first.bookmarks = [id];
  first.studied = [1];
  first.exams = [{ date: '2026-10-23T09:00:00Z', score: 75, correct: 3, total: 4 }];
  const storage = memory([[legacyKey, JSON.stringify(first)]]);
  assert.deepEqual(readProgress(storage), first);
  assert.deepEqual(readStudy(storage), emptyStudy());
  const study = emptyStudy();
  study.firstActivity.reviewed.push('B1-F1');
  study.second.bookmarks.push(questions[0].id);
  study.second.completed.push(exercises[0].id);
  const backup = combinedBackup(readProgress(storage), study);
  const imported = readBackup(JSON.parse(JSON.stringify(backup)), emptyStudy());
  assert.equal(imported.legacy, false);
  storeBackup(storage, imported);
  assert.deepEqual(readProgress(storage), first);
  assert.deepEqual(readStudy(storage), study);
  assert.deepEqual(readBackup(first, study), { legacy: true, first, study });
});

test('la importación rechaza copias inválidas y restaura el progreso previo si falla al guardar', () => {
  const old = emptyStudy();
  const storage = memory([[studyKey, JSON.stringify(old)]]);
  const changed = emptyStudy();
  changed.second.bookmarks.push(questions[0].id);
  const read = storage.setItem;
  storage.setItem = (key, value) => {
    if (key === legacyKey) throw Error('sin espacio');
    read(key, value);
  };
  assert.throws(() => storeBackup(storage, { first: emptyProgress(), study: changed }), /sin espacio/);
  assert.deepEqual(readStudy(storage), old);
  assert.throws(() => readBackup({ version: 2, first: emptyProgress(), second: { exams: [] } }, old), /no válidos/);
});
