import { specificTransport } from './specific-transport.js';
import { specificServices } from './specific-services.js';
import { specificRouting } from './specific-routing.js';
import { questions } from './data.js';

export const specificBlocks = [...specificTransport, ...specificServices, ...specificRouting].map(block => ({
  ...block,
  exercises: block.exercises.map(exercise => ({ ...exercise, formatId: block.id })),
}));

export const specificByType = new Map(specificBlocks.map(block => [block.id, block]));
export const specificExercises = new Map(specificBlocks.flatMap(block => block.exercises.map(exercise => [exercise.id, exercise])));
export const specificTitle = id => specificByType.get(id)?.title ?? id;

const auditedBank = new Map(questions.map(question => [question.id, question]));
export const relatedQuestions = block => block.questionIds.map(id => auditedBank.get(id)).filter(Boolean);
