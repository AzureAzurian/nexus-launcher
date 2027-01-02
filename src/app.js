// NEXUS Link 0.3.1
// Main application logic

"use strict";

import placeholderImage from "./assets/image-placeholder.webp";
import { DEFAULT_SETTINGS, COLOR_PRESETS, loadSettings, saveSettings, applyTheme, applyLayout } from "./settings.js";

const PLACEHOLDER_IMAGE = placeholderImage;
const pageContent = document.getElementById("page-content");
const pageTitle = document.getElementById("page-title");
const userName = document.getElementById("user-name");
const userAvatar = document.querySelector(".user-avatar");
const navigationButtons = document.querySelectorAll(".nav-button");
const PROFILE_KEY = "nexus-profile";
const defaultProfile = { displayName: "NEXUS User", bio: "Welcome to my NEXUS profile.", accent: "#5865f2" };

let profile = loadProfile();
let settings = loadSettings();
let settingsDraft = { ...settings };
let currentPage = "library";
let notificationTimeout = null;

function loadProfile() {
    try {
        const parsed = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
        return {
            displayName: typeof parsed.displayName === "string" ? parsed.displayName.slice(0, 24) : defaultProfile.displayName,
            bio: typeof parsed.bio === "string" ? parsed.bio.slice(0, 160) : defaultProfile.bio,
            accent: typeof parsed.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(parsed.accent) ? parsed.accent : defaultProfile.accent
        };
    } catch (error) {
        console.error("Profile loading failed:", error);
        return { ...defaultProfile };
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function showNotification(message) {
    const notification = document.getElementById("nexus-notification");
    notification.textContent = message;
    notification.classList.add("visible");
    clearTimeout(notificationTimeout);
    notificationTimeout = setTimeout(() => notification.classList.remove("visible"), 2500);
}

function colorForeground(hex) {
    const channels = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
    const linear = value => value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    const luminance = 0.2126 * linear(channels[0]) + 0.7152 * linear(channels[1]) + 0.0722 * linear(channels[2]);
    return luminance > 0.19 ? "#101116" : "#ffffff";
}

function applyColorSettings(value) {
    const root = document.documentElement;
    const accent = /^#[0-9a-fA-F]{6}$/.test(value.accent) ? value.accent : DEFAULT_SETTINGS.accent;
    const primary = /^#[0-9a-fA-F]{6}$/.test(value.primary) ? value.primary : DEFAULT_SETTINGS.primary;
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-foreground", colorForeground(accent));
    root.style.setProperty("--primary", primary);
    root.style.setProperty("--primary-foreground", colorForeground(primary));
}

function applyAppSettings(value) {
    applyTheme(value.theme);
    applyLayout(value.layout);
    applyColorSettings(value);
    const root = document.documentElement;
    root.dataset.libraryView = value.libraryView;
    root.dataset.coverSize = value.coverSize;
    root.dataset.spacing = value.spacing;
    root.dataset.cardFrame = value.cardFrame;
    root.dataset.cornerStyle = value.cornerStyle;
    root.dataset.backgroundStyle = value.backgroundStyle;
    root.dataset.showGameTitles = String(value.showGameTitles);
    root.dataset.animations = value.animations ? "on" : "off";
}

function updateUserIndicator() {
    userName.textContent = profile.displayName || "Guest";
    userAvatar.innerHTML = `<img src="${PLACEHOLDER_IMAGE}" alt="Profile image placeholder">`;
}

function showLibrary() {
    pageTitle.textContent = "Game Library";
    pageContent.innerHTML = `
        <div class="page-heading">
            <h1>Your Library</h1>
            <p>Your games, all in one place.</p>
        </div>
        ${settings.showWelcome ? `
        <section class="library-banner">
            <div class="banner-copy">
                <span class="eyebrow">YOUR GAMING SPACE</span>
                <h2>One library. Every game. Your way.</h2>
                <p>Your personal gaming workspace starts here.</p>
            </div>
            <img class="welcome-wordmark" src="./assets/wordmark-dark-theme.png" alt="NEXUS Link">
        </section>` : ""}
        <div class="library-toolbar">
            <div class="content-label">YOUR COLLECTION</div>
            <span class="view-indicator">${settings.libraryView === "grid" ? "Grid view" : "List view"}</span>
        </div>
        <div class="game-collection ${settings.libraryView === "list" ? "list-view" : "grid-view"}">
            <article class="game-card">
                <div class="game-placeholder"><img src="${PLACEHOLDER_IMAGE}" alt="Game cover placeholder"></div>
                <div class="game-details"><h3>Sample Game</h3><p>Example library entry</p></div>
            </article>
        </div>
    `;
}

function showProfiles() {
    pageTitle.textContent = "Profiles";
    pageContent.innerHTML = `
        <div class="page-heading"><h1>NEXUS Profiles</h1><p>Your gaming identity, all in one place.</p></div>
        <div class="profile-card">
            <div class="profile-header">
                <div class="profile-avatar"><img src="${PLACEHOLDER_IMAGE}" alt="Profile image placeholder"></div>
                <div><h2>${escapeHTML(profile.displayName)}</h2><div class="profile-tag">NEXUS Member</div></div>
            </div>
            <div class="profile-bio">${escapeHTML(profile.bio)}</div>
            <div class="profile-footer">Local profile · NEXUS Link 0.3.1</div>
            <button id="edit-profile" class="secondary-button">Edit profile</button>
        </div>
        <p class="future-note">Online profiles and social features are planned for a future release.</p>
    `;
    document.getElementById("edit-profile").addEventListener("click", showProfileEditor);
}

function showProfileEditor() {
    currentPage = "profile-editor";
    pageTitle.textContent = "Edit Profile";
    pageContent.innerHTML = `
        <div class="page-heading"><h1>Edit your profile</h1><p>Update your local NEXUS identity.</p></div>
        <div class="settings-card">
            <div class="form-group"><label for="display-name">Display name</label><input id="display-name" type="text" maxlength="24" autocomplete="off" value="${escapeHTML(profile.displayName)}"><div class="form-hint">Maximum 24 characters.</div></div>
            <div class="form-group"><label for="profile-bio">Biography</label><textarea id="profile-bio" maxlength="160">${escapeHTML(profile.bio)}</textarea><div class="form-hint">Maximum 160 characters.</div></div>
            <button id="save-profile" class="primary-button">Save profile</button>
            <button id="cancel-profile" class="secondary-button">Cancel</button>
        </div>`;
    document.getElementById("save-profile").addEventListener("click", () => {
        const name = document.getElementById("display-name").value.trim();
        const bio = document.getElementById("profile-bio").value.trim();
        if (!name) return showNotification("Display name cannot be empty.");
        if (name.length > 24 || bio.length > 160) return showNotification("One of your fields is too long.");
        const next = { ...profile, displayName: name, bio };
        try {
            localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
            profile = next;
            updateUserIndicator();
            showNotification("Profile saved successfully.");
            currentPage = "profiles";
            showProfiles();
        } catch (error) {
            console.error("Profile saving failed:", error);
            showNotification("Could not save your profile.");
        }
    });
    document.getElementById("cancel-profile").addEventListener("click", () => { currentPage = "profiles"; showProfiles(); });
}

function colorFieldMarkup(key, label, value) {
    const title = key === "primary" ? "Primary color" : "Accent color";
    return `
        <div class="form-group color-setting" data-color-setting="${key}">
            <label for="setting-${key}-hex">${title}</label>
            <div class="color-control">
                <input id="setting-${key}-picker" class="color-picker" type="color" value="${value}" aria-label="${title} visual picker">
                <input id="setting-${key}-hex" class="hex-input" type="text" value="${value.toUpperCase()}" maxlength="7" spellcheck="false" aria-label="${title} HEX value">
            </div>
            <div class="preset-grid" aria-label="${title} presets">
                ${COLOR_PRESETS.map(preset => `<button type="button" class="color-preset" data-color-key="${key}" data-color-value="${preset.value}" title="${preset.name}" aria-label="${preset.name}" style="--swatch:${preset.value}"><span></span><small>${preset.name}</small></button>`).join("")}
            </div>
            <p class="form-hint">Choose a preset, use the visual picker, or enter a six-digit HEX color.</p>
        </div>`;
}

function updateColorEditor(key, value) {
    if (!/^#[0-9a-fA-F]{6}$/.test(value)) return;
    settingsDraft[key] = value.toUpperCase();
    const picker = document.getElementById(`setting-${key}-picker`);
    const hex = document.getElementById(`setting-${key}-hex`);
    if (picker) picker.value = value;
    if (hex) hex.value = value.toUpperCase();
    if (settingsDraft.linkPrimaryAccent) {
        const other = key === "primary" ? "accent" : "primary";
        settingsDraft[other] = value.toUpperCase();
        const otherPicker = document.getElementById(`setting-${other}-picker`);
        const otherHex = document.getElementById(`setting-${other}-hex`);
        if (otherPicker) otherPicker.value = value;
        if (otherHex) otherHex.value = value.toUpperCase();
    }
    applyColorSettings(settingsDraft);
}

function showCustomize() {
    pageTitle.textContent = "Customize NEXUS";
    settingsDraft = { ...settings };
    pageContent.innerHTML = `
        <div class="page-heading"><h1>Make NEXUS yours</h1><p>Fine-tune the look and feel of your gaming library.</p></div>
        <div class="customize-grid">
            <section class="settings-card">
                <div class="section-heading"><div><span class="eyebrow">IDENTITY</span><h2>Appearance</h2></div></div>
                <div class="form-group"><label for="setting-theme">Theme</label><select id="setting-theme"><option value="dark">Dark</option><option value="light">Light</option><option value="system">System default</option></select></div>
                <div class="color-link-row"><label class="toggle-row"><input id="setting-link-colors" type="checkbox"><span><strong>Match primary and accent</strong><small>Use one color for both controls.</small></span></label></div>
                <div class="color-pair">
                    ${colorFieldMarkup("primary", "Primary color", settingsDraft.primary)}
                    ${colorFieldMarkup("accent", "Accent color", settingsDraft.accent)}
                </div>
                <div class="form-group"><label for="setting-layout">Navigation layout</label><select id="setting-layout"><option value="sidebar">Sidebar</option><option value="top">Top navigation</option><option value="compact">Compact sidebar</option></select></div>
            </section>
            <section class="settings-card">
                <span class="eyebrow">LIBRARY</span><h2>Collection display</h2>
                <div class="form-group"><label for="setting-view">Library view</label><select id="setting-view"><option value="grid">Grid</option><option value="list">List</option></select></div>
                <div class="form-group"><label for="setting-covers">Cover size</label><select id="setting-covers"><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></div>
                <div class="form-group"><label for="setting-spacing">Spacing</label><select id="setting-spacing"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div>
                <div class="form-group"><label for="setting-frame">Card frame</label><select id="setting-frame"><option value="none">None</option><option value="thin">Thin</option><option value="bold">Bold</option><option value="glow">Glow</option></select></div>
                <div class="form-group"><label for="setting-corners">Corner style</label><select id="setting-corners"><option value="square">Square</option><option value="soft">Soft</option><option value="round">Round</option></select></div>
                <div class="form-group"><label for="setting-background">Background style</label><select id="setting-background"><option value="solid">Solid</option><option value="gradient">Gradient</option></select></div>
                <label class="toggle-row"><input id="setting-titles" type="checkbox"><span>Show game titles</span></label>
                <label class="toggle-row"><input id="setting-welcome" type="checkbox"><span>Show library welcome banner</span></label>
            </section>
            <section class="settings-card">
                <span class="eyebrow">MOTION</span><h2>Animation</h2>
                <label class="toggle-row"><input id="setting-animations" type="checkbox"><span><strong>Enable animations</strong><small>Turn off interface motion and transitions.</small></span></label>
            </section>
            <section class="settings-card preview-card">
                <span class="eyebrow">LIVE PREVIEW</span><h2>Your current style</h2>
                <div class="preview-surface"><div class="preview-banner"><span class="preview-mark">N</span><div><strong>NEXUS Link</strong><small>One library. Every game. Your way.</small></div></div><div class="preview-actions"><span class="preview-chip">Primary</span><span class="preview-button">Accent</span></div><div class="preview-card">Sample game card</div></div>
                <p class="form-hint">Changes appear here immediately. Save to keep them.</p>
            </section>
        </div>
        <div class="settings-actions"><button id="save-settings" class="primary-button">Save preferences</button><button id="reset-settings" class="secondary-button">Restore defaults</button></div>
    `;

    const selectFields = {
        theme: "setting-theme", layout: "setting-layout", libraryView: "setting-view",
        coverSize: "setting-covers", spacing: "setting-spacing", cardFrame: "setting-frame",
        cornerStyle: "setting-corners", backgroundStyle: "setting-background"
    };
    for (const [key, id] of Object.entries(selectFields)) {
        const field = document.getElementById(id);
        field.value = settingsDraft[key];
        field.addEventListener("change", () => {
            settingsDraft[key] = field.value;
            applyAppSettings(settingsDraft);
        });
    }
    for (const key of ["primary", "accent"]) {
        const picker = document.getElementById(`setting-${key}-picker`);
        const hex = document.getElementById(`setting-${key}-hex`);
        picker.addEventListener("input", () => updateColorEditor(key, picker.value));
        hex.addEventListener("input", () => {
            const value = hex.value.trim();
            if (/^#[0-9a-fA-F]{6}$/.test(value)) updateColorEditor(key, value);
            else hex.setAttribute("aria-invalid", "true");
            if (/^#[0-9a-fA-F]{6}$/.test(value)) hex.removeAttribute("aria-invalid");
        });
        hex.addEventListener("change", () => {
            if (!/^#[0-9a-fA-F]{6}$/.test(hex.value.trim())) {
                hex.value = settingsDraft[key];
                hex.removeAttribute("aria-invalid");
            }
        });
    }
    pageContent.querySelectorAll(".color-preset").forEach(button => button.addEventListener("click", () => {
        updateColorEditor(button.dataset.colorKey, button.dataset.colorValue);
    }));
    const linkToggle = document.getElementById("setting-link-colors");
    linkToggle.checked = settingsDraft.linkPrimaryAccent;
    linkToggle.addEventListener("change", () => {
        settingsDraft.linkPrimaryAccent = linkToggle.checked;
        if (linkToggle.checked) {
            settingsDraft.primary = settingsDraft.accent;
            updateColorEditor("accent", settingsDraft.accent);
        }
        applyColorSettings(settingsDraft);
    });
    for (const [key, id] of [["showWelcome", "setting-welcome"], ["showGameTitles", "setting-titles"], ["animations", "setting-animations"]]) {
        const field = document.getElementById(id);
        field.checked = settingsDraft[key];
        field.addEventListener("change", () => {
            settingsDraft[key] = field.checked;
            applyAppSettings(settingsDraft);
        });
    }
    document.getElementById("save-settings").addEventListener("click", () => {
        if (settingsDraft.linkPrimaryAccent) settingsDraft.primary = settingsDraft.accent;
        if (!saveSettings(settingsDraft)) return showNotification("Could not save preferences.");
        settings = { ...settingsDraft };
        applyAppSettings(settings);
        showNotification("NEXUS preferences saved.");
        showCustomize();
    });
    document.getElementById("reset-settings").addEventListener("click", () => {
        settingsDraft = { ...DEFAULT_SETTINGS };
        if (!saveSettings(settingsDraft)) return showNotification("Could not restore defaults.");
        settings = { ...settingsDraft };
        applyAppSettings(settings);
        showNotification("Default preferences restored.");
        showCustomize();
    });
    applyAppSettings(settingsDraft);
}

function showSettings() {
    pageTitle.textContent = "Settings";
    pageContent.innerHTML = `
        <div class="page-heading"><h1>Settings</h1><p>Application information and general preferences.</p></div>
        <section class="settings-card">
            <span class="eyebrow">ABOUT</span><h2>About NEXUS Link</h2>
            <div class="about-row"><span>Version</span><strong>0.3.1</strong></div>
            <div class="about-row"><span>Platform</span><strong>Windows 10 and Windows 11</strong></div>
            <div class="about-row"><span>Mode</span><strong>Local application</strong></div>
            <p class="form-hint">Store integrations and online services are planned for future releases.</p>
        </section>
        <section class="settings-card settings-secondary"><h2>Personalization</h2><p class="settings-description">Change themes, colors, navigation and library presentation.</p><button id="open-customize" class="secondary-button">Open customization</button></section>`;
    document.getElementById("open-customize").addEventListener("click", () => navigateTo("customize"));
}

function getProfileDraft() {
    const name = document.getElementById("display-name");
    const bio = document.getElementById("profile-bio");
    return name && bio ? { displayName: name.value.trim(), bio: bio.value.trim() } : null;
}

function hasUnsavedChanges() {
    if (currentPage === "customize") return JSON.stringify(settingsDraft) !== JSON.stringify(settings);
    if (currentPage === "profile-editor") {
        const draft = getProfileDraft();
        return draft && (draft.displayName !== profile.displayName || draft.bio !== profile.bio);
    }
    return false;
}

function navigateTo(page) {
    const pages = ["library", "profiles", "customize", "settings"];
    if (!pages.includes(page) || page === currentPage) return;
    if (hasUnsavedChanges() && !window.confirm("You have unsaved changes. Discard them?")) return;
    if (currentPage === "customize") {
        settingsDraft = { ...settings };
        applyAppSettings(settings);
    }
    currentPage = page;
    navigationButtons.forEach(button => button.classList.toggle("active", button.dataset.page === page));
    ({ library: showLibrary, profiles: showProfiles, customize: showCustomize, settings: showSettings })[page]();
}

navigationButtons.forEach(button => button.addEventListener("click", () => navigateTo(button.dataset.page)));

function initializeApp() {
    applyAppSettings(settings);
    updateUserIndicator();
    currentPage = "";
    navigateTo("library");
    console.log("NEXUS Link 0.3.1 initialized.");
}

window.matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", () => {
    if (settings.theme === "system") applyTheme("system");
});

window.addEventListener("beforeunload", event => {
    if (!hasUnsavedChanges()) return;
    event.preventDefault();
    event.returnValue = "";
});

try {
    initializeApp();
    const startupScreen = document.getElementById("startup-screen");
    if (startupScreen && startupScreen.dataset.state !== "error") {
        startupScreen.classList.add("is-ready");
        startupScreen.setAttribute("aria-hidden", "true");
    }
} catch (error) {
    console.error("NEXUS Link startup failed:", error);
    window.__nexusStartupError?.("NEXUS Link couldn't finish starting. Please restart the application.");
}
