import { shuffle } from '../progress.js';

export const writtenDifficulty = exercise => exercise.difficulty ?? (exercise.fields.length > 3 ? 'dificil' : exercise.fields.length > 1 ? 'media' : 'facil');

export function checkFields(exercise, values) {
  return exercise.fields.map((field, index) => {
    const normalize = value => {
      const clean = String(value ?? '').normalize('NFC').trim().replace(/\s+/gu, ' ');
      return field.caseSensitive ? clean : clean.toLocaleLowerCase('es');
    };
    const given = String(values[index] ?? '');
    const correct = Boolean(normalize(given)) && field.answers.some(answer => normalize(answer) === normalize(given));
    return { label: field.label, given, correct, expected: field.answers[0], feedback: field.feedback };
  });
}

function draw(pool, count, distribution, weights, randomize) {
  if (distribution === 'proportional') return randomize(pool).slice(0, count);
  const groups = new Map();
  for (const item of randomize(pool)) {
    const weight = distribution === 'custom' ? Number(weights[item.topic] ?? 0) : 1;
    if (weight <= 0) continue;
    if (!groups.has(item.topic)) groups.set(item.topic, { weight, drawn: 0, items: [] });
    groups.get(item.topic).items.push(item);
  }
  const selected = [];
  while (selected.length < count) {
    const available = [...groups.values()].filter(group => group.items.length);
    if (!available.length) break;
    const next = available.reduce((a, b) => a.drawn / a.weight <= b.drawn / b.weight ? a : b);
    selected.push(next.items.shift());
    next.drawn++;
  }
  return selected;
}

export function createExam(questions, exercises, settings, randomize = shuffle) {
  const { count, writtenPercent, difficulty, distribution, weights } = settings;
  const valid = Number.isInteger(count) && count >= 1 && count <= 100 && Number.isInteger(writtenPercent) && writtenPercent >= 0 && writtenPercent <= 100 &&
    Number.isInteger(settings.minutes) && settings.minutes >= 1 && settings.minutes <= 180 &&
    ['all', 'facil', 'media', 'dificil'].includes(difficulty) && ['balanced', 'proportional', 'custom'].includes(distribution) &&
    ['end', 'immediate'].includes(settings.correction) && [settings.testWeight, settings.writtenWeight].every(weight => Number.isFinite(weight) && weight >= 0.1 && weight <= 100) &&
    Number.isFinite(settings.wrongPenalty) && settings.wrongPenalty >= 0 && settings.wrongPenalty <= 100;
  if (!valid) throw Error('Revisa la duración, cantidad, proporción y valores de puntuación.');
  if (distribution === 'custom' && !Object.values(weights ?? {}).every(weight => Number.isInteger(weight) && weight >= 0 && weight <= 10)) {
    throw Error('Cada peso de bloque debe ser un entero entre 0 y 10.');
  }

  const writtenCount = Math.round(count * writtenPercent / 100);
  const testCount = count - writtenCount;
  const testPool = questions.filter(question => difficulty === 'all' || question.difficulty === difficulty);
  const writtenPool = exercises.filter(exercise => exercise.fields.length && (difficulty === 'all' || writtenDifficulty(exercise) === difficulty));
  const selectedTest = draw(testPool, testCount, distribution, weights ?? {}, randomize);
  const selectedWritten = draw(writtenPool, writtenCount, distribution, weights ?? {}, randomize);
  if (selectedTest.length !== testCount || selectedWritten.length !== writtenCount) {
    throw Error(`Con esta selección hay ${selectedTest.length} de ${testCount} preguntas de test y ${selectedWritten.length} de ${writtenCount} ejercicios escritos disponibles. Ajusta la cantidad, dificultad o los bloques.`);
  }

  return randomize([...selectedTest, ...selectedWritten]);
}

export function gradeItem(item, answer, settings) {
  const written = Boolean(item.fields);
  const max = written ? settings.writtenWeight : settings.testWeight;
  const given = written ? item.fields.map((_, index) => String(answer?.[index] ?? '').trim().slice(0, 500)) : (Number.isInteger(answer) ? answer : null);
  const checks = written ? checkFields(item, given) : [];
  const total = written ? checks.length : 1;
  const correct = written ? checks.filter(check => check.correct).length : Number(given === item.answer);
  const wrong = written ? checks.filter(check => !check.correct && check.given).length : Number(given !== null && !correct);
  const points = (correct * max - wrong * settings.wrongPenalty) / total;
  return { id: item.id, topic: item.topic, given, correct, total, max, points };
}

export function finishResult(items, answers, settings, expired = false) {
  const graded = items.map(item => gradeItem(item, answers[item.id], settings));
  const max = graded.reduce((sum, item) => sum + item.max, 0);
  const points = graded.reduce((sum, item) => sum + item.points, 0);
  return { date: new Date().toISOString(), score: Math.max(0, Math.round(points / max * 100)), items: graded, expired };
}
