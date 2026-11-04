import "server-only";
import { mockDataServices } from "@/data/mock/services";
import { SupabaseAdapterNotImplementedError } from "@/data/supabase";
import type { DataServices } from "@/data/repositories/contracts";

/** Server-only service locator; v1 always uses mock repositories unless explicitly misconfigured. */
export function getDataServices(): DataServices {
  const source = process.env.DATA_SOURCE ?? "mock";
  if (source === "mock") return mockDataServices;
  if (source === "supabase") throw new SupabaseAdapterNotImplementedError();
  throw new Error(`Unsupported DATA_SOURCE: ${source}`);
}
