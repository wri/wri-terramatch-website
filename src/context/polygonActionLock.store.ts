import { useSyncExternalStore } from "react";

type Listener = () => void;

type PolygonJob = {
  tableLabel?: string;
};

const runningJobs = new Set<PolygonJob>();
const listeners = new Set<Listener>();

const notify = () => listeners.forEach(listener => listener());

const subscribe = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const isPolygonActionLocked = () => runningJobs.size > 0;

const getPolygonTableLockLabel = () => {
  for (const { tableLabel } of runningJobs) {
    if (tableLabel != null) return tableLabel;
  }
  return undefined;
};

const isUnlockedOnServer = () => false;

const noTableLockOnServer = () => undefined;

export const startPolygonJob = (job: PolygonJob = {}) => {
  const entry = { ...job };
  runningJobs.add(entry);
  notify();
  return () => {
    if (runningJobs.delete(entry)) notify();
  };
};

export const runWithPolygonActionLock = async <T>(run: () => Promise<T>): Promise<T> => {
  const end = startPolygonJob();
  try {
    return await run();
  } finally {
    end();
  }
};

export const usePolygonActionLocked = () => useSyncExternalStore(subscribe, isPolygonActionLocked, isUnlockedOnServer);

export const usePolygonTableLockLabel = () =>
  useSyncExternalStore(subscribe, getPolygonTableLockLabel, noTableLockOnServer);
