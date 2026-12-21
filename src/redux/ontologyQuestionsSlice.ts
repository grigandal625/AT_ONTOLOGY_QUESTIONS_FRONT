import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ApiError, getErrorMessage } from "../api/client";
import { getOntologyQuestions, updateQuestion } from "../api/questions";
import type {
  OntologyQuestion,
  Question,
  QuestionPayload,
} from "../types/api";

interface OntologyQuestionsState {
  ontologyId: string | null;
  questions: OntologyQuestion[];
  loading: boolean;
  error: string | null;
}

const initialState: OntologyQuestionsState = {
  ontologyId: null,
  questions: [],
  loading: false,
  error: null,
};

export const fetchOntologyQuestions = createAsyncThunk<
  OntologyQuestion[],
  string
>("ontologyQuestions/fetchOntologyQuestions", async (ontologyId) =>
  getOntologyQuestions(ontologyId),
);

export const saveOntologyQuestion = createAsyncThunk<
  { question: Question; questionId: string },
  {
    ontologyId: string;
    elementId: string;
    questionId: string;
    data: Partial<QuestionPayload>;
  }
>(
  "ontologyQuestions/saveOntologyQuestion",
  async ({ ontologyId, elementId, questionId, data }) => ({
    question: await updateQuestion(ontologyId, elementId, questionId, data),
    questionId,
  }),
);

function rejectMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return getErrorMessage(error);
}

const ontologyQuestionsSlice = createSlice({
  name: "ontologyQuestions",
  initialState,
  reducers: {
    clearOntologyQuestionsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOntologyQuestions.pending, (state, action) => {
        state.ontologyId = action.meta.arg;
        state.loading = true;
        state.error = null;
        state.questions = [];
      })
      .addCase(fetchOntologyQuestions.fulfilled, (state, action) => {
        state.loading = false;
        state.questions = action.payload;
      })
      .addCase(fetchOntologyQuestions.rejected, (state, action) => {
        state.loading = false;
        state.error = rejectMessage(action.error);
      })
      .addCase(saveOntologyQuestion.fulfilled, (state, action) => {
        state.error = null;
        state.questions = state.questions.map((item) =>
          item.id === action.meta.arg.questionId
            ? { ...action.payload.question, element_id: item.element_id }
            : item,
        );
      })
      .addCase(saveOntologyQuestion.rejected, (state, action) => {
        state.error = rejectMessage(action.error);
      });
  },
});

export const { clearOntologyQuestionsError } = ontologyQuestionsSlice.actions;
export default ontologyQuestionsSlice.reducer;
