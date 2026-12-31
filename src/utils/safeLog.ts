export function safeWarn(scope: string, error: unknown): void {
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    console.warn(`[AnimeFit:${scope}]`, error);
  }
}
