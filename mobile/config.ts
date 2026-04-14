import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const googleMapsConfig = {
  apiKey: process.env.GOOGLE_KEY
};

// Autodetect local host machine IP from Expo debugger
let devHost = 'localhost';
if (Constants.expoConfig?.hostUri) {
  devHost = Constants.expoConfig.hostUri.split(':')[0];
}

// Default API URL from Expo config
const isTunnel = devHost.includes('exp.direct');
// If using an Expo tunnel, it only proxies port 8081. We cannot use it for the API (port 8080).
// Default to the Android emulator localhost address. If on a physical device, the user will need to configure a custom server URL via the UI.
const fallbackUrl = isTunnel ? `http://172.20.10.2:8080/` : `http://${devHost}:8080/`;
const defaultApiUrl = Constants.expoConfig?.extra?.API_URL || fallbackUrl;
export const IS_LOCALHOST = false;

// Function to get the API URL (either custom or default)
export const getApiUrl = async (): Promise<string> => {
  try {
    // Try to get custom URL from AsyncStorage
    const customUrl = await AsyncStorage.getItem('customApiUrl');

    // Use custom URL if available, otherwise use default
    const rawApiUrl = customUrl || defaultApiUrl;
    return rawApiUrl.endsWith('/') ? rawApiUrl : rawApiUrl + '/';
  } catch (error) {
    // Fallback to default URL if there's an error
    const rawApiUrl = defaultApiUrl;
    return rawApiUrl.endsWith('/') ? rawApiUrl : rawApiUrl + '/';
  }
};
