const SETTINGS_KEY = "nexus-app-settings";

export const COLOR_PRESETS = Object.freeze([
    { name: "Dark", value: "#252525" },
    { name: "Black", value: "#000000" },
    { name: "White", value: "#FFFFFF" },
    { name: "Grey", value: "#808080" },
    { name: "Orange", value: "#F28C28" },
    { name: "Red", value: "#E53935" },
    { name: "Green", value: "#36A853" },
    { name: "Blue", value: "#3978F6" },
    { name: "Silver", value: "#C0C0C0" },
    { name: "Purple", value: "#9146D8" }
]);

export const DEFAULT_SETTINGS = Object.freeze({
    theme: "dark",
    layout: "sidebar",
    primary: "#3978F6",
    accent: "#5865F2",
    linkPrimaryAccent: false,
    libraryView: "grid",
    coverSize: "medium",
    spacing: "comfortable",
    showWelcome: true,
    cardFrame: "thin",
    cornerStyle: "soft",
    backgroundStyle: "solid",
    showGameTitles: true,
    animations: true
});

const allowed = {
    theme: ["dark", "light", "system"],
    layout: ["sidebar", "top", "compact"],
    libraryView: ["grid", "list"],
    coverSize: ["small", "medium", "large"],
    spacing: ["comfortable", "compact"],
    cardFrame: ["none", "thin", "bold", "glow"],
    cornerStyle: ["square", "soft", "round"],
    backgroundStyle: ["solid", "gradient"]
};

const isHex = value => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
const validChoice = (value, choices, fallback) => choices.includes(value) ? value : fallback;

export function loadSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };

        const parsed = JSON.parse(raw) || {};
        const accent = isHex(parsed.accent) ? parsed.accent : DEFAULT_SETTINGS.accent;
        const primary = isHex(parsed.primary) ? parsed.primary : (isHex(parsed.accent) ? parsed.accent : DEFAULT_SETTINGS.primary);
        const linkPrimaryAccent = typeof parsed.linkPrimaryAccent === "boolean" ? parsed.linkPrimaryAccent : false;

        return {
            theme: validChoice(parsed.theme, allowed.theme, DEFAULT_SETTINGS.theme),
            layout: validChoice(parsed.layout, allowed.layout, DEFAULT_SETTINGS.layout),
            primary: linkPrimaryAccent ? accent : (isHex(parsed.primary) ? parsed.primary : DEFAULT_SETTINGS.primary),
            accent,
            linkPrimaryAccent,
            libraryView: validChoice(parsed.libraryView, allowed.libraryView, DEFAULT_SETTINGS.libraryView),
            coverSize: validChoice(parsed.coverSize, allowed.coverSize, DEFAULT_SETTINGS.coverSize),
            spacing: validChoice(parsed.spacing, allowed.spacing, DEFAULT_SETTINGS.spacing),
            showWelcome: typeof parsed.showWelcome === "boolean" ? parsed.showWelcome : DEFAULT_SETTINGS.showWelcome,
            cardFrame: validChoice(parsed.cardFrame, allowed.cardFrame, DEFAULT_SETTINGS.cardFrame),
            cornerStyle: validChoice(parsed.cornerStyle, allowed.cornerStyle, DEFAULT_SETTINGS.cornerStyle),
            backgroundStyle: validChoice(parsed.backgroundStyle, allowed.backgroundStyle, DEFAULT_SETTINGS.backgroundStyle),
            showGameTitles: typeof parsed.showGameTitles === "boolean" ? parsed.showGameTitles : DEFAULT_SETTINGS.showGameTitles,
            animations: typeof parsed.animations === "boolean" ? parsed.animations : DEFAULT_SETTINGS.animations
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
