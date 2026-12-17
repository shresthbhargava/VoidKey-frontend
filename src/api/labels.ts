import type { LogicOperator, QuestionType } from './client';

/** Plain names for the backend's question types. */
export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  SHORT_TEXT: 'Short answer',
  PARAGRAPH: 'Paragraph',
  DATE: 'Date',
  MULTIPLE_CHOICE: 'Multiple choice',
  CHECKBOXES: 'Checkboxes',
  DROPDOWN: 'Dropdown',
  FILE_UPLOAD: 'File upload',
};

/**
 * Types offered when adding a question. Choice types are left out until the backend can
 * store answer options; without options a respondent could only type free text.
 */
export const ADDABLE_QUESTION_TYPES: QuestionType[] = ['SHORT_TEXT', 'PARAGRAPH', 'DATE'];

/** How a rule's operator reads in a sentence: "Patient age" is more than "60". */
export const OPERATOR_LABELS: Record<LogicOperator, string> = {
  EQUALS: 'is',
  CONTAINS: 'contains',
  GREATER_THAN: 'is more than',
  LESS_THAN: 'is less than',
};

/** Mirrors LogicEvaluator in the backend so the public form hides the same questions it will. */
export function ruleMatches(operator: LogicOperator, answer: string | undefined, expected: string): boolean {
  if (answer === undefined) return false;
  switch (operator) {
    case 'EQUALS':
      return answer === expected;
    case 'CONTAINS':
      return answer.includes(expected);
    case 'GREATER_THAN':
    case 'LESS_THAN': {
      // Java's Double.parseDouble rejects blank strings; JS Number('') would give 0.
      if (answer.trim() === '' || expected.trim() === '') return false;
      const a = Number(answer);
      const e = Number(expected);
      if (Number.isNaN(a) || Number.isNaN(e)) return false;
      return operator === 'GREATER_THAN' ? a > e : a < e;
    }
  }
}
