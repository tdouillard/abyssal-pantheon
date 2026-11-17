// Typed publish/subscribe bus. Core emits, ui/render/audio subscribe.

type Handler<T> = (payload: T) => void;

/** Event bus whose event names and payloads are checked at compile time. */
export class EventBus<TEvents extends object> {
  private readonly handlers = new Map<keyof TEvents, Set<Handler<never>>>();

  /** Subscribes and returns an unsubscribe function. */
  on<K extends keyof TEvents>(event: K, handler: Handler<TEvents[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => set.delete(handler as Handler<never>);
  }

  emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    this.handlers.get(event)?.forEach((handler) => (handler as Handler<TEvents[K]>)(payload));
  }

  clear(): void {
    this.handlers.clear();
  }
}
