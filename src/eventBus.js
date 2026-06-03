/**
 * Lightweight pub/sub for decoupled module communication.
 */

const listeners = new Map();

function on(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
  return () => off(event, handler);
}

function off(event, handler) {
  const set = listeners.get(event);
  if (set) set.delete(handler);
}

function emit(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  for (const handler of set) {
    try {
      handler(payload);
    } catch (error) {
      console.error(`Event handler error (${event}):`, error);
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { on, off, emit };
}
