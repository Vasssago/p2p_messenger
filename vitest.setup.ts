import { expect } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

// IndexedDB polyfill for node test env.
import "fake-indexeddb/auto";

expect.extend(matchers);
