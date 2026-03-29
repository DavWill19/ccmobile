import { Platform, Alert, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { apiJson, apiJsonWithStoredToken, getStoredToken } from './apiClient';

let notificationHandlerConfigured = false;
async function promptEnableNotificationsInSettings() {
  return new Promise((resolve) => {
    Alert.alert(
      'Notifications are off',
      'Crew Coin cannot register this device for push notifications until they are enabled in system settings.',
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        {
          text: 'Open Settings',
          onPress: async () => {
            try {
              await Linking.openSettings();
            } catch (_) {}
            resolve(true);
          },
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export function configureNotificationHandling() {
  if (notificationHandlerConfigured) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  notificationHandlerConfigured = true;
}

export async function configureNotificationChannel() {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF231F7C',
  });
}

export async function getExpoPushToken() {
  await configureNotificationChannel();

  const context = {
    platform: Platform.OS,
    appOwnership: Constants.appOwnership,
    executionEnvironment: Constants.executionEnvironment,
  };

  if (context.appOwnership === 'expo' || context.executionEnvironment === 'storeClient') {
    console.log('Push token skipped: Expo Go/store client does not provide reliable device push token.', context);
    return null;
  }

  try {
    const existingPermissions = await Notifications.getPermissionsAsync();
    let finalStatus = existingPermissions?.status;

    // permission status checked silently

    if (finalStatus !== 'granted') {
      const requestedPermissions = await Notifications.requestPermissionsAsync();
      finalStatus = requestedPermissions?.status;

      // permission request completed

      if (requestedPermissions?.canAskAgain === false && finalStatus !== 'granted') {
        await promptEnableNotificationsInSettings();
      }
    }

    if (finalStatus !== 'granted') {
      console.log('Push token unavailable: permission not granted.', context);
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ||
      Constants?.easConfig?.projectId;

    try {
      const tokenResponse = projectId
        ? await Notifications.getExpoPushTokenAsync({ projectId })
        : await Notifications.getExpoPushTokenAsync();

      const token = tokenResponse?.data || null;
      return token;
    } catch (errWithProjectId) {
      console.log('getExpoPushTokenAsync failed (projectId attempt):', errWithProjectId);

      if (projectId) {
        try {
          const fallback = await Notifications.getExpoPushTokenAsync();
          const fallbackToken = fallback?.data || null;
          return fallbackToken;
        } catch (fallbackErr) {
          console.log('getExpoPushTokenAsync failed (fallback attempt):', fallbackErr);
        }
      }

      return null;
    }
  } catch (err) {
    console.log('Push token flow failed:', err);
    return null;
  }
}

export async function syncPushTokenWithBackend(user, setValue) {
  if (!user || !user._id) return null;

  configureNotificationHandling();
  const token = await getExpoPushToken();

  if (!token) {
    console.log('Push token unavailable (permissions/device).');
    return null;
  }

  const existingToken = typeof user.pushToken === 'string' ? user.pushToken.trim() : '';
  if (existingToken === token) return token;

  const body = { pushToken: token };
  const path = `/crewuser/adminpush/${user._id}`;

  // Primary path: authenticated bearer token (after login)
  let result = await apiJsonWithStoredToken(path, {
    method: 'PUT',
    body,
  }).catch(() => null);

  // Backward-compat fallback for older backend auth handling.
  if (!result?.data?.success) {
    const storedToken = await getStoredToken();
    result = await apiJson(path, {
      method: 'PUT',
      token: storedToken,
      authScheme: storedToken ? 'bearer' : 'jwt',
      body,
    }).catch(() => null);
  }

  const data = result?.data;
  if (data?.success) {
    if (typeof setValue === 'function') {
      setValue(data?.crewuser || { ...user, pushToken: token });
    }
    return token;
  }

  console.log('Push token sync failed for user:', user?._id, data || result);
  return null;
}

export async function sendLocalNotification(title, body) {
  try {
    configureNotificationHandling();
    await configureNotificationChannel();

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return { ok: false, reason: 'permission_denied' };
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: null,
    });

    return { ok: true };
  } catch (err) {
    console.log('Failed to schedule local notification:', err);
    return { ok: false, reason: 'error', error: err };
  }
}
