export type CourseElementType = "section" | "subsection" | "topic" | "subtopic";

export interface OntologyModel {
  id: string;
  name: string;
  label: string | null;
  description: string | null;
  compatible: boolean;
  errors: string[];
}

export interface Ontology {
  id: string;
  name: string;
  label: string | null;
  description: string | null;
  user_id: number | null;
  elements_count?: number;
}

export interface OntologyLists {
  public: Ontology[];
  personal: Ontology[];
}

export interface CourseTreeNode {
  id: string;
  name: string;
  label: string | null;
  description: string | null;
  type: CourseElementType;
  type_label: string;
  parent_id: string | null;
  warning: string | null;
  questions_count: number;
  children: CourseTreeNode[];
}

export interface OntologyTreeResponse {
  ontology: Ontology;
  tree: CourseTreeNode[];
}

export interface Answer {
  answer: string;
  correct: boolean;
}

export interface Question {
  id: string;
  question: string;
  difficulty: number;
  answers: Answer[];
  bush: string | null;
}

export interface OntologyQuestion extends Question {
  element_id: string;
}

export interface QuestionPayload {
  question: string;
  difficulty: number;
  answers: Answer[];
  bush?: string | null;
}

export interface ModelSettingsValues {
  course_element_type_name: string;
  section_type_name: string;
  subsection_type_name: string;
  topic_type_name: string;
  subtopic_type_name: string;
  competence_type_name: string;
  hierarchy_relationship_type_name: string;
  agregation_relationship_type_name: string;
  association_relationship_type_name: string;
  weak_relationship_type_name: string;
  competence_hierarchy_relationship_type_name: string;
  competence_to_element_relationship_type_name: string;
  section_question_field_name: string;
  subsection_question_field_name: string;
  topic_question_field_name: string;
  subtopic_question_field_name: string;
  competence_code_field_name: string;
  competence_description_field_name: string;
  competence_to_element_weight_field_name: string;
}

export type ModelSettingsDefaults = ModelSettingsValues;

export interface SaveModelSettingsData extends ModelSettingsValues {
  ontology_model_name: string;
}

export interface ModelSettings extends SaveModelSettingsData {
  id: string;
}
