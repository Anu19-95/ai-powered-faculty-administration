import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Global Fetch Interceptor to ensure Authorization headers are automatically appended
const originalFetch = window.fetch;
const customFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const token = localStorage.getItem("session_token");
  
  let reqUrl = "";
  if (typeof input === "string") {
    reqUrl = input;
  } else if (input instanceof URL) {
    reqUrl = input.toString();
  } else if (input instanceof Request) {
    reqUrl = input.url;
  }

  const isApi = reqUrl.startsWith("/api/") || reqUrl.includes("/api/");

  if (token && isApi) {
    if (input instanceof Request) {
      const newHeaders = new Headers(input.headers);
      if (!newHeaders.has("Authorization")) {
        newHeaders.set("Authorization", `Bearer ${token}`);
      }
      try {
        const clonedRequest = new Request(input, {
          headers: newHeaders
        });
        return originalFetch(clonedRequest);
      } catch (e) {
        return originalFetch(input, init);
      }
    } else {
      const newInit = { ...init };
      const headers = new Headers(newInit.headers || {});
      if (!headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      newInit.headers = headers;
      return originalFetch(input, newInit);
    }
  }
  return originalFetch(input, init);
};

try {
  Object.defineProperty(window, 'fetch', {
    value: customFetch,
    configurable: true,
    writable: true,
    enumerable: true
  });
} catch (e) {
  try {
    (window as any).fetch = customFetch;
  } catch (err) {
    console.warn("Could not override window.fetch automatically:", err);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

