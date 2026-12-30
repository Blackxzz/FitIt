import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fitit.dietcompanion',
  appName: 'FIT-IT',
  webDir: 'dist',
  backgroundColor: '#09090B',
  android: {
    backgroundColor: '#09090B',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
