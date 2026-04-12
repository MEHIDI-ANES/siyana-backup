import 'dotenv/config';
import { ExpoConfig, ConfigContext } from 'expo/config';

const apiUrl = process.env.API_URL;
const googleServicesJson = process.env.GOOGLE_SERVICES_JSON;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Siyana CMMS',
  slug: 'siyana-cmms',
  version: '1.0.38',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'siyanacmms',
  userInterfaceStyle: 'automatic',
  newArchEnabled: false,
  notification: {
    icon: './assets/images/notification.png'
  },
  splash: {
    image: './assets/images/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff'
  },
  updates: {
    fallbackToCacheTimeout: 0,
    url: 'https://u.expo.dev/d5f15917-2647-40f7-ac58-a5e94ccec060',
    assetPatternsToBeBundled: ['**/*']
  },
  ios: {
    bundleIdentifier: 'com.siyana.cmms',
    buildNumber: '3',
    jsEngine: 'hermes',
    supportsTablet: false,
    runtimeVersion: '1.0.38',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false
    }
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#ffffff'
    },
    versionCode: 31,
    package: 'com.siyana.cmms',
    jsEngine: 'hermes',
    ...(googleServicesJson ? { googleServicesFile: googleServicesJson } : {}),
    runtimeVersion: '1.0.38' // Changed from policy object to fixed string
  },
  web: {
    favicon: './assets/images/favicon.png'
  },
  extra: {
    API_URL: apiUrl,
    eas: {
      projectId: 'd5f15917-2647-40f7-ac58-a5e94ccec060'
    }
  },
  plugins: [
    'react-native-nfc-manager',
    'expo-font',
    'expo-notifications',
    [
      'expo-camera',
      {
        cameraPermission: 'Allow Siyana to access camera.'
      }
    ],
    [
      'expo-build-properties',
      {
        ios: {
          useFrameworks: 'static',
          deploymentTarget: '15.1'
        },
        android: {
          compileSdkVersion: 35,
          targetSdkVersion: 35
        }
      }
    ]
  ]
});
