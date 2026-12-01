import { useSyncExternalStore } from "react";

type Listener = () => void;

let runningActionCount = 0;
const listeners = new Set<Listener>();

const notify = () => listeners.forEach(listener => listener());

const subscribe = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const isPolygonActionLocked = () => runningActionCount > 0;

const isUnlockedOnServer = () => false;

export const runWithPolygonActionLock = async <T>(run: () => Promise<T>): Promise<T> => {
  runningActionCount += 1;
  notify();
  try {
    return await run();
  } finally {
    runningActionCount -= 1;
    notify();
  }
};

export const usePolygonActionLocked = () => useSyncExternalStore(subscribe, isPolygonActionLocked, isUnlockedOnServer);
