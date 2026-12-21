import { apiFetch } from "./client";
import type {
  OntologyLists,
  OntologyModel,
  OntologyTreeResponse,
} from "../types/api";

export function getOntologyModels(compatibleOnly = false): Promise<OntologyModel[]> {
  const query = compatibleOnly ? "?compatible=true" : "";
  return apiFetch<OntologyModel[]>(`/api/ontology-models/${query}`);
}

export function getOntologies(modelNames: string[]): Promise<OntologyLists> {
  const query = modelNames.length
    ? `?models=${modelNames.map((name) => encodeURIComponent(name)).join(",")}`
    : "";
  return apiFetch<OntologyLists>(`/api/ontologies/${query}`);
}

export function getOntologyTree(id: string): Promise<OntologyTreeResponse> {
  return apiFetch<OntologyTreeResponse>(`/api/ontologies/${id}/tree/`);
}
