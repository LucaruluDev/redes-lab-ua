import { shuffle } from '../progress.js';
import { assessmentRevision } from '../revisions.js';

export const writtenDifficulty = exercise => exercise.difficulty ?? (exercise.fields.length > 3 ? 'dificil' : exercise.fields.length > 1 ? 'media' : 'facil');

// Exercises marked with this format ask for simple comparisons joined by AND.
function filterConjunction(value) {
  const tokens = value.match(/[a-zA-Z0-9_.]+|==|!=|&&|[^\s]/gu) ?? [];
  const comparisons = new Set();
  let cursor = 0;

  function term() {
    if (tokens[cursor] === '(') {
      cursor++;
      return conjunction() && tokens[cursor++] === ')';
    }
    let [field, comparator, operand] = tokens.slice(cursor, cursor + 3);
    cursor += 3;
    const knownField = /^(?:tcp\.flags\.(?:syn|ack)|udp\.(?:port|dstport)|ip\.dst)$/;
    if (!knownField.test(field)) [field, operand] = [operand, field];
    if (!knownField.test(field) || !['==', 'eq'].includes(comparator)) return false;
    if (field.startsWith('tcp.flags.')) {
      const truth = { '0': 0, '1': 1, 'false': 0, 'true': 1 }[operand?.toLowerCase()];
      if (truth !== 0 && truth !== 1) return false;
      comparisons.add(`${field}=${truth}`);
      return true;
    }
    if (field.startsWith('udp.')) {
      if (!/^(?:0x[0-9a-f]+|0b[01]+|0[0-7]*|[1-9][0-9]*)$/i.test(operand)) return false;
      const port = /^0[0-7]+$/.test(operand) ? Number(`0o${operand.slice(1)}`) : Number(operand);
      comparisons.add(`${field}=${port}`);
    } else {
      if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(operand)) return false;
      comparisons.add(`${field}=${operand}`);
    }
    return true;
  }

  function conjunction() {
    if (!term()) return false;
    while (tokens[cursor] === '&&' || tokens[cursor] === 'and') {
      cursor++;
      if (!term()) return false;
    }
    return true;
  }

  return conjunction() && cursor === tokens.length ? [...comparisons].sort().join('&&') : null;
}

export function checkFields(exercise, values) {
  return exercise.fields.map((field, index) => {
    const normalize = value => {
      const clean = String(value ?? '').normalize('NFC').trim().replace(/\s+/gu, ' ');
      return field.caseSensitive ? clean : clean.toLocaleLowerCase('es');
    };
    const given = String(values[index] ?? '');
    const canonical = field.match === 'wireshark-conjunction' ? filterConjunction : normalize;
    const response = canonical(given);
    const correct = Boolean(response) && field.answers.some(answer => canonical(answer) === response);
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
    const next = available.reduce((a, b) => (2 * a.drawn + 1) * b.weight <= (2 * b.drawn + 1) * a.weight ? a : b);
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
  const validOption = Number.isInteger(answer) && answer >= 0 && answer < (item.options?.length ?? 0);
  const given = written ? item.fields.map((_, index) => String(answer?.[index] ?? '').trim().slice(0, 500)) : (validOption ? answer : null);
  const checks = written ? checkFields(item, given) : [];
  const total = written ? checks.length : 1;
  const correct = written ? checks.filter(check => check.correct).length : Number(given === item.answer);
  const wrong = written ? checks.filter(check => !check.correct && check.given).length : Number(given !== null && !correct);
  const points = (correct * max - wrong * settings.wrongPenalty) / total;
  return { id: item.id, topic: item.topic, given, correct, total, max, points, revision: item.revision ?? assessmentRevision(item.id) };
}

export function finishResult(items, answers, settings, expired = false) {
  const graded = items.map(item => gradeItem(item, answers[item.id], settings));
  const max = graded.reduce((sum, item) => sum + item.max, 0);
  const points = graded.reduce((sum, item) => sum + item.points, 0);
  return { date: new Date().toISOString(), score: Math.max(0, Math.round(points / max * 100)), items: graded, expired };
}
