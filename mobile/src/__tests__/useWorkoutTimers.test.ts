import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  formatElapsedSeconds,
  calculateElapsedSeconds,
  computeRestTimerTick,
  computeExtendedRestEndMs,
} from '../hooks/useWorkoutTimers';

describe('useWorkoutTimers (funções puras com relógio simulado)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-14T18:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('formata segundos decorridos em MM:SS e HH:MM:SS', () => {
    expect(formatElapsedSeconds(0)).toBe('00:00');
    expect(formatElapsedSeconds(65)).toBe('01:05');
    expect(formatElapsedSeconds(3661)).toBe('01:01:01');
  });

  it('calcula tempo decorrido do treino conforme o relógio avança', () => {
    const startMs = Date.now();
    expect(calculateElapsedSeconds(startMs, Date.now())).toBe(0);

    jest.advanceTimersByTime(45_000);
    expect(calculateElapsedSeconds(startMs, Date.now())).toBe(45);

    jest.advanceTimersByTime(3_600_000);
    expect(calculateElapsedSeconds(startMs, Date.now())).toBe(3645);
  });

  it('dispara alertas de contagem regressiva nos últimos 5s sem repetir no mesmo segundo e sinaliza conclusão ao zerar', () => {
    const restEndAtMs = Date.now() + 10_000;

    // Aos 6s restantes: sem alerta regressivo ainda
    jest.advanceTimersByTime(4_000);
    const tickAt6s = computeRestTimerTick(restEndAtMs, Date.now(), null);
    expect(tickAt6s.restTimeLeft).toBe(6);
    expect(tickAt6s.shouldCountdownAlert).toBe(false);
    expect(tickAt6s.finished).toBe(false);

    // Aos 5s restantes: primeiro alerta regressivo
    jest.advanceTimersByTime(1_000);
    const tickAt5sFirst = computeRestTimerTick(
      restEndAtMs,
      Date.now(),
      tickAt6s.nextLastAlertedSecond
    );
    expect(tickAt5sFirst.restTimeLeft).toBe(5);
    expect(tickAt5sFirst.shouldCountdownAlert).toBe(true);

    // 250ms depois (ainda no segundo 5): não repete o alerta
    jest.advanceTimersByTime(250);
    const tickAt5sRepeat = computeRestTimerTick(
      restEndAtMs,
      Date.now(),
      tickAt5sFirst.nextLastAlertedSecond
    );
    expect(tickAt5sRepeat.restTimeLeft).toBe(5);
    expect(tickAt5sRepeat.shouldCountdownAlert).toBe(false);

    // Avança além do fim (simula tela bloqueada / retorno do background)
    jest.advanceTimersByTime(6_000);
    const tickDone = computeRestTimerTick(
      restEndAtMs,
      Date.now(),
      tickAt5sRepeat.nextLastAlertedSecond
    );
    expect(tickDone.finished).toBe(true);
    expect(tickDone.restTimeLeft).toBeNull();
    expect(tickDone.nextRestEndAtMs).toBeNull();
  });

  it('estende corretamente o descanso ativo ou reinicia a partir de agora se já tiver expirado', () => {
    const now = Date.now();
    const activeEnd = now + 20_000;
    expect(computeExtendedRestEndMs(activeEnd, 10, now)).toBe(now + 30_000);

    const expiredEnd = now - 5_000;
    expect(computeExtendedRestEndMs(expiredEnd, 10, now)).toBe(now + 10_000);
  });
});
