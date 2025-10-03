export class MaterialsCache {
  private map = new Map<string, unknown>();
  get(key: string, factory: () => unknown) {
    if (!this.map.has(key)) this.map.set(key, factory());
    return this.map.get(key)!;
  }
  clear() {
    this.map.clear();
  }
}

