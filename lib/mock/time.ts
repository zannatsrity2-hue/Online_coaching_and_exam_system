/** Mock dates are relative to "now" so countdowns and "x minutes ago" always look current. */
export const MIN = 60_000
export const HOUR = 60 * MIN
export const DAY = 24 * HOUR

export const fromNow = (ms: number): string => new Date(Date.now() + ms).toISOString()
export const ago = (ms: number): string => new Date(Date.now() - ms).toISOString()
