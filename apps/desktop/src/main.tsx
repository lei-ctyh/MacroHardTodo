import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initDesktopLogger } from "./adapter/logger";
import "./styles.css";

initDesktopLogger();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
