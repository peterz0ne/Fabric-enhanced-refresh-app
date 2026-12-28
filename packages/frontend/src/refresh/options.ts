export const REFRESH_TYPES = [
  ['automatic', 'Process only what needs it'],
  ['full', 'Reload data and recalculate'],
  ['dataOnly', 'Reload data, no recalculation'],
  ['calculate', 'Recalculate only'],
  ['clearValues', 'Empty the selected objects'],
  ['defragment', 'Defragment dictionaries'],
] as const;

export interface FormState {
  type: string;
  commitMode: string;
  maxParallelism: string;
  retryCount: string;
  timeout: string;
  applyRefreshPolicy: boolean;
  effectiveDate: string;
  objects: { table: string; partition: string }[];
}

export const DEFAULT_FORM: FormState = {
  type: 'automatic',
  commitMode: 'transactional',
  maxParallelism: '10',
  retryCount: '0',
  timeout: '05:00:00',
  applyRefreshPolicy: true,
  effectiveDate: '',
  objects: [],
};

/** The request exactly as it will be sent. */
export function toOptions(form: FormState) {
  const applyRefreshPolicy =
    form.commitMode === 'partialBatch' ? false : form.applyRefreshPolicy;
  const objects = form.objects
    .map(({ table, partition }) => ({
      table: table.trim(),
      partition: partition.trim(),
    }))
    .filter(({ table, partition }) => table || partition)
    .map(({ table, partition }) =>
      partition ? { table, partition } : { table }
    );

  return {
    type: form.type,
    commitMode: form.commitMode,
    maxParallelism: Number(form.maxParallelism),
    retryCount: Number(form.retryCount),
    timeout: form.timeout.trim(),
    applyRefreshPolicy,
    ...(applyRefreshPolicy && form.effectiveDate
      ? { effectiveDate: form.effectiveDate }
      : {}),
    ...(objects.length ? { objects } : {}),
  };
}
