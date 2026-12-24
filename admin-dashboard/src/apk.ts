/** Where to download the MuhinziAlert Android app, and the USSD code farmers dial. */
export const APK_VERSION = '1.0.2'
export const APK_FILENAME = `MuhinziAlert-${APK_VERSION}.apk`
const DEFAULT_APK_URL = 'https://expo.dev/artifacts/eas/PAXYDILFexKYngabnTJ--e0gFMseYqI8EuTnxZ6PPsU.apk'
export const APK_DOWNLOAD_URL =
  ((import.meta.env.VITE_APK_DOWNLOAD_URL as string | undefined) || '').trim() || DEFAULT_APK_URL

export const USSD_CODE = '*384*7507#'
