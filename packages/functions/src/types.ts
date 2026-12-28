/**
 * Function schema types for RayfinClient.
 *
 * AUTO-GENERATED — do not edit manually.
 * Re-generated automatically when function source files change.
 *
 * If this file is not updating automatically, run:
 *   rayfin dev functions apply
 *
 * The schema is a closed object type: only the function names listed
 * below are accepted by RayfinClient.functions.<name>.invoke(...).
 * Adding, renaming, or changing the signature of a udf.func() call
 * regenerates this file and surfaces type errors at every consumer.
 *
 * IMPORTANT: This file must NOT import any Node.js packages — it is
 * resolved by the frontend app's TypeScript compiler.
 */

export type AppFunctionsSchema = {
  listWorkspaces: {
    input: Record<string, never>;
    output: { error: string; items: { id: string; name: string }[] };
  };
  listModels: {
    input: { workspaceId: string };
    output: { error: string; items: { id: string; name: string }[] };
  };
  listTables: {
    input: { workspaceId: string; datasetId: string };
    output: { error: string; tables: string[] };
  };
  startRefresh: {
    input: { workspaceId: string; datasetId: string; options: { type: string; commitMode: string; maxParallelism: number; retryCount: number; timeout: string; applyRefreshPolicy: boolean; effectiveDate?: undefined | string; objects?: undefined | { table: string; partition?: undefined | string }[] } };
    output: { error: string; requestId: string };
  };
  listRefreshes: {
    input: { workspaceId: string; datasetId: string };
    output: { error: string; runs: { requestId: string; refreshType: string; startTime: string; endTime: string; status: string; extendedStatus: string }[] };
  };
  getRefresh: {
    input: { workspaceId: string; datasetId: string; requestId: string };
    output: { error: string; status: string; objects: { table: string; partition: string; status: string }[]; messages: string[] };
  };
  cancelRefresh: {
    input: { workspaceId: string; datasetId: string; requestId: string };
    output: { error: string };
  };
};
