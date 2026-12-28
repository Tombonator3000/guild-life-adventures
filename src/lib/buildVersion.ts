/** Build timestamp visible in Options — helps verify the running version. */
export function getBuildVersion(): string {
  try {
    const ts = __BUILD_TIME__;
    const d = new Date(ts);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'dev';
  }
}
