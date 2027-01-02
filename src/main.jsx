
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";

import App from "./App";
import AppErrorBoundary from "./components/AppErrorBoundary";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";

import "./index.css";
import { initializeNativePlatform, initializeTrustedDevice } from "@spl-platform";
import { supabase } from "./lib/supabase";
async function bootstrap() {
await initializeTrustedDevice();
void initializeNativePlatform(supabase).catch(() => console.warn("Native integration could not initialize."));
ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <AppErrorBoundary>
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <App />
        </NotificationProvider>

        <Toaster
          position="top-center"
          richColors
          closeButton
          duration={3500}
        />
      </AuthProvider>
    </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>
);
}
void bootstrap();

