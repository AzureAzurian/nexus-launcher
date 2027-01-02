const SETTINGS_KEY = "nexus-app-settings";

export const DEFAULT_SETTINGS = Object.freeze({
    theme: "dark",
    layout: "sidebar",
    accent: "#5865f2",
    libraryView: "grid",
    coverSize: "medium",
    spacing: "comfortable",
    showWelcome: true
});

const allowed = {
    theme: ["dark", "light", "system"],
    layout: ["sidebar", "top", "compact"],
    libraryView: ["grid", "list"],
    coverSize: ["small", "medium", "large"],
    spacing: ["comfortable", "compact"]
};

function validChoice(value, choices, fallback) {
    return choices.includes(value) ? value : fallback;
}

export function loadSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };

        const parsed = JSON.parse(raw);
        return {
            theme: validChoice(parsed.theme, allowed.theme, DEFAULT_SETTINGS.theme),
            layout: validChoice(parsed.layout, allowed.layout, DEFAULT_SETTINGS.layout),
            accent: typeof parsed.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(parsed.accent)
                ? parsed.accent : DEFAULT_SETTINGS.accent,
            libraryView: validChoice(parsed.libraryView, allowed.libraryView, DEFAULT_SETTINGS.libraryView),
            coverSize: validChoice(parsed.coverSize, allowed.coverSize, DEFAULT_SETTINGS.coverSize),
            spacing: validChoice(parsed.spacing, allowed.spacing, DEFAULT_SETTINGS.spacing),
            showWelcome: typeof parsed.showWelcome === "boolean"
                ? parsed.showWelcome : DEFAULT_SETTINGS.showWelcome
        };
    } catch (error) {
        console.error("Application settings could not be loaded:", error);
        return { ...DEFAULT_SETTINGS };
    }
}

export function saveSettings(settings) {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        return true;
    } catch (error) {
        console.error("Application settings could not be saved:", error);
        return false;
    }
}

export function applyTheme(theme) {
    const resolved = theme === "system"
        ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
        : theme;
    document.documentElement.dataset.theme = resolved;
}

export function applyLayout(layout) {
    document.documentElement.dataset.layout = layout;
}
