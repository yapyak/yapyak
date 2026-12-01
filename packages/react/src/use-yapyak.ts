import { useSyncExternalStore } from 'react';
import { getLocale } from 'yapyak';
import { getDevVersion, subscribeDev, subscribeLocale } from 'yapyak/internal';

const noopSubscribe = (): (() => void) => () => undefined;
const devSubscribe = import.meta.env?.DEV ? subscribeDev : noopSubscribe;

let depth = 0;

function release(): void {
  depth -= 1;
}

export function useYapyak(): () => void {
  if (depth === 0) {
    useSyncExternalStore(subscribeLocale, getLocale, getLocale);
    useSyncExternalStore(devSubscribe, getDevVersion, getDevVersion);
  }
  depth += 1;
  return release;
}
