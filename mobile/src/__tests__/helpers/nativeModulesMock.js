/* eslint-disable no-undef */
class MockFile {
  constructor(...parts) {
    this.uri = parts
      .map((p) => (typeof p === 'string' ? p : p && p.uri ? p.uri : ''))
      .filter(Boolean)
      .join('/');
    this.exists = true;
  }
  write() {}
  textSync() {
    return '{}';
  }
  delete() {}
}

class MockDirectory {
  constructor(...parts) {
    this.uri = parts.join('/');
    this.exists = true;
  }
  create() {}
}

module.exports = {
  // react-native
  Platform: {
    OS: 'android',
    select: (obj) => obj.android ?? obj.default,
  },
  Vibration: {
    vibrate: jest.fn(),
  },
  AppState: {
    currentState: 'active',
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  },
  Alert: {
    alert: jest.fn(),
  },
  StyleSheet: {
    create: (styles) => styles,
    flatten: (s) => s,
  },
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
  TextInput: 'TextInput',
  Modal: 'Modal',

  // expo-file-system
  Paths: {
    cache: '/tmp/cache',
    document: '/tmp/document',
  },
  File: MockFile,
  Directory: MockDirectory,
  EncodingType: {
    UTF8: 'utf8',
    Base64: 'base64',
  },
  documentDirectory: '/tmp/document/',
  cacheDirectory: '/tmp/cache/',
  writeAsStringAsync: jest.fn(async () => {}),
  readAsStringAsync: jest.fn(async () => '{}'),
  deleteAsync: jest.fn(async () => {}),
  getInfoAsync: jest.fn(async () => ({ exists: false })),

  // expo-document-picker & expo-sharing
  getDocumentAsync: jest.fn(async () => ({ canceled: true })),
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => {}),

  // expo-haptics & expo-audio
  impactAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  createAudioPlayer: jest.fn(() => ({
    play: jest.fn(),
    seekTo: jest.fn(async () => {}),
    remove: jest.fn(),
  })),
  setAudioModeAsync: jest.fn(async () => {}),

  // expo-keep-awake
  useKeepAwake: jest.fn(),
  activateKeepAwakeAsync: jest.fn(async () => {}),
  deactivateKeepAwake: jest.fn(async () => {}),

  // expo-notifications
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  setNotificationChannelAsync: jest.fn(async () => null),
  scheduleNotificationAsync: jest.fn(async () => 'mock-rest-notification-id'),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  dismissAllNotificationsAsync: jest.fn(async () => {}),
  SchedulableTriggerInputTypes: {
    TIME_INTERVAL: 'timeInterval',
    DATE: 'date',
  },
  AndroidImportance: {
    HIGH: 4,
    DEFAULT: 3,
  },
};