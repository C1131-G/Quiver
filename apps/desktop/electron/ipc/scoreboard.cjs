const { BrowserWindow, screen } = require("electron");
const path = require("node:path");

const UUID_PATTERN =
  /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu;

/** A projector or TV is any display other than the primary one. */
const secondDisplay = () => {
  const primaryId = screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().find((display) => display.id !== primaryId);
};

const createScoreboardWindow = (title) => {
  const display = secondDisplay();
  const bounds = display?.workArea;
  const window = new BrowserWindow({
    backgroundColor: "#0a0b0d",
    height: bounds?.height ?? 800,
    show: false,
    title,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "..", "preload.cjs"),
    },
    width: bounds?.width ?? 1280,
    x: bounds?.x,
    y: bounds?.y,
  });
  return { onSecondDisplay: Boolean(display), window };
};

/** One window per scheduled session; asking again focuses it. */
const registerScoreboardHandlers = ({
  assertTrustedSender,
  attachNavigationPolicy,
  ensureServer,
  ipcMain,
  productName,
}) => {
  const windows = new Map();

  ipcMain.handle("scoreboard.open", async (event, requestedId) => {
    assertTrustedSender(event);
    const templateId = String(requestedId);
    if (!UUID_PATTERN.test(templateId)) {
      throw new Error("Invalid scheduled session id.");
    }
    const existing = windows.get(templateId);
    if (existing) {
      if (existing.isMinimized()) {
        existing.restore();
      }
      existing.focus();
      return;
    }

    const origin = await ensureServer();
    const { onSecondDisplay, window } = createScoreboardWindow(
      `${productName} — Scoreboard`
    );
    windows.set(templateId, window);
    window.on("closed", () => windows.delete(templateId));
    attachNavigationPolicy(window.webContents);

    try {
      await window.loadURL(`${origin}/scoreboard/${templateId}`);
    } catch (error) {
      window.destroy();
      throw error;
    }
    if (onSecondDisplay) {
      window.setFullScreen(true);
    } else {
      window.maximize();
    }
    window.show();
  });
};

module.exports = { registerScoreboardHandlers };
