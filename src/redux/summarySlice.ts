import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ApiError, getErrorMessage } from "../api/client";
import { getOntologyTree } from "../api/ontologies";
import type { CourseTreeNode, Ontology, Question } from "../types/api";

export interface SummaryElementEntry {
  element: CourseTreeNode;
  elementNumber: number;
  questionNumbers: number[];
  questions: Question[];
}

export interface SummaryQuestionEntry {
  question: Question;
  element: CourseTreeNode;
  elementNumber: number;
  questionNumber: number;
}

interface SummaryState {
  ontology: Ontology | null;
  tree: CourseTreeNode[];
  loading: boolean;
  error: string | null;
}

const initialState: SummaryState = {
  ontology: null,
  tree: [],
  loading: false,
  error: null,
};

export const fetchSummaryTree = createAsyncThunk<
  { ontology: Ontology; tree: CourseTreeNode[] },
  string
>("summary/fetchSummaryTree", async (ontologyId) => getOntologyTree(ontologyId));

function rejectMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return getErrorMessage(error);
}

const summarySlice = createSlice({
  name: "summary",
  initialState,
  reducers: {
    clearSummaryError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSummaryTree.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.ontology = null;
        state.tree = [];
      })
      .addCase(fetchSummaryTree.fulfilled, (state, action) => {
        state.loading = false;
        state.ontology = action.payload.ontology;
        state.tree = action.payload.tree;
      })
      .addCase(fetchSummaryTree.rejected, (state, action) => {
        state.loading = false;
        state.error = rejectMessage(action.error);
      });
  },
});

export const { clearSummaryError } = summarySlice.actions;
export default summarySlice.reducer;
