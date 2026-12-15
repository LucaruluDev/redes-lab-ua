import { shuffle } from '../progress.js';
import { checkFields, gradeItem } from './assessment.js';

export const maxSpecificItems = 100;

export function selectSpecific(types, bank, previousIds = [], randomize = shuffle) {
  const previous = new Set(previousIds);
  const seen = new Set();
  const slots = [];
  for (const { id, count, weight, pool: category } of types) {
    const block = bank.get(id);
    const candidates = block?.exercises.filter(item => !category || (item.pool ?? 'legacy') === category);
    if (!block || candidates.some(item => seen.has(item.id)) || !Number.isInteger(count) || count < 0 || count > candidates.length ||
        !Number.isFinite(weight) || weight < 0.1 || weight > 100) throw Error(`Revisa la configuración del tipo «${block?.title ?? id}».`);
    candidates.forEach(item => seen.add(item.id));
    const pool = randomize(candidates);
    const preferred = pool.filter(item => !previous.has(item.id));
    const fallback = pool.filter(item => previous.has(item.id));
    slots.push(...[...preferred, ...fallback].slice(0, count).map(item => ({ id: item.id, weight })));
  }
  if (!slots.length || slots.length > maxSpecificItems) throw Error(`Configura entre 1 y ${maxSpecificItems} ejercicios.`);
  return slots;
}

export function gradeSpecific(run, bank, date = new Date().toISOString()) {
  const items = run.slots.map(({ id, weight }) => {
    const exercise = bank.get(id);
    const item = gradeItem(exercise, run.answers[id], { writtenWeight: weight, wrongPenalty: 0 });
    return { ...item, points: item.correct === item.total ? item.max : item.points, format: exercise.formatId };
  });
  const points = items.reduce((sum, item) => sum + item.points, 0);
  const max = items.reduce((sum, item) => sum + item.max, 0);
  return { id: run.id, date, expired: Boolean(run.expired), retry: Boolean(run.retry), mode: run.mode, score: Math.round(100 * points / max), items };
}

export function recordSpecific(progress, exercise, given) {
  const checks = checkFields(exercise, given);
  if (checks.some(field => field.given.trim())) {
    progress.attempts[exercise.id] = { correct: checks.filter(field => field.correct).length, total: checks.length };
  }
  return checks;
}

export function failedSlots(result) {
  return result.items.filter(item => item.correct < item.total).map(item => ({ id: item.id, weight: item.max }));
}

export function specificCounts(block, progress) {
  const attempts = block.exercises.map(item => progress.attempts[item.id]).filter(Boolean);
  const solved = attempts.filter(item => item.correct === item.total).length;
  return { solved, pending: attempts.length - solved, tried: attempts.length, total: block.exercises.length };
}
