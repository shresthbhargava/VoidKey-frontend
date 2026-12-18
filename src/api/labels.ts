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

/** Types offered when adding a question. File upload stays hidden: there is no file storage yet. */
export const ADDABLE_QUESTION_TYPES: QuestionType[] = [
  'SHORT_TEXT',
  'PARAGRAPH',
  'MULTIPLE_CHOICE',
  'CHECKBOXES',
  'DROPDOWN',
  'DATE',
];

/** Operator wording for a rule on this question: on checkboxes "is X" reads "includes X". */
export function operatorLabel(operator: LogicOperator, source?: { type: QuestionType }): string {
  if (operator === 'EQUALS' && source?.type === 'CHECKBOXES') return 'includes';
  return OPERATOR_LABELS[operator];
}

/** Question types whose answer is picked from a list of options. */
export function isChoiceType(type: QuestionType): boolean {
  return type === 'MULTIPLE_CHOICE' || type === 'CHECKBOXES' || type === 'DROPDOWN';
}

/** Options a new choice question starts with; the owner renames them in the builder. */
export const DEFAULT_OPTIONS = ['Option 1', 'Option 2'];

/** A checkbox answer is stored as the ticked options, one per line, in option order. */
export const CHECKBOX_SEPARATOR = '\n';

export function splitCheckboxAnswer(value: string | undefined): string[] {
  return (value ?? '').split(CHECKBOX_SEPARATOR).filter((v) => v !== '');
}

export function joinCheckboxAnswer(options: string[], ticked: Set<string>): string {
  return options.filter((o) => ticked.has(o)).join(CHECKBOX_SEPARATOR);
}

/** How a stored answer reads in tables and panels (checkbox answers become "A, B"). */
export function formatAnswer(value: string | undefined): string {
  return (value ?? '').split(CHECKBOX_SEPARATOR).filter((v) => v !== '').join(', ');
}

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
      // A checkbox answer holds one ticked option per line: "is X" means X was ticked.
      return answer === expected || (answer.includes('\n') && answer.split('\n').includes(expected));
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
