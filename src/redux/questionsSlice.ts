import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { ApiError, getErrorMessage } from "../api/client";
import { getOntologyTree } from "../api/ontologies";
import {
  createQuestion,
  deleteQuestion,
  getQuestions,
  updateQuestion,
} from "../api/questions";
import type {
  CourseTreeNode,
  Ontology,
  OntologyTreeResponse,
  Question,
  QuestionPayload,
} from "../types/api";

interface QuestionsState {
  ontology: Ontology | null;
  tree: CourseTreeNode[];
  selectedElementId: string | null;
  questions: Question[];
  loadingTree: boolean;
  loadingQuestions: boolean;
  mutationLoading: boolean;
  error: string | null;
}

const initialState: QuestionsState = {
  ontology: null,
  tree: [],
  selectedElementId: null,
  questions: [],
  loadingTree: false,
  loadingQuestions: false,
  mutationLoading: false,
  error: null,
};

export const fetchTree = createAsyncThunk<OntologyTreeResponse, string>(
  "questions/fetchTree",
  async (ontologyId) => getOntologyTree(ontologyId),
);

export const fetchQuestions = createAsyncThunk<
  Question[],
  { ontologyId: string; elementId: string }
>("questions/fetchQuestions", async ({ ontologyId, elementId }) =>
  getQuestions(ontologyId, elementId),
);

export const createQuestionThunk = createAsyncThunk<
  Question,
  { ontologyId: string; elementId: string; data: QuestionPayload }
>("questions/createQuestion", async ({ ontologyId, elementId, data }) =>
  createQuestion(ontologyId, elementId, data),
);

export const updateQuestionThunk = createAsyncThunk<
  Question,
  {
    ontologyId: string;
    elementId: string;
    questionId: string;
    data: Partial<QuestionPayload>;
  }
>("questions/updateQuestion", async ({ ontologyId, elementId, questionId, data }) =>
  updateQuestion(ontologyId, elementId, questionId, data),
);

export const deleteQuestionThunk = createAsyncThunk<
  void,
  { ontologyId: string; elementId: string; questionId: string }
>("questions/deleteQuestion", async ({ ontologyId, elementId, questionId }) => {
  await deleteQuestion(ontologyId, elementId, questionId);
});

function rejectMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return getErrorMessage(error);
}

function setNodeCount(
  nodes: CourseTreeNode[],
  elementId: string,
  count: number,
): CourseTreeNode[] {
  return nodes.map((node) => {
    if (node.id === elementId) {
      return { ...node, questions_count: count };
    }
    return { ...node, children: setNodeCount(node.children, elementId, count) };
  });
}

function adjustNodeCount(
  nodes: CourseTreeNode[],
  elementId: string,
  delta: number,
): CourseTreeNode[] {
  return nodes.map((node) => {
    if (node.id === elementId) {
      return {
        ...node,
        questions_count: Math.max(0, node.questions_count + delta),
      };
    }
    return { ...node, children: adjustNodeCount(node.children, elementId, delta) };
  });
}

const questionsSlice = createSlice({
  name: "questions",
  initialState,
  reducers: {
    setSelectedElement(state, action: PayloadAction<string | null>) {
      state.selectedElementId = action.payload;
      state.questions = [];
      state.error = null;
    },
    clearQuestionsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTree.pending, (state) => {
        state.loadingTree = true;
        state.error = null;
        state.ontology = null;
        state.tree = [];
        state.selectedElementId = null;
        state.questions = [];
      })
      .addCase(fetchTree.fulfilled, (state, action) => {
        state.loadingTree = false;
        state.ontology = action.payload.ontology;
        state.tree = action.payload.tree;
      })
      .addCase(fetchTree.rejected, (state, action) => {
        state.loadingTree = false;
        state.error = rejectMessage(action.error);
      })
      .addCase(fetchQuestions.pending, (state) => {
        state.loadingQuestions = true;
        state.error = null;
      })
      .addCase(fetchQuestions.fulfilled, (state, action) => {
        state.loadingQuestions = false;
        if (state.selectedElementId === action.meta.arg.elementId) {
          state.questions = action.payload;
          state.tree = setNodeCount(
            state.tree,
            action.meta.arg.elementId,
            action.payload.length,
          );
        }
      })
      .addCase(fetchQuestions.rejected, (state, action) => {
        state.loadingQuestions = false;
        state.error = rejectMessage(action.error);
      })
      .addCase(createQuestionThunk.pending, (state) => {
        state.mutationLoading = true;
      })
      .addCase(createQuestionThunk.fulfilled, (state, action) => {
        state.mutationLoading = false;
        if (state.selectedElementId === action.meta.arg.elementId) {
          state.questions.push(action.payload);
          state.tree = adjustNodeCount(state.tree, action.meta.arg.elementId, 1);
        }
      })
      .addCase(createQuestionThunk.rejected, (state) => {
        state.mutationLoading = false;
      })
      .addCase(updateQuestionThunk.pending, (state) => {
        state.mutationLoading = true;
      })
      .addCase(updateQuestionThunk.fulfilled, (state, action) => {
        state.mutationLoading = false;
        if (state.selectedElementId === action.meta.arg.elementId) {
          state.questions = state.questions.map((item) =>
            item.id === action.payload.id ? action.payload : item,
          );
        }
      })
      .addCase(updateQuestionThunk.rejected, (state) => {
        state.mutationLoading = false;
      })
      .addCase(deleteQuestionThunk.pending, (state) => {
        state.mutationLoading = true;
      })
      .addCase(deleteQuestionThunk.fulfilled, (state, action) => {
        state.mutationLoading = false;
        if (state.selectedElementId === action.meta.arg.elementId) {
          state.questions = state.questions.filter(
            (item) => item.id !== action.meta.arg.questionId,
          );
          state.tree = adjustNodeCount(state.tree, action.meta.arg.elementId, -1);
        }
      })
      .addCase(deleteQuestionThunk.rejected, (state) => {
        state.mutationLoading = false;
      });
  },
});

export const { setSelectedElement, clearQuestionsError } = questionsSlice.actions;
export default questionsSlice.reducer;
