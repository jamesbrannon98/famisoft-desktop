import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initData } from "./data/persistence";
import "./index.css";

// Start reading the data file right away; the UI waits for it in <DataGate>.
void initData();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
