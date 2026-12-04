import { RouterProvider } from "react-router/dom";
import { DataGate } from "@/app/DataGate";
import { router } from "@/app/router";
import { ThemeProvider } from "@/app/ThemeProvider";

function App() {
  return (
    <ThemeProvider>
      <DataGate>
        <RouterProvider router={router} />
      </DataGate>
    </ThemeProvider>
  );
}

export default App;
