import { useCallback, useEffect, useState } from 'react';

import { getRayfinClient } from '@/lib/rayfin-client';

import { Dropdown } from './Dropdown';
import { ProgressBar } from './Loading';
import { Button, Card, ErrorText } from './ui';

export interface Item {
  id: string;
  name: string;
}

export interface Target {
  workspace: Item;
  model: Item;
}

interface Loaded {
  items: Item[];
  error: string;
  loading: boolean;
}

const EMPTY: Loaded = { items: [], error: '', loading: false };
const LOADING: Loaded = { items: [], error: '', loading: true };

async function load(
  request: () => Promise<{ error: string; items: Item[] }>
): Promise<Loaded> {
  try {
    const { error, items } = await request();
    const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));
    return { items: sorted, error, loading: false };
  } catch (error) {
    return {
      items: [],
      error: error instanceof Error ? error.message : 'Request failed.',
      loading: false,
    };
  }
}

const toOption = ({ id, name }: Item) => ({ value: id, label: name });

export function ModelPicker({
  onSelect,
}: {
  onSelect: (target: Target | null) => void;
}) {
  const [workspaces, setWorkspaces] = useState<Loaded>(LOADING);
  const [models, setModels] = useState<Loaded>(EMPTY);
  const [modelId, setModelId] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');

  const fetchWorkspaces = useCallback(
    () =>
      load(async () =>
        (await getRayfinClient()).functions.listWorkspaces.invoke()
      ),
    []
  );

  useEffect(() => {
    let active = true;
    void fetchWorkspaces().then((result) => {
      if (active) setWorkspaces(result);
    });
    return () => {
      active = false;
    };
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    void load(async () =>
      (await getRayfinClient()).functions.listModels.invoke({ workspaceId })
    ).then((result) => {
      if (active) setModels(result);
    });
    return () => {
      active = false;
    };
  }, [workspaceId]);

  function chooseWorkspace(id: string) {
    if (id === workspaceId) return;
    setWorkspaceId(id);
    setModels(LOADING);
    setModelId('');
    onSelect(null);
  }

  function chooseModel(id: string) {
    setModelId(id);
    const workspace = workspaces.items.find((item) => item.id === workspaceId);
    const model = models.items.find((item) => item.id === id);
    onSelect(workspace && model ? { workspace, model } : null);
  }

  return (
    <Card title="Semantic model">
      <div className="grid gap-400 sm:grid-cols-2">
        <Dropdown
          label="Workspace"
          placeholder="Select a workspace"
          hint={
            workspaces.loading
              ? undefined
              : `${workspaces.items.length} workspaces`
          }
          options={workspaces.items.map(toOption)}
          value={workspaceId}
          loading={workspaces.loading}
          onChange={chooseWorkspace}
        />
        <Dropdown
          label="Semantic model"
          placeholder="Select a semantic model"
          hint={
            models.loading
              ? undefined
              : workspaceId
                ? `${models.items.length} models in this workspace`
                : 'Choose a workspace first'
          }
          options={models.items.map(toOption)}
          value={modelId}
          disabled={!workspaceId}
          loading={models.loading}
          onChange={chooseModel}
        />
      </div>
      {workspaces.loading && <ProgressBar label="Loading workspaces" />}
      {models.loading && (
        <ProgressBar key={workspaceId} label="Loading semantic models" />
      )}
      <ErrorText>{workspaces.error || models.error}</ErrorText>
      {workspaces.error && (
        <Button
          className="self-start"
          onClick={() => {
            setWorkspaces(LOADING);
            void fetchWorkspaces().then(setWorkspaces);
          }}
        >
          Try again
        </Button>
      )}
    </Card>
  );
}
