
import type { ProtocolAdapter } from "../interfaces/protocol-adapter.js";

export class AdapterRegistry {
  private adapters = new Map<string, ProtocolAdapter>();

  register(adapter: ProtocolAdapter): void {
    const key = adapter.protocol.toLowerCase();

    if (this.adapters.has(key)) {
      throw new Error(`Adapter already registered: ${key}`);
    }

    this.adapters.set(key, adapter);
  }

  get(protocol: string): ProtocolAdapter {
    const adapter = this.adapters.get(protocol.toLowerCase());

    if (!adapter) {
      throw new Error(
        `Unsupported communication protocol: ${protocol}`,
      );
    }

    return adapter;
  }

  list(): string[] {
    return [...this.adapters.keys()];
  }
}