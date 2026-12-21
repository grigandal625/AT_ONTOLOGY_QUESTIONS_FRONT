import { apiFetch } from "./client";
import type {
  OntologyQuestion,
  Question,
  QuestionPayload,
} from "../types/api";

function questionsBase(ontologyId: string, elementId: string): string {
  return `/api/ontologies/${ontologyId}/elements/${elementId}/questions/`;
}

export function getOntologyQuestions(
  ontologyId: string,
): Promise<OntologyQuestion[]> {
  return apiFetch<OntologyQuestion[]>(`/api/ontologies/${ontologyId}/questions/`);
}

export function getQuestions(ontologyId: string, elementId: string): Promise<Question[]> {
  return apiFetch<Question[]>(questionsBase(ontologyId, elementId));
}

export function createQuestion(
  ontologyId: string,
  elementId: string,
  payload: QuestionPayload,
): Promise<Question> {
  return apiFetch<Question>(questionsBase(ontologyId, elementId), {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateQuestion(
  ontologyId: string,
  elementId: string,
  questionId: string,
  payload: Partial<QuestionPayload>,
): Promise<Question> {
  return apiFetch<Question>(`${questionsBase(ontologyId, elementId)}${questionId}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteQuestion(
  ontologyId: string,
  elementId: string,
  questionId: string,
): Promise<void> {
  return apiFetch<void>(`${questionsBase(ontologyId, elementId)}${questionId}/`, {
    method: "DELETE",
  });
}
