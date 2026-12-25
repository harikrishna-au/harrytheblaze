/** Entry for `npm run dev:ui`: the real app with a pretend sign-in and backend. */
import "./mock/backend";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import "../index.css";
import "../theme.css";
import App from "../App";

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>,
);
