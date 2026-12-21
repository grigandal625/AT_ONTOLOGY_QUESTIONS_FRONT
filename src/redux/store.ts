import { configureStore } from "@reduxjs/toolkit";
import ontologiesReducer from "./ontologiesSlice";
import ontologyQuestionsReducer from "./ontologyQuestionsSlice";
import questionsReducer from "./questionsSlice";
import summaryReducer from "./summarySlice";

const store = configureStore({
  reducer: {
    ontologies: ontologiesReducer,
    ontologyQuestions: ontologyQuestionsReducer,
    questions: questionsReducer,
    summary: summaryReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;
