export const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export const syncStatusLabel = ({
  online,
  phase,
  waitingEnds,
  waitingSessions,
}: {
  online: boolean;
  phase: "idle" | "retrying" | "sending";
  waitingEnds: number;
  waitingSessions: number;
}) => {
  if (waitingSessions > 0) {
    const waiting =
      waitingEnds > 0 ? plural(waitingEnds, "end") : "Session details";
    if (!online) {
      return `Offline · ${waiting} waiting to send`;
    }
    if (phase === "sending") {
      return `Sending ${waiting.toLowerCase()}…`;
    }
    if (phase === "retrying") {
      return `Can't reach the server · ${waiting} waiting`;
    }
    return `${waiting} waiting to send`;
  }
  if (!online) {
    return "Offline · all scores sent";
  }
  if (phase === "retrying") {
    return "Can't reach the server · all scores sent";
  }
  if (phase === "sending") {
    return "Checking with the server…";
  }
  return "All scores sent";
};
