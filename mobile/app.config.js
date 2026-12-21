module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const isRelease = profile === 'preview' || profile === 'production';

  if (!isRelease) {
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