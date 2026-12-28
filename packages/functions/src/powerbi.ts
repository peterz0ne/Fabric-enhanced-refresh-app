// Power BI REST helpers. Kept apart from function_app.ts so that file holds only registrations.

const API = 'https://api.powerbi.com/v1.0/myorg';

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function datasetPath(workspaceId: string, datasetId: string): string {
  return `/groups/${guid(workspaceId)}/datasets/${guid(datasetId)}`;
}

export function guid(value: string): string {
  if (!GUID.test(value)) throw new Error('Invalid ID.');
  return value;
}

export async function powerBi(
  token: string,
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<{ json: unknown; location: string }> {
  const response = await fetch(`${API}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(
      `Power BI returned ${response.status}: ${errorMessage(text)}`
    );
  }
  return {
    json: text ? (JSON.parse(text) as unknown) : null,
    location: response.headers.get('location') ?? '',
  };
}

function errorMessage(text: string): string {
  try {
    const body = JSON.parse(text) as {
      error?: { code?: string; message?: string };
      message?: string;
    };
    const message =
      body.error?.message ?? body.message ?? body.error?.code ?? text;
    return message.slice(0, 500);
  } catch {
    return text.slice(0, 500) || 'no details';
  }
}
