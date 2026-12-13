import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { settingsService } from '../services/settingsService';
import { alertService } from '../services/alertService';

interface UseWorkoutTimersOptions {
  onAppBackground?: () => void;
}

export function formatElapsedSeconds(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function useWorkoutTimers({ onAppBackground }: UseWorkoutTimersOptions = {}) {
  const startedAtMsRef = useRef<number>(Date.now());
  const restEndAtMsRef = useRef<number | null>(null);
  const lastAlertedSecondRef = useRef<number | null>(null);
  const onAppBackgroundRef = useRef(onAppBackground);

  useEffect(() => {
    onAppBackgroundRef.current = onAppBackground;
  }, [onAppBackground]);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restTimeLeft, setRestTimeLeft] = useState<number | null>(null);

  useEffect(() => {
    alertService.preload();
  }, []);

  const syncTimersWithClock = useCallback(() => {
    const now = Date.now();

    const elapsed = Math.max(0, Math.floor((now - startedAtMsRef.current) / 1000));
    setElapsedSeconds(elapsed);

    if (restEndAtMsRef.current !== null) {
      const remainingMs = restEndAtMsRef.current - now;

      if (remainingMs <= 0) {
        restEndAtMsRef.current = null;
        lastAlertedSecondRef.current = null;
        setRestTimeLeft(null);
        alertService.playBeep();
        alertService.vibrateDone();
      } else {
        const remainingSecs = Math.ceil(remainingMs / 1000);
        setRestTimeLeft(remainingSecs);

        if (remainingSecs <= 5 && lastAlertedSecondRef.current !== remainingSecs) {
          lastAlertedSecondRef.current = remainingSecs;
          alertService.playBeep();
          alertService.vibrateTick();
        }
      }
    }
  }, []);

  useEffect(() => {
    syncTimersWithClock();
    const interval = setInterval(syncTimersWithClock, 250);

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncTimersWithClock();
      } else if (nextState === 'background' || nextState === 'inactive') {
        onAppBackgroundRef.current?.();
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [syncTimersWithClock]);

  const startRestTimer = useCallback((seconds: number) => {
    const fallbackRest = settingsService.getSettings().defaultRestSeconds || 60;
    const timeToSet = seconds > 0 ? seconds : fallbackRest;
    restEndAtMsRef.current = Date.now() + timeToSet * 1000;
    lastAlertedSecondRef.current = null;
    setRestTimeLeft(timeToSet);
  }, []);

  const addRestTime = useCallback((secondsToAdd: number) => {
    const now = Date.now();
    const baseEnd =
      restEndAtMsRef.current !== null && restEndAtMsRef.current > now
        ? restEndAtMsRef.current
        : now;
    const updatedEnd = baseEnd + secondsToAdd * 1000;
    restEndAtMsRef.current = updatedEnd;

    const remainingSecs = Math.max(1, Math.ceil((updatedEnd - now) / 1000));
    if (remainingSecs > 5) {
      lastAlertedSecondRef.current = null;
    }
    setRestTimeLeft(remainingSecs);
  }, []);

  const cancelRestTimer = useCallback(() => {
    restEndAtMsRef.current = null;
    lastAlertedSecondRef.current = null;
    setRestTimeLeft(null);
  }, []);

  const restoreTimersFromDraft = useCallback(
    (startedAtMs: number, restEndAtMs?: number | null) => {
      startedAtMsRef.current = startedAtMs;
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));

      if (typeof restEndAtMs === 'number' && restEndAtMs > Date.now()) {
        restEndAtMsRef.current = restEndAtMs;
        setRestTimeLeft(Math.max(1, Math.ceil((restEndAtMs - Date.now()) / 1000)));
      }
    },
    []
  );

  const clearRestReference = useCallback(() => {
    restEndAtMsRef.current = null;
    lastAlertedSecondRef.current = null;
  }, []);

  return {
    elapsedSeconds,
    restTimeLeft,
    startedAtMsRef,
    restEndAtMsRef,
    startRestTimer,
    addRestTime,
    cancelRestTimer,
    restoreTimersFromDraft,
    clearRestReference,
    formatElapsed: formatElapsedSeconds,
  };
}