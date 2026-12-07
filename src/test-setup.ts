import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// senza globals di vitest, Testing Library non pulisce da sola tra un test e l'altro
afterEach(() => cleanup());
