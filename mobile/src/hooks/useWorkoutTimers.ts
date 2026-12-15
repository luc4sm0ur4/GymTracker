import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { settingsService } from '../services/settingsService';
import { alertService } from '../services/alertService';

interface UseWorkoutTimersOptions {
  onAppBackground?: () => void;
}

export interface RestTimerTickResult {
  restTimeLeft: number | null;
  finished: boolean;
  shouldCountdownAlert: boolean;
  nextLastAlertedSecond: number | null;
  nextRestEndAtMs: number | null;
}

export function formatElapsedSeconds(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function calculateElapsedSeconds(startedAtMs: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
}

export function computeRestTimerTick(
  restEndAtMs: number | null,
  nowMs: number,
  lastAlertedSecond: number | null
): RestTimerTickResult {
  if (restEndAtMs === null) {
    return {
      restTimeLeft: null,
      finished: false,
      shouldCountdownAlert: false,
      nextLastAlertedSecond: null,
      nextRestEndAtMs: null,
    };
  }

  const remainingMs = restEndAtMs - nowMs;

  if (remainingMs <= 0) {
    return {
      restTimeLeft: null,
      finished: true,
      shouldCountdownAlert: false,
      nextLastAlertedSecond: null,
      nextRestEndAtMs: null,
    };
  }

  const remainingSecs = Math.ceil(remainingMs / 1000);
  const shouldCountdownAlert = remainingSecs <= 5 && lastAlertedSecond !== remainingSecs;

  return {
    restTimeLeft: remainingSecs,
    finished: false,
    shouldCountdownAlert,
    nextLastAlertedSecond: shouldCountdownAlert ? remainingSecs : lastAlertedSecond,
    nextRestEndAtMs: restEndAtMs,
  };
}

export function computeExtendedRestEndMs(
  currentRestEndAtMs: number | null,
  secondsToAdd: number,
  nowMs: number
): number {
  const baseEnd =
    currentRestEndAtMs !== null && currentRestEndAtMs > nowMs ? currentRestEndAtMs : nowMs;
  return baseEnd + secondsToAdd * 1000;
}

export function useWorkoutTimers({ onAppBackground }: UseWorkoutTimersOptions = {}) {
  const startedAtMsRef = useRef<number | null>(null);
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
    if (startedAtMsRef.current === null) {
      startedAtMsRef.current = now;
    }

    setElapsedSeconds(calculateElapsedSeconds(startedAtMsRef.current, now));

    const tick = computeRestTimerTick(
      restEndAtMsRef.current,
      now,
      lastAlertedSecondRef.current
    );

    restEndAtMsRef.current = tick.nextRestEndAtMs;
    lastAlertedSecondRef.current = tick.nextLastAlertedSecond;
    setRestTimeLeft(tick.restTimeLeft);

    if (tick.finished) {
      alertService.playBeep();
      alertService.vibrateDone();
    } else if (tick.shouldCountdownAlert) {
      alertService.playBeep();
      alertService.vibrateTick();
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
    const updatedEnd = computeExtendedRestEndMs(restEndAtMsRef.current, secondsToAdd, now);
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
      const now = Date.now();
      startedAtMsRef.current = startedAtMs;
      setElapsedSeconds(calculateElapsedSeconds(startedAtMs, now));

      if (typeof restEndAtMs === 'number' && restEndAtMs > now) {
        restEndAtMsRef.current = restEndAtMs;
        setRestTimeLeft(Math.max(1, Math.ceil((restEndAtMs - now) / 1000)));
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
