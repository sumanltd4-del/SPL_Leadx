
export function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    console.warn("Service Worker is not supported.");
    return;
  }

  // Register only on production builds
  if (import.meta.env.PROD) {
    window.addEventListener("load", async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          "/sw.js",
          { scope: "/" }
        );

        console.log(
          "SPL LEADX Service Worker registered:",
          registration.scope
        );

        // Check for service worker updates
        registration.update().catch((error) => {
          console.warn("Service Worker update check failed:", error);
        });

      } catch (error) {
        console.error(
          "SPL LEADX Service Worker registration failed:",
          error
        );
      }
    });
  }
}
