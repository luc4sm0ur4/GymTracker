import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslations } from '../src/i18n/useTranslations';

export default function NotFoundScreen() {
  const { t } = useTranslations();

  return (
    <>
      <Stack.Screen options={{ title: t.notFound.headerTitle }} />
      <View style={styles.container}>
        <Text style={styles.title}>{t.notFound.title}</Text>

        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>{t.notFound.backHome}</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0E14',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  link: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#121824',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00ff00',
  },
  linkText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#00ff00',
  },
});
