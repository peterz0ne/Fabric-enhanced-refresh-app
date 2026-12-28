import { useEffect, useState } from 'react';

import { getRayfinClient } from '@/lib/rayfin-client';

import { Dropdown } from './Dropdown';
import { ProgressBar } from './Loading';
import type { Target } from './ModelPicker';
import {
  DEFAULT_FORM,
  REFRESH_TYPES,
  toOptions,
  type FormState,
} from './options';
import { Button, Card, ErrorText, Field, control } from './ui';

export function RefreshForm({
  target,
  onStarted,
}: {
  target: Target;
  onStarted: () => void;
}) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [tables, setTables] = useState<string[]>([]);
  const [tableNote, setTableNote] = useState('');
  const [tablesLoading, setTablesLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [started, setStarted] = useState('');

  const workspaceId = target.workspace.id;
  const datasetId = target.model.id;
  const partial = form.commitMode === 'partialBatch';
  const usesPolicy = !partial && form.applyRefreshPolicy;
  const options = toOptions(form);
  const missingTable = form.objects.some((object) => !object.table.trim());

  useEffect(() => {
    let active = true;
    const unavailable = 'Table list unavailable. Type the names instead.';
    void getRayfinClient()
      .then((client) =>
        client.functions.listTables.invoke({ workspaceId, datasetId })
      )
      .then((result) => {
        if (!active) return;
        setTables(result.tables);
        setTableNote(result.error ? `${unavailable} (${result.error})` : '');
      })
      .catch(() => {
        if (active) setTableNote(unavailable);
      })
      .finally(() => {
        if (active) setTablesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspaceId, datasetId]);

  function update(patch: Partial<FormState>) {
    setForm((current) => ({ ...current, ...patch }));
    setConfirming(false);
    setStarted('');
  }

  function updateObject(
    index: number,
    patch: Partial<FormState['objects'][number]>
  ) {
    update({
      objects: form.objects.map((object, i) =>
        i === index ? { ...object, ...patch } : object
      ),
    });
  }

  // Adds every table not listed yet, so typed partition rows are kept.
  function selectAllTables() {
    const rows = form.objects.filter((object) => object.table);
    const listed = new Set(rows.map((object) => object.table));
    update({
      objects: [
        ...rows,
        ...tables
          .filter((table) => !listed.has(table))
          .map((table) => ({ table, partition: '' })),
      ],
    });
  }

  async function send() {
    setSending(true);
    setError('');
    try {
      const client = await getRayfinClient();
      const result = await client.functions.startRefresh.invoke({
        workspaceId,
        datasetId,
        options,
      });
      if (result.error) setError(result.error);
      else {
        setStarted(result.requestId);
        onStarted();
      }
    } catch (failure) {
      setError(
        `${failure instanceof Error ? failure.message : 'Request failed.'} Check the run history before trying again.`
      );
    }
    setSending(false);
    setConfirming(false);
  }

  return (
    <Card title="Refresh settings">
      <form
        className="flex flex-col gap-400"
        onSubmit={(event) => {
          event.preventDefault();
          if (missingTable) return;
          setError('');
          setConfirming(true);
        }}
      >
        <div className="grid gap-400 sm:grid-cols-2">
          <Dropdown
            label="Type"
            options={REFRESH_TYPES.map(([value, description]) => ({
              value,
              label: `${value} – ${description}`,
            }))}
            value={form.type}
            onChange={(type) => update({ type })}
          />
          <Dropdown
            label="Commit mode"
            hint={
              partial
                ? 'A failure can leave the model empty or partly loaded.'
                : 'A failure keeps the previous data.'
            }
            options={[
              { value: 'transactional', label: 'transactional' },
              { value: 'partialBatch', label: 'partialBatch' },
            ]}
            value={form.commitMode}
            onChange={(commitMode) => update({ commitMode })}
          />
          <Field label="Max parallelism">
            <input
              className={control}
              type="number"
              min={1}
              step={1}
              required
              value={form.maxParallelism}
              onChange={(event) =>
                update({ maxParallelism: event.target.value })
              }
            />
          </Field>
          <Field label="Retry count">
            <input
              className={control}
              type="number"
              min={0}
              step={1}
              required
              value={form.retryCount}
              onChange={(event) => update({ retryCount: event.target.value })}
            />
          </Field>
          <Field
            label="Timeout per attempt"
            hint="hh:mm:ss. At most 24 hours in total, retries included."
          >
            <input
              className={control}
              required
              pattern="(([01]\d|2[0-3]):[0-5]\d:[0-5]\d|24:00:00)"
              value={form.timeout}
              onChange={(event) => update({ timeout: event.target.value })}
            />
          </Field>
          <Field
            label="Effective date"
            hint="Used as today by the refresh policy. Blank means the current date."
          >
            <input
              className={control}
              type="date"
              disabled={!usesPolicy}
              value={form.effectiveDate}
              onChange={(event) =>
                update({ effectiveDate: event.target.value })
              }
            />
          </Field>
        </div>

        <label className="flex flex-wrap items-center gap-200 text-300 pointer-coarse:min-h-11">
          <input
            type="checkbox"
            className="pointer-coarse:size-5"
            checked={usesPolicy}
            disabled={partial}
            onChange={(event) =>
              update({ applyRefreshPolicy: event.target.checked })
            }
          />
          Apply the incremental refresh policy
          {partial && (
            <span className="text-muted-foreground">
              (not supported with partialBatch)
            </span>
          )}
        </label>

        <fieldset className="flex min-w-0 flex-col gap-200">
          <legend className="text-300 font-semibold mb-100">
            Tables and partitions
          </legend>
          <p className="text-200 text-muted-foreground">
            With none added, the whole model is refreshed. {tableNote}
          </p>
          {tablesLoading && <ProgressBar label="Loading table names" />}
          {form.objects.map((object, index) => (
            <div
              key={index}
              className="flex gap-200 max-sm:flex-col max-sm:rounded-md max-sm:border max-sm:border-border max-sm:p-200"
            >
              {tables.length > 0 ? (
                <Dropdown
                  label={`Table ${index + 1}`}
                  hideLabel
                  placeholder="Select a table"
                  options={tables.map((table) => ({
                    value: table,
                    label: table,
                  }))}
                  value={object.table}
                  onChange={(table) => updateObject(index, { table })}
                />
              ) : (
                <input
                  className={control}
                  aria-label={`Table ${index + 1}`}
                  placeholder="Table"
                  value={object.table}
                  onChange={(event) =>
                    updateObject(index, { table: event.target.value })
                  }
                />
              )}
              <input
                className={control}
                aria-label={`Partition ${index + 1}`}
                placeholder="Partition (optional)"
                value={object.partition}
                onChange={(event) =>
                  updateObject(index, { partition: event.target.value })
                }
              />
              <Button
                onClick={() =>
                  update({
                    objects: form.objects.filter((_, i) => i !== index),
                  })
                }
              >
                Remove
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-200">
            <Button
              onClick={() =>
                update({
                  objects: [...form.objects, { table: '', partition: '' }],
                })
              }
            >
              Add table
            </Button>
            {tables.length > 0 && (
              <Button onClick={selectAllTables}>
                Select all ({tables.length})
              </Button>
            )}
            {form.objects.length > 0 && (
              <Button onClick={() => update({ objects: [] })}>Clear</Button>
            )}
          </div>
        </fieldset>

        {missingTable && (
          <p className="text-200 text-muted-foreground">
            Choose a table in every row, or remove the empty rows.
          </p>
        )}

        {!confirming && (
          <Button
            type="submit"
            variant="primary"
            className="self-start max-sm:self-stretch"
            disabled={sending || missingTable}
          >
            Review refresh
          </Button>
        )}
      </form>

      {confirming && (
        <div className="flex flex-col gap-300 rounded-md border border-primary bg-muted p-400">
          <p className="text-300">
            This will refresh <strong>{target.model.name}</strong> in{' '}
            <strong>{target.workspace.name}</strong> with these settings:
          </p>
          <pre className="overflow-x-auto font-monospace text-200">
            {JSON.stringify(options, null, 2)}
          </pre>
          <div className="flex gap-200 max-sm:flex-col">
            <Button
              variant="primary"
              busy={sending}
              onClick={() => void send()}
            >
              {sending ? 'Starting…' : 'Start refresh'}
            </Button>
            <Button disabled={sending} onClick={() => setConfirming(false)}>
              Back
            </Button>
          </div>
        </div>
      )}
      {started && (
        <p role="status" className="text-300">
          Refresh accepted. Request ID {started}
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}
