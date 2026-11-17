// Generic id -> definition store used for all content tables.

/** Read-only lookup of definitions by id. */
export class Registry<T extends { id: string }> {
  private readonly byId = new Map<string, T>();

  constructor(
    private readonly label: string,
    items: readonly T[] = [],
  ) {
    items.forEach((item) => this.add(item));
  }

  add(item: T): void {
    if (this.byId.has(item.id)) throw new Error(`Duplicate ${this.label} id: ${item.id}`);
    this.byId.set(item.id, item);
  }

  get(id: string): T {
    const item = this.byId.get(id);
    if (!item) throw new Error(`Unknown ${this.label} id: ${id}`);
    return item;
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  all(): T[] {
    return [...this.byId.values()];
  }
}
