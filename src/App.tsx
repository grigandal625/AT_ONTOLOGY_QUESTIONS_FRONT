import { createBrowserRouter, RouterProvider } from "react-router";
import { App as AntApp } from "antd";
import OntologyListPage from "./pages/OntologyListPage";
import OntologyQuestionsPage from "./pages/OntologyQuestionsPage";
import OntologySummaryPage from "./pages/OntologySummaryPage";
import ModelSettingsPage from "./pages/ModelSettingsPage";
import TokenPage from "./pages/TokenPage";

const router = createBrowserRouter([
  { path: "/", element: <OntologyListPage /> },
  { path: "/ontologies/:id", element: <OntologyQuestionsPage /> },
  { path: "/ontologies/:id/elements/:elementId", element: <OntologyQuestionsPage /> },
  { path: "/ontologies/:id/summary", element: <OntologySummaryPage /> },
  { path: "/settings", element: <ModelSettingsPage /> },
  { path: "/token", element: <TokenPage /> },
]);

export default function App() {
  return (
    <AntApp>
      <RouterProvider router={router} />
    </AntApp>
  );
}
