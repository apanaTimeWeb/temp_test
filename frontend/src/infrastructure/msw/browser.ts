import { setupWorker } from 'msw/browser';

/** Browser-only MSW worker for local scenario harnesses; no-op outside browser runtime. */
export const worker =
  typeof window !== 'undefined'
    ? setupWorker()
    : ({ use: () => undefined } as unknown as ReturnType<typeof setupWorker>);
