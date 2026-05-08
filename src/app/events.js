export function createEventBus() {
  const handlers = new Map();

  return {
    on(type, handler) {
      const list = handlers.get(type) ?? [];
      list.push(handler);
      handlers.set(type, list);
      return () => {
        handlers.set(type, (handlers.get(type) ?? []).filter((item) => item !== handler));
      };
    },
    emit(type, payload) {
      for (const handler of handlers.get(type) ?? []) {
        handler(payload);
      }
    }
  };
}
