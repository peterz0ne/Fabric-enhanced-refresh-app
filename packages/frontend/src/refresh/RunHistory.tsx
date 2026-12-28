import {
  CircleCheck,
  CircleMinus,
  CircleX,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { getRayfinClient } from '@/lib/rayfin-client';
import { cn } from '@/lib/utils';

import { ProgressBar } from './Loading';
import type { Target } from './ModelPicker';
import { Button, Card, ErrorText } from './ui';

interface Run {
  requestId: string;
  refreshType: string;
  startTime: string;
  endTime: string;
  status: string;
  extendedStatus: string;
}

interface Details {
  requestId: string;
  status: string;
  objects: { table: string; partition: string; status: string }[];
  messages: string[];
}

const POLL_MS = 10_000;

// Power BI reports a run that has not finished as "Unknown".
const isRunning = (run: Run) => run.status === 'Unknown';

const statusOf = (run: Run) =>
  run.extendedStatus && run.extendedStatus !== 'Unknown'
    ? run.extendedStatus
    : isRunning(run)
      ? 'In progress'
      : run.status;

function StatusBadge({ text }: { text: string }) {
  const Icon =
    text === 'Completed'
      ? CircleCheck
      : text === 'Failed'
        ? CircleX
        : text === 'In progress'
          ? LoaderCircle
          : CircleMinus;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-100 rounded-full border px-200 py-100-nudge text-[length:var(--text-200)] font-semibold',
        text === 'Failed'
          ? 'border-destructive text-destructive'
          : text === 'Completed' || text === 'In progress'
            ? 'border-brand bg-highlight text-highlight-foreground'
            : 'border-input text-muted-foreground'
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          'icon-size-100',
          text === 'In progress' && 'animate-spin motion-reduce:animate-none'
        )}
      />
      {text}
    </span>
  );
}

// "3 of 10" from the object statuses Power BI reports, when it reports any.
function progressLabel(details: Details | null) {
  const total = details?.objects.length ?? 0;
  if (!total) return 'Refresh running';
  const done = details!.objects.filter((o) => o.status === 'Completed').length;
  return `Refresh running: ${done} of ${total} objects done`;
}

const when = (value: string) =>
  value ? new Date(value).toLocaleString() : '—';

const failureText = (failure: unknown) =>
  failure instanceof Error ? failure.message : 'Request failed.';

export function RunHistory({
  target,
  reload,
}: {
  target: Target;
  reload: number;
}) {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const [cancelling, setCancelling] = useState('');
  const [opening, setOpening] = useState('');
  const [progress, setProgress] = useState<Details | null>(null);
  const [loaded, setLoaded] = useState('');

  const workspaceId = target.workspace.id;
  const datasetId = target.model.id;

  const request = `${reload}-${tick}`;
  const busy = loaded !== request;

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    void getRayfinClient()
      .then((client) =>
        client.functions.listRefreshes.invoke({ workspaceId, datasetId })
      )
      .then((result) => {
        if (!active) return;
        setError(result.error);
        setRuns(result.runs);
      })
      .catch((failure) => {
        if (!active) return;
        setError(failureText(failure));
        setRuns((current) => current ?? []);
      })
      .finally(() => {
        if (active) setLoaded(`${reload}-${tick}`);
      });
    return () => {
      active = false;
    };
  }, [workspaceId, datasetId, reload, tick]);

  const anyRunning = runs?.some(isRunning) ?? false;

  useEffect(() => {
    if (!anyRunning) return;
    const timer = setTimeout(refresh, POLL_MS);
    return () => clearTimeout(timer);
  }, [anyRunning, runs, refresh]);

  const running = runs?.find(
    (run) => isRunning(run) && run.refreshType === 'ViaEnhancedApi'
  );
  const runningId = running?.requestId;

  // Read the object statuses of the running refresh each time the list reloads.
  useEffect(() => {
    if (!runningId) return;
    let active = true;
    void getRayfinClient()
      .then((client) =>
        client.functions.getRefresh.invoke({
          workspaceId,
          datasetId,
          requestId: runningId,
        })
      )
      .then((result) => {
        if (active && !result.error) {
          setProgress({ requestId: runningId, ...result });
        }
      })
      // The bar then shows no count; the list reports its own errors.
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [workspaceId, datasetId, runningId, runs]);

  async function showDetails(requestId: string) {
    setOpening(requestId);
    setError('');
    try {
      const client = await getRayfinClient();
      const result = await client.functions.getRefresh.invoke({
        workspaceId,
        datasetId,
        requestId,
      });
      if (result.error) setError(result.error);
      else setDetails({ requestId, ...result });
    } catch (failure) {
      setError(failureText(failure));
    }
    setOpening('');
  }

  async function cancel(requestId: string) {
    setCancelling(requestId);
    setError('');
    try {
      const client = await getRayfinClient();
      const result = await client.functions.cancelRefresh.invoke({
        workspaceId,
        datasetId,
        requestId,
      });
      if (result.error) setError(result.error);
      else refresh();
    } catch (failure) {
      setError(failureText(failure));
    }
    setCancelling('');
  }

  return (
    <Card title="Run history">
      <Button className="self-start" busy={busy} onClick={refresh}>
        {!busy && <RefreshCw aria-hidden className="icon-size-200" />}
        Reload
      </Button>
      <ErrorText>{error}</ErrorText>
      {runs === null && <ProgressBar label="Loading run history" />}
      {runs?.length === 0 && !error && (
        <p className="text-300 text-muted-foreground">No refreshes yet.</p>
      )}
      <ul className="flex flex-col divide-y divide-border">
        {runs?.map((run) => (
          <li key={run.requestId} className="flex flex-col gap-200 py-300">
            <div className="flex flex-wrap items-center justify-between gap-200">
              <div className="text-300">
                <StatusBadge text={statusOf(run)} />
                <span className="ml-200 text-muted-foreground">
                  {run.refreshType} · {when(run.startTime)} to{' '}
                  {when(run.endTime)}
                </span>
              </div>
              {run.refreshType === 'ViaEnhancedApi' && (
                <div className="flex gap-200">
                  <Button
                    busy={opening === run.requestId}
                    onClick={() => void showDetails(run.requestId)}
                  >
                    Details
                  </Button>
                  {isRunning(run) && (
                    <Button
                      busy={cancelling === run.requestId}
                      onClick={() => void cancel(run.requestId)}
                    >
                      Cancel run
                    </Button>
                  )}
                </div>
              )}
            </div>
            {isRunning(run) && (
              <ProgressBar
                since={run.startTime}
                label={progressLabel(
                  progress?.requestId === run.requestId ? progress : null
                )}
              />
            )}
            {details?.requestId === run.requestId && (
              <div className="rounded-xl bg-muted p-300 text-200">
                <p>Status: {details.status || 'not reported'}</p>
                {details.objects.map((object) => (
                  <p key={`${object.table}/${object.partition}`}>
                    {object.table}
                    {object.partition && ` / ${object.partition}`}:{' '}
                    {object.status}
                  </p>
                ))}
                {details.messages.map((text, index) => (
                  <p key={index} className="break-words text-destructive">
                    {text}
                  </p>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
