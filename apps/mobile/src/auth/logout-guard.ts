/**
 * Signing out never deletes scores, but the coach should know some have not
 * reached the server yet. Returns the warning, or undefined when all is sent.
 */
export const logoutWarning = (unsentEnds: number) => {
  if (unsentEnds <= 0) {
    return;
  }
  const noun = unsentEnds === 1 ? "end" : "ends";
  return `${unsentEnds} ${noun} haven't been sent yet. They stay on this phone and send the next time you sign in with a connection.`;
};
