export const openScoreboard = async (templateId: string) => {
  const bridge = globalThis.window?.electronAPI?.scoreboard;
  if (bridge) {
    await bridge.open(templateId);
    return;
  }
  globalThis.window?.open(`/scoreboard/${templateId}`, "_blank", "noopener");
};
