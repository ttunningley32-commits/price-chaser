import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

// Display notifications when the app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Requests permission and returns the Expo push token,
 * or null if permission is denied.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  const { data: token } = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined
  );
  return token;
}

/**
 * Attaches foreground listeners for Expo notifications.
 * Returns a cleanup function — call it in a useEffect cleanup or on unmount.
 */
export function setupNotificationListeners() {
  // Notification received while app is open
  const onReceive = Notifications.addNotificationReceivedListener(notification => {
    console.log('[Notifications] received:', notification);
  });

  // User tapped a notification
  const onTap = Notifications.addNotificationResponseReceivedListener(response => {
    console.log('[Notifications] tapped:', response);
  });

  return () => {
    onReceive.remove();
    onTap.remove();
  };
}
