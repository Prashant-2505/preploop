import { SOLUTIONS_PART_1 } from './solutionsPart1.js';
import { SOLUTIONS_PART_2 } from './solutionsPart2.js';
import { SOLUTIONS_PART_3 } from './solutionsPart3.js';

export const SOLUTIONS_BY_ID = {
  ...SOLUTIONS_PART_1,
  ...SOLUTIONS_PART_2,
  ...SOLUTIONS_PART_3,
};

export function getSolutionForQuestion(question) {
  if (!question) return null;
  if (SOLUTIONS_BY_ID[question.id]) {
    return SOLUTIONS_BY_ID[question.id];
  }
  // Fallback for live AI-generated questions that don't yet have a pre-authored solution entry
  if (question.referenceApproach || question.solutionCode) {
    return {
      timeComplexity: question.timeComplexity || 'See approach below',
      spaceComplexity: question.spaceComplexity || 'See approach below',
      summary: question.referenceApproach || '',
      edgeCases: question.constraints || [],
      code: question.solutionCode
        ? typeof question.solutionCode === 'string'
          ? { pseudocode: question.solutionCode }
          : question.solutionCode
        : {},
      followUpAnswers: [],
    };
  }
  return null;
}
