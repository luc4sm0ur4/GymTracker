import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { settingsService } from './settingsService';
import { getTranslations } from '../i18n/translations';

const REST_CHANNEL_ID = 'rest-timer';
const ANDROID_IMPORTANCE_HIGH = 4;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let scheduledNotificationId: string | null = null;
let channelConfigured = false;

const ensurePermissionsAndChannel = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'android' && !channelConfigured) {
      await Notifications.setNotificationChannelAsync(REST_CHANNEL_ID, {
        name: 'Temporizador de Descanso',
        importance: ANDROID_IMPORTANCE_HIGH,
        vibrationPattern: [0, 400, 200, 400],
        sound: 'default',
      });
      channelConfigured = true;
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') {
      return true;
    }

    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch (error) {
    console.warn('Falha ao configurar permissão/canal de notificação:', error);
    return false;
  }
};

export const restNotificationService = {
  scheduleRestEndNotification: async (restEndAtMs: number): Promise<void> => {
    await restNotificationService.cancelScheduledNotification();

    const remainingMs = restEndAtMs - Date.now();
    if (remainingMs <= 1000) return;

    const granted = await ensurePermissionsAndChannel();
    if (!granted) return;

    const prefs = settingsService.getSettings();
    const t = getTranslations(prefs.language);
    const secondsUntilEnd = Math.max(1, Math.ceil(remainingMs / 1000));

    try {
      scheduledNotificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: t.notifications.restDoneTitle,
          body: t.notifications.restDoneBody,
          sound: prefs.soundAlertEnabled,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: secondsUntilEnd,
          repeats: false,
          channelId: REST_CHANNEL_ID,
        },
      });
    } catch (error) {
      console.warn('Erro ao agendar notificação de descanso:', error);
      scheduledNotificationId = null;
    }
  },

  cancelScheduledNotification: async (): Promise<void> => {
    if (scheduledNotificationId) {
      const idToCancel = scheduledNotificationId;
      scheduledNotificationId = null;
      try {
        await Notifications.cancelScheduledNotificationAsync(idToCancel);
      } catch {
        // ignora caso a notificação já tenha sido disparada ou removida
      }
    }

    try {
      await Notifications.dismissAllNotificationsAsync();
    } catch {
      // ignora em ambientes sem suporte (ex.: testes)
    }
  },
};
