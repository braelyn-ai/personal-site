export function analyticsAllowed() {
    if (typeof navigator === 'undefined') return false
    const platform = navigator as Navigator & { globalPrivacyControl?: boolean }
    return !platform.globalPrivacyControl && navigator.doNotTrack !== '1' && navigator.doNotTrack !== 'yes'
}
