const API_BASE = `${(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/api\/?$/, '')}/api`;

// Must match the backend's QuestionType enum (VoidKey-backend .../form/QuestionType.java).
export type QuestionType =
  | 'SHORT_TEXT'
  | 'PARAGRAPH'
  | 'DATE'
  | 'MULTIPLE_CHOICE'
  | 'CHECKBOXES'
  | 'DROPDOWN'
  | 'FILE_UPLOAD';

// Must match LogicEvaluator.Operator in the backend.
export type LogicOperator = 'EQUALS' | 'CONTAINS' | 'GREATER_THAN' | 'LESS_THAN';

export interface LogicRule {
  type: 'RULE';
  questionId: number;
  operator: LogicOperator;
  expectedValue: string;
}

export interface LogicGroup {
  type: 'GROUP';
  combinator: 'ALL' | 'ANY';
  children: LogicNode[];
}

export type LogicNode = LogicRule | LogicGroup;

export interface Question {
  id: number;
  type: QuestionType;
  label: string;
  required: boolean;
  orderIndex: number;
  logicJson: LogicNode | null;
  /** Choices of a multiple choice, checkbox or dropdown question; empty for other types. */
  options: string[];
}

export interface FormSummary {
  id: number;
  title: string;
  description: string;
  status: 'DRAFT' | 'PUBLISHED';
  questionCount: number;
  responseCount: number;
  createdAt: string;
}

export interface FormDetail {
  id: number;
  title: string;
  description: string;
  status: 'DRAFT' | 'PUBLISHED';
  questions: Question[];
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  name: string;
  email: string;
}

export interface SubmittedResponseItem {
  id: number;
  submittedAt: string;
  answers: Record<number, string>;
}

export interface AnswerDocument {
  id: string;
  formId: number;
  questionId: number;
  questionLabel: string;
  value: string;
}

/** Decision as the backend sends it (AgentDecisionEntity). */
interface AgentDecisionDto {
  id: number;
  formId: number;
  actionType: 'SUGGEST_MERGE' | 'FLAG_SPAM';
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  targets: string[];
  rawScore: number;
  adjustedScore: number;
  createdAt?: string;
}

/** Decision as the UI shows it: confidence and a readable reason derived from the DTO. */
export interface AgentDecision extends AgentDecisionDto {
  confidence: number;
  reasoning: string;
}

function truncate(text: string, max = 120): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function toAgentDecision(dto: AgentDecisionDto): AgentDecision {
  const [first = '', second = ''] = dto.targets ?? [];
  const reasoning =
    dto.actionType === 'SUGGEST_MERGE'
      ? `These two answers are ${Math.round(dto.rawScore * 100)}% alike in wording: "${truncate(first)}" and "${truncate(second)}"`
      : `This answer reads like spam or junk: "${truncate(first)}"`;
  return { ...dto, confidence: dto.adjustedScore, reasoning };
}

export interface FormSubmissionResponse {
  formId: number;
  submittedAnswers: Record<number, string>;
  questionVisibility: Record<number, boolean>;
}

// 401 Unauthorized callback listener
type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler) {
  unauthorizedHandler = handler;
}

function getHeaders(includeAuth = true): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (includeAuth) {
    const token = localStorage.getItem('voidkey_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
}

async function handleResponse<T>(res: Response, isAuthRequest = false): Promise<T> {
  if (res.status === 401 && !isAuthRequest) {
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new Error('Session expired. Please sign in again.');
  }

  if (!res.ok) {
    let errorMsg = `HTTP Error ${res.status}`;
    try {
      const data = await res.json();
      if (data.message) {
        errorMsg = data.message;
      } else if (data.error) {
        errorMsg = data.error;
      } else if (data && typeof data === 'object') {
        // Field checks come back as { field: "reason", ... }, e.g.
        // { "password": "Password must be at least 8 characters" }.
        const reasons = Object.values(data).filter((v): v is string => typeof v === 'string');
        if (reasons.length > 0) errorMsg = reasons.join(' ');
      }
    } catch {
      // Body not JSON
      if (res.status === 409) errorMsg = 'An account with this email already exists.';
      if (res.status === 401) errorMsg = 'Invalid email or password.';
      if (res.status === 403) errorMsg = 'Access forbidden. Please sign in again.';
      if (res.status === 404) errorMsg = 'Resource not found.';
    }
    throw new Error(errorMsg);
  }

  if (res.status === 204) {
    return {} as T;
  }
  return res.json();
}

export const api = {
  // Auth
  async signup(name: string, email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: getHeaders(false),
      body: JSON.stringify({ name, email, password }),
    });
    return handleResponse<AuthResponse>(res, true);
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: getHeaders(false),
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<AuthResponse>(res, true);
  },

  // Forms
  async getForms(): Promise<FormSummary[]> {
    const res = await fetch(`${API_BASE}/forms`, {
      headers: getHeaders(true),
    });
    return handleResponse<FormSummary[]>(res);
  },

  async getForm(id: number): Promise<FormDetail> {
    const res = await fetch(`${API_BASE}/forms/${id}`, {
      headers: getHeaders(true),
    });
    return handleResponse<FormDetail>(res);
  },

  async createForm(title: string, description: string): Promise<FormSummary> {
    const res = await fetch(`${API_BASE}/forms`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ title, description }),
    });
    return handleResponse<FormSummary>(res);
  },

  /** Permanently deletes the form and everything collected with it (owner only). */
  async deleteForm(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/forms/${id}`, {
      method: 'DELETE',
      headers: getHeaders(true),
    });
    return handleResponse<void>(res);
  },

  async publishForm(id: number): Promise<FormSummary> {
    const res = await fetch(`${API_BASE}/forms/${id}/publish`, {
      method: 'PATCH',
      headers: getHeaders(true),
    });
    return handleResponse<FormSummary>(res);
  },

  // Questions
  async addQuestion(
    formId: number,
    q: { type: QuestionType; label: string; required: boolean; options?: string[] }
  ): Promise<Question> {
    const res = await fetch(`${API_BASE}/forms/${formId}/questions`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(q),
    });
    return handleResponse<Question>(res);
  },

  async updateQuestion(
    formId: number,
    questionId: number,
    q: { label: string; required: boolean; options?: string[] }
  ): Promise<Question> {
    const res = await fetch(`${API_BASE}/forms/${formId}/questions/${questionId}`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(q),
    });
    return handleResponse<Question>(res);
  },

  async reorderQuestions(formId: number, orderedQuestionIds: number[]): Promise<void> {
    const res = await fetch(`${API_BASE}/forms/${formId}/questions/reorder`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify({ orderedQuestionIds }),
    });
    return handleResponse<void>(res);
  },

  async deleteQuestion(formId: number, questionId: number): Promise<void> {
    const res = await fetch(`${API_BASE}/forms/${formId}/questions/${questionId}`, {
      method: 'DELETE',
      headers: getHeaders(true),
    });
    return handleResponse<void>(res);
  },

  async setQuestionLogic(formId: number, questionId: number, logicNode: LogicNode | null): Promise<Question> {
    const res = await fetch(`${API_BASE}/forms/${formId}/questions/${questionId}/logic`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(logicNode),
    });
    return handleResponse<Question>(res);
  },

  // Submissions (Public)
  async getPublicForm(formId: number): Promise<FormDetail> {
    const res = await fetch(`${API_BASE}/forms/${formId}/public`, {
      headers: { 'Content-Type': 'application/json' },
    });
    return handleResponse<FormDetail>(res);
  },

  async submitForm(formId: number, answers: Record<number, string>): Promise<FormSubmissionResponse> {
    const res = await fetch(`${API_BASE}/forms/${formId}/submit`, {
      method: 'POST',
      headers: getHeaders(false),
      body: JSON.stringify({ answers }),
    });
    return handleResponse<FormSubmissionResponse>(res);
  },

  // Owner Responses & Search
  async getResponses(formId: number): Promise<SubmittedResponseItem[]> {
    const res = await fetch(`${API_BASE}/forms/${formId}/responses`, {
      headers: getHeaders(true),
    });
    return handleResponse<SubmittedResponseItem[]>(res);
  },

  async searchResponses(formId: number, query: string): Promise<AnswerDocument[]> {
    const res = await fetch(`${API_BASE}/forms/${formId}/responses/search?q=${encodeURIComponent(query)}`, {
      headers: getHeaders(true),
    });
    return handleResponse<AnswerDocument[]>(res);
  },

  // AI Agent
  async analyzeForm(formId: number): Promise<AgentDecision[]> {
    const res = await fetch(`${API_BASE}/forms/${formId}/agent/analyze`, {
      method: 'POST',
      headers: getHeaders(true),
    });
    const decisions = await handleResponse<AgentDecisionDto[]>(res);
    return decisions.map(toAgentDecision);
  },

  /** Saved suggestions still waiting for review (does not run a new check). */
  async getPendingDecisions(formId: number): Promise<AgentDecision[]> {
    const res = await fetch(`${API_BASE}/forms/${formId}/agent/decisions`, {
      headers: getHeaders(),
    });
    const decisions = await handleResponse<AgentDecisionDto[]>(res);
    return decisions.map(toAgentDecision);
  },

  async feedbackDecision(formId: number, decisionId: number, accepted: boolean): Promise<void> {
    const res = await fetch(`${API_BASE}/forms/${formId}/agent/decisions/${decisionId}/feedback`, {
      method: 'PATCH',
      headers: getHeaders(true),
      body: JSON.stringify({ accepted }),
    });
    return handleResponse<void>(res);
  },
};
