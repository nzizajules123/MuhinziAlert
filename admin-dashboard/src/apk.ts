/** Where to download the MuhinziAlert Android app, and the USSD code farmers dial. */
export const APK_VERSION = '1.0.1'
export const APK_FILENAME = `MuhinziAlert-${APK_VERSION}.apk`
const DEFAULT_APK_URL = 'https://expo.dev/artifacts/eas/HJUfVF2s_fAMll20wawI-mkjV1Y44-2tmMBcgECGm8s.apk'
export const APK_DOWNLOAD_URL =
  ((import.meta.env.VITE_APK_DOWNLOAD_URL as string | undefined) || '').trim() || DEFAULT_APK_URL

export const USSD_CODE = '*384*7507#'
