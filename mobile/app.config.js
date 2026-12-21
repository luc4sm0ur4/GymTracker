module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE?.trim();
  const shouldBlockInternet = Boolean(profile) && profile !== 'development';

  if (!shouldBlockInternet) {
    return config;
  }

  const blocked = new Set(config.android?.blockedPermissions ?? []);
  blocked.add('android.permission.INTERNET');

  return {
    ...config,
    android: {
      ...config.android,
      blockedPermissions: [...blocked],
    },
  };
};
