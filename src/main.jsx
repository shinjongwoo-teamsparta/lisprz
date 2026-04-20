import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import CodeMorph from "./code-morph.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <CodeMorph />
  </StrictMode>,
);
