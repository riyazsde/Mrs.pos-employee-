export const getStoredAuthToken = (): string | null => {
  const localToken =
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken');
  if (localToken?.trim()) return localToken.trim();

  const sessionToken =
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('accessToken');
  return sessionToken?.trim() || null;
};

export const isSessionExpiredMessage = (message: unknown): boolean =>
  typeof message === 'string' &&
  /(?:jwt|token|unauthori|access denied|session expired|not authenticated|401)/i.test(message);
