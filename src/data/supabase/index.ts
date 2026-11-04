export class SupabaseAdapterNotImplementedError extends Error {
  constructor() {
    super(
      "Supabase is intentionally not connected in v1. Implement the repository contracts before selecting this data source.",
    );
    this.name = "SupabaseAdapterNotImplementedError";
  }
}
