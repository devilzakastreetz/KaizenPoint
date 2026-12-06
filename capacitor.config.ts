import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'kz.kaznu.kaizenpoint',
  appName: 'KaizenPoint',
  webDir: 'dist',
  backgroundColor: '#0EA5E9',
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
