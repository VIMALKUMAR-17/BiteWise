// jsdom has no ResizeObserver, which the chart library uses to measure its container.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
