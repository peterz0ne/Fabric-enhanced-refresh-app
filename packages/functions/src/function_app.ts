import {
  UserDataFunctions,
  AudienceType,
  type RayfinContext,
} from '@microsoft/fabric-user-data-functions';

import {
  datasetPath,
  guid,
  powerBi,
} from './powerbi.js';

// A Power BI audience would need the item to have its own identity, so the
// Fabric token is used for the Power BI API.
type Ctx = RayfinContext<Record<string, never>, AudienceType.Fabric>;

interface NamedItem {
  id: string;
  name: string;
}

interface RefreshObject {
  table: string;
  partition?: string;
}

interface RefreshOptions {
  type: string;
  commitMode: string;
  maxParallelism: number;
  retryCount: number;
  timeout: string;
  applyRefreshPolicy: boolean;
  effectiveDate?: string;
  objects?: RefreshObject[];
}

interface RefreshRun {
  requestId: string;
  refreshType: string;
  startTime: string;
  endTime: string;
  status: string;
  extendedStatus: string;
}

interface RefreshObjectStatus {
  table: string;
  partition: string;
  status: string;
}

const udf = new UserDataFunctions();

const TYPES = [
  'full',
  'automatic',
  'dataOnly',
  'calculate',
  'clearValues',
  'defragment',
];

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected error.';
}

async function guard<T>(
  ctx: Ctx,
  work: (token: string) => Promise<T>
): Promise<{ error: string; value: T | null }> {
  try {
    return { error: '', value: await work(ctx.Tokens.Fabric) };
  } catch (error) {
    return { error: message(error), value: null };
  }
}

udf.func(
  'listWorkspaces',
  async (ctx: Ctx): Promise<{ error: string; items: NamedItem[] }> => {
    const { error, value } = await guard(ctx, async (token) => {
      const { json } = await powerBi(token, '/groups?$top=5000');
      return (json as { value: NamedItem[] }).value.map(({ id, name }) => ({
        id,
        name,
      }));
    });
    return { error, items: value ?? [] };
  },
  []
);

udf.func(
  'listModels',
  async (
    workspaceId: string,
    ctx: Ctx
  ): Promise<{ error: string; items: NamedItem[] }> => {
    const { error, value } = await guard(ctx, async (token) => {
      const { json } = await powerBi(
        token,
        `/groups/${guid(workspaceId)}/datasets`
      );
      return (json as { value: NamedItem[] }).value.map(({ id, name }) => ({
        id,
        name,
      }));
    });
    return { error, items: value ?? [] };
  },
  []
);

udf.func(
  'listTables',
  async (
    workspaceId: string,
    datasetId: string,
    ctx: Ctx
  ): Promise<{ error: string; tables: string[] }> => {
    const { error, value } = await guard(ctx, async (token) => {
      const { json } = await powerBi(
        token,
        `${datasetPath(workspaceId, datasetId)}/executeQueries`,
        {
          method: 'POST',
          body: { queries: [{ query: 'EVALUATE INFO.VIEW.TABLES()' }] },
        }
      );
      const rows = (
        json as { results: { tables: { rows: Record<string, unknown>[] }[] }[] }
      ).results[0].tables[0].rows;
      return rows.map((row) => String(row['[Name]'])).sort();
    });
    return { error, tables: value ?? [] };
  },
  []
);

udf.func(
  'startRefresh',
  async (
    workspaceId: string,
    datasetId: string,
    options: RefreshOptions,
    ctx: Ctx
  ): Promise<{ error: string; requestId: string }> => {
    const { error, value } = await guard(ctx, async (token) => {
      const { location } = await powerBi(
        token,
        `${datasetPath(workspaceId, datasetId)}/refreshes`,
        { method: 'POST', body: toRequestBody(options) }
      );
      return location.split('/').pop() ?? '';
    });
    return { error, requestId: value ?? '' };
  },
  []
);

/** Rebuilds the body from known fields only, rejecting invalid combinations. */
function toRequestBody(options: RefreshOptions) {
  const {
    type,
    commitMode,
    maxParallelism,
    retryCount,
    timeout,
    applyRefreshPolicy,
    effectiveDate,
    objects,
  } = options;

  if (!TYPES.includes(type)) throw new Error('Unknown refresh type.');
  if (commitMode !== 'transactional' && commitMode !== 'partialBatch') {
    throw new Error('Unknown commit mode.');
  }
  if (commitMode === 'partialBatch' && applyRefreshPolicy) {
    throw new Error('partialBatch requires applyRefreshPolicy to be off.');
  }
  if (!Number.isInteger(maxParallelism) || maxParallelism < 1) {
    throw new Error('Max parallelism must be a whole number of at least 1.');
  }
  if (!Number.isInteger(retryCount) || retryCount < 0) {
    throw new Error('Retry count must be a whole number of at least 0.');
  }
  const time = /^(\d{2}):([0-5]\d):([0-5]\d)$/.exec(timeout);
  const seconds = time
    ? Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3])
    : 0;
  if (seconds <= 0 || seconds > 24 * 3600) {
    throw new Error('Timeout must be hh:mm:ss, up to 24:00:00.');
  }

  return {
    type,
    commitMode,
    maxParallelism,
    retryCount,
    timeout,
    applyRefreshPolicy,
    ...(applyRefreshPolicy && effectiveDate ? { effectiveDate } : {}),
    ...(objects?.length
      ? {
          objects: objects.map(({ table, partition }) => {
            if (!table) throw new Error('Every object needs a table name.');
            return partition ? { table, partition } : { table };
          }),
        }
      : {}),
  };
}

udf.func(
  'listRefreshes',
  async (
    workspaceId: string,
    datasetId: string,
    ctx: Ctx
  ): Promise<{ error: string; runs: RefreshRun[] }> => {
    const { error, value } = await guard(ctx, async (token) => {
      const { json } = await powerBi(
        token,
        `${datasetPath(workspaceId, datasetId)}/refreshes?$top=20`
      );
      return (json as { value: Partial<RefreshRun>[] }).value.map((run) => ({
        requestId: run.requestId ?? '',
        refreshType: run.refreshType ?? '',
        startTime: run.startTime ?? '',
        endTime: run.endTime ?? '',
        status: run.status ?? '',
        extendedStatus: run.extendedStatus ?? '',
      }));
    });
    return { error, runs: value ?? [] };
  },
  []
);

udf.func(
  'getRefresh',
  async (
    workspaceId: string,
    datasetId: string,
    requestId: string,
    ctx: Ctx
  ): Promise<{
    error: string;
    status: string;
    objects: RefreshObjectStatus[];
    messages: string[];
  }> => {
    const { error, value } = await guard(ctx, async (token) => {
      const { json } = await powerBi(
        token,
        `${datasetPath(workspaceId, datasetId)}/refreshes/${guid(requestId)}`
      );
      return json as {
        status?: string;
        extendedStatus?: string;
        objects?: Partial<RefreshObjectStatus>[];
        messages?: { message?: string }[];
      };
    });
    return {
      error,
      status: value?.extendedStatus ?? value?.status ?? '',
      objects: (value?.objects ?? []).map((object) => ({
        table: object.table ?? '',
        partition: object.partition ?? '',
        status: object.status ?? '',
      })),
      messages: (value?.messages ?? []).map((item) => item.message ?? ''),
    };
  },
  []
);

udf.func(
  'cancelRefresh',
  async (
    workspaceId: string,
    datasetId: string,
    requestId: string,
    ctx: Ctx
  ): Promise<{ error: string }> => {
    const { error } = await guard(ctx, async (token) => {
      await powerBi(
        token,
        `${datasetPath(workspaceId, datasetId)}/refreshes/${guid(requestId)}`,
        { method: 'DELETE' }
      );
    });
    return { error };
  },
  []
);
