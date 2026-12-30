// Native notification APIs are unavailable in browsers.
export const AndroidImportance = { HIGH: 4, DEFAULT: 3 };
export const SchedulableTriggerInputTypes = { DATE: 'date', DAILY: 'daily', TIME_INTERVAL: 'timeInterval' };
const unsupported = async () => { throw new Error('Native notifications are unavailable on web'); };
export const setNotificationHandler = unsupported;
export const setNotificationChannelAsync = unsupported;
export const getPermissionsAsync = unsupported;
export const requestPermissionsAsync = unsupported;
export const scheduleNotificationAsync = unsupported;
export const cancelScheduledNotificationAsync = unsupported;
export const setBadgeCountAsync = unsupported;
export const getDevicePushTokenAsync = unsupported;
export const getLastNotificationResponseAsync = unsupported;
export const clearLastNotificationResponseAsync = unsupported;
export const addNotificationResponseReceivedListener = unsupported;
