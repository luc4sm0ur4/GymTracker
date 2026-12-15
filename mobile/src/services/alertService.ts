import { Vibration } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from 'expo-audio';
import { settingsService } from './settingsService';

const BEEP_ASSET = require('../../assets/sounds/beep.wav');

let sharedPlayer: AudioPlayer | null = null;
let audioModeConfigured = false;

const ensureAudioReady = async (): Promise<AudioPlayer | null> => {
  try {
    if (!audioModeConfigured) {
      await setAudioModeAsync({ playsInSilentMode: true });
      audioModeConfigured = true;
    }

    if (!sharedPlayer) {
      sharedPlayer = createAudioPlayer(BEEP_ASSET);
    }

    return sharedPlayer;
  } catch (error) {
    console.warn('Falha ao inicializar player de áudio local:', error);
    return null;
  }
};

export const alertService = {
  preload: async (): Promise<void> => {
    await ensureAudioReady();
  },

  playBeep: async (force: boolean = false): Promise<void> => {
    if (!force && !settingsService.getSettings().soundAlertEnabled) return;

    try {
      const player = await ensureAudioReady();
      if (!player) return;

      await player.seekTo(0);
      player.play();
    } catch (error) {
      console.warn('Erro ao reproduzir alerta sonoro offline:', error);
    }
  },

  vibrateTick: (force: boolean = false): void => {
    if (!force && !settingsService.getSettings().vibrationAlertEnabled) return;
    Vibration.vibrate(120);
  },

  vibrateDone: (force: boolean = false): void => {
    if (!force && !settingsService.getSettings().vibrationAlertEnabled) return;
    Vibration.vibrate([0, 400, 200, 400]);
  },

  release: (): void => {
    if (sharedPlayer) {
      try {
        sharedPlayer.remove();
      } catch {
        // ignora erro ao liberar player já descartado
      }
      sharedPlayer = null;
    }
  },
};
