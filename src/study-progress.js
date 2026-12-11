import { validateProgress } from './progress.js';

export const legacyKey = 'redes-progress';
export const studyKey = 'redes-study-v2';
const questionId = /^E2-P[34]-\d{3}$/;
const answerKey = /^E2-P[34]-\d{3}(?:-v[2-9])?$/;
const completedKey = /^E2-X[34]-\d{3}(?:-v[2-9])?$/;
const itemId = /^E2-[PX][34]-\d{3}$/;
const topicId = /^p[34]-\d+$/;
const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const count = value => Number.isSafeInteger(value) && value >= 0;
const finite = value => typeof value === 'number' && Number.isFinite(value);
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const invalid = () => { throw Error('La copia contiene datos de estudio no válidos.'); };

export function emptyStudy() {
  return {
    version: 2,
    firstActivity: { reviewed: [], completed: [] },
    second: { answers: {}, bookmarks: [], studied: [], reviewed: [], completed: [], exams: [] },
  };
}

function unique(values, pattern) {
  if (!Array.isArray(values) || !values.every(value => typeof value === 'string' && pattern.test(value))) invalid();
  return [...new Set(values)];
}

function cleanResult(result) {
  if (!object(result) || !date(result.date) || !finite(result.score) || result.score < 0 || result.score > 100 ||
      !Array.isArray(result.items) || result.items.length < 1 || result.items.length > 100) invalid();

  const ids = new Set();
  const items = result.items.map(item => {
    if (!object(item) || !itemId.test(item.id) || ids.has(item.id) || !topicId.test(item.topic) ||
        !finite(item.points) || !finite(item.max) || item.max <= 0 || item.max > 100 || item.points > item.max ||
        !count(item.correct) || !count(item.total) || !item.total || item.correct > item.total) invalid();
    ids.add(item.id);
    const given = item.given;
    const validGiven = item.id.startsWith('E2-X')
      ? Array.isArray(given) && given.length === item.total && given.length <= 40 && given.every(value => typeof value === 'string' && value.length <= 500)
      : given === null || (count(given) && given < 4);
    if (!validGiven) invalid();
    if (item.revision !== undefined && (!Number.isInteger(item.revision) || item.revision < 1 || item.revision > 9)) invalid();
    return { id: item.id, topic: item.topic, points: item.points, max: item.max, correct: item.correct, total: item.total, given,
      ...(item.revision === undefined ? {} : { revision: item.revision }) };
  });
  return { date: result.date, score: result.score, items, expired: result.expired === true };
}

export function validateStudy(value) {
  if (!object(value) || value.version !== 2 || !object(value.firstActivity) || !object(value.second)) invalid();
  const { firstActivity, second } = value;
  if (!object(second.answers) || !Array.isArray(second.exams) || second.exams.length > 100) invalid();

  const answers = Object.entries(second.answers).map(([id, answer]) => {
    if (!answerKey.test(id) || !object(answer) || !count(answer.correct) || !count(answer.wrong) || typeof answer.lastCorrect !== 'boolean') invalid();
    return [id, { correct: answer.correct, wrong: answer.wrong, lastCorrect: answer.lastCorrect }];
  });

  return {
    version: 2,
    firstActivity: {
      reviewed: unique(firstActivity.reviewed, /^B[1-8]-F\d+$/),
      completed: unique(firstActivity.completed, /^(subnet|fragment|arp|capture|stats)$/),
    },
    second: {
      answers: Object.fromEntries(answers),
      bookmarks: unique(second.bookmarks, questionId),
      studied: unique(second.studied, topicId),
      reviewed: unique(second.reviewed, /^E2-F[34]-\d{3}$/),
      completed: unique(second.completed, completedKey),
      exams: second.exams.map(cleanResult),
    },
  };
}

export function readStudy(storage) {
  try { return validateStudy(JSON.parse(storage.getItem(studyKey))); }
  catch { return emptyStudy(); }
}

export function combinedBackup(first, study) {
  return { ...validateStudy(study), first: validateProgress(first) };
}

export function readBackup(source, current) {
  if (source?.version === 1) {
    return { first: validateProgress(source), study: validateStudy(current), legacy: true };
  }
  return { first: validateProgress(source?.first), study: validateStudy(source), legacy: false };
}

export function storeBackup(storage, backup) {
  const previous = storage.getItem(studyKey);
  const first = JSON.stringify(validateProgress(backup.first));
  const second = JSON.stringify(validateStudy(backup.study));
  storage.setItem(studyKey, second);
  try {
    storage.setItem(legacyKey, first);
  } catch (error) {
    if (previous === null) storage.removeItem(studyKey);
    else storage.setItem(studyKey, previous);
    throw error;
  }
}
