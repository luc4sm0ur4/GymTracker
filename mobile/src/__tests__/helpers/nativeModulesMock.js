const AppState = {
  currentState: 'active',
  addEventListener: () => ({ remove: () => {} }),
};

const Platform = {
  OS: 'android',
  select: (obj) => obj.android ?? obj.default,
};

const Alert = {
  alert: () => {},
};

const BackHandler = {
  addEventListener: () => ({ remove: () => {} }),
};

const StyleSheet = {
  create: (styles) => styles,
  absoluteFill: {},
  flatten: (style) => style,
};

const noopAsync = async () => {};

module.exports = {
  __esModule: true,
  AppState,
  Platform,
  Alert,
  BackHandler,
  StyleSheet,
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  Modal: 'Modal',
  ActivityIndicator: 'ActivityIndicator',
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    back: () => {},
  }),
  useLocalSearchParams: () => ({}),
  useFocusEffect: () => {},
  Link: 'Link',
  Stack: { Screen: 'Screen' },
  Ionicons: 'Ionicons',
  documentDirectory: 'file:///mock-docs/',
  cacheDirectory: 'file:///mock-cache/',
  EncodingType: { UTF8: 'utf8' },
  writeAsStringAsync: noopAsync,
  readAsStringAsync: async () => '',
  getDocumentAsync: async () => ({ canceled: true, assets: [] }),
  isAvailableAsync: async () => false,
  shareAsync: noopAsync,
  impactAsync: noopAsync,
  notificationAsync: noopAsync,
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
  setAudioModeAsync: noopAsync,
  createAudioPlayer: () => ({ play: () => {}, release: () => {} }),
};
