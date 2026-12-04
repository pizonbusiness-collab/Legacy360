// The session token from an Authorization header, or null when it is missing or not a JWT.
export function bearerToken(header: string | null): string | null {
  if (header === null || !header.startsWith("Bearer ")) {
    return null;
  }
  const token = header.slice("Bearer ".length).trim();
  return token.split(".").length === 3 ? token : null;
}

// Paid AI answers (Lina's chat, Portal search) are only for a signed-in Google account.
export function mayUseAi(userId: string | null): boolean {
  return userId !== null && userId !== "";
}

export const AI_SIGN_IN = "Entre com sua conta Google para usar este recurso.";
