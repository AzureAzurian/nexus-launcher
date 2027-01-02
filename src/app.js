// NEXUS Link 0.3.0
// Main application logic

"use strict";

import placeholderImage from "./assets/image-placeholder.webp";
import {
    DEFAULT_SETTINGS,
    loadSettings,
    saveSettings,
    applyTheme,
    applyLayout
} from "./settings.js";

const PLACEHOLDER_IMAGE = placeholderImage;
const pageContent = document.getElementById("page-content");
const pageTitle = document.getElementById("page-title");
const userName = document.getElementById("user-name");
const userAvatar = document.querySelector(".user-avatar");
const navigationButtons = document.querySelectorAll(".nav-button");

const PROFILE_KEY = "nexus-profile";
const defaultProfile = {
    displayName: "NEXUS User",
    bio: "Welcome to my NEXUS profile.",
    accent: "#5865f2"
};

let profile = loadProfile();
let savedProfile = { ...profile };
let settings = loadSettings();
let settingsDraft = { ...settings };
let currentPage = "library";
let notificationTimeout = null;

function loadProfile() {
    try {
        const raw = localStorage.getItem(PROFILE_KEY);
        if (!raw) return { ...defaultProfile };
        const parsed = JSON.parse(raw);
        return {
            displayName: typeof parsed.displayName === "string" ? parsed.displayName.slice(0, 24) : defaultProfile.displayName,
            bio: typeof parsed.bio === "string" ? parsed.bio.slice(0, 160) : defaultProfile.bio,
            accent: typeof parsed.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(parsed.accent)
                ? parsed.accent : defaultProfile.accent
        };
    } catch (error) {
        console.error("Profile loading failed:", error);
        return { ...defaultProfile };
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function showNotification(message) {
    const notification = document.getElementById("nexus-notification");
    notification.textContent = message;
    notification.classList.add("visible");
    clearTimeout(notificationTimeout);
    notificationTimeout = setTimeout(() => notification.classList.remove("visible"), 2500);
}

function applyAccent(accent) {
    const safeAccent = /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : DEFAULT_SETTINGS.accent;
    document.documentElement.style.setProperty("--accent", safeAccent);
    const values = [0, 2, 4].map(index => parseInt(safeAccent.slice(index + 1, index + 3), 16) / 255);
    const linear = value => value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    const luminance = 0.2126 * linear(values[0]) + 0.7152 * linear(values[1]) + 0.0722 * linear(values[2]);
    document.documentElement.style.setProperty("--accent-foreground", luminance > 0.19 ? "#101116" : "#ffffff");
}

function applyAppSettings(value) {
    applyTheme(value.theme);
    applyLayout(value.layout);
    applyAccent(value.accent);
    document.documentElement.dataset.libraryView = value.libraryView;
    document.documentElement.dataset.coverSize = value.coverSize;
    document.documentElement.dataset.spacing = value.spacing;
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
        <div class="library-banner">
            <div><h2>Welcome to NEXUS.</h2><p>Your personal gaming workspace starts here.</p></div>
            <div class="banner-mark">N</div>
        </div>` : ""}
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
            <div class="profile-footer">Local profile · NEXUS Link 0.3.0</div>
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
            <div class="form-group"><label for="display-name">Display name</label>
                <input id="display-name" type="text" maxlength="24" autocomplete="off" value="${escapeHTML(profile.displayName)}">
                <div class="form-hint">Maximum 24 characters.</div></div>
            <div class="form-group"><label for="profile-bio">Biography</label>
                <textarea id="profile-bio" maxlength="160">${escapeHTML(profile.bio)}</textarea>
                <div class="form-hint">Maximum 160 characters.</div></div>
            <button id="save-profile" class="primary-button">Save profile</button>
            <button id="cancel-profile" class="secondary-button">Cancel</button>
        </div>
    `;
    document.getElementById("save-profile").addEventListener("click", () => {
        const name = document.getElementById("display-name").value.trim();
        const bio = document.getElementById("profile-bio").value.trim();
        if (!name) return showNotification("Display name cannot be empty.");
        if (name.length > 24 || bio.length > 160) return showNotification("One of your fields is too long.");
        const next = { ...profile, displayName: name, bio };
        try {
            localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
            profile = next;
            savedProfile = { ...next };
            updateUserIndicator();
            showNotification("Profile saved successfully.");
            currentPage = "profiles";
            showProfiles();
        } catch (error) {
            console.error("Profile saving failed:", error);
            showNotification("Could not save your profile.");
        }
    });
    document.getElementById("cancel-profile").addEventListener("click", () => {
        currentPage = "profiles";
        showProfiles();
    });
}

function showCustomize() {
    pageTitle.textContent = "Customize NEXUS";
    settingsDraft = { ...settings };
    pageContent.innerHTML = `
        <div class="page-heading"><h1>Make NEXUS yours</h1><p>Personalize the application interface. Changes are saved on this device.</p></div>
        <div class="customize-grid">
            <section class="settings-card">
                <h2>Appearance</h2>
                <div class="form-group"><label for="setting-theme">Theme</label>
                    <select id="setting-theme"><option value="dark">Dark</option><option value="light">Light</option><option value="system">System default</option></select></div>
                <div class="form-group"><label for="setting-accent">Accent colour</label>
                    <div class="color-control"><input id="setting-accent" type="color" value="${settings.accent}">
                    <span class="color-value" id="setting-accent-value">${settings.accent.toUpperCase()}</span></div></div>
                <div class="form-group"><label for="setting-layout">Navigation layout</label>
                    <select id="setting-layout"><option value="sidebar">Sidebar</option><option value="top">Top navigation</option><option value="compact">Compact sidebar</option></select></div>
            </section>
            <section class="settings-card">
                <h2>Library display</h2>
                <div class="form-group"><label for="setting-view">Library view</label>
                    <select id="setting-view"><option value="grid">Grid</option><option value="list">List</option></select></div>
                <div class="form-group"><label for="setting-covers">Cover size</label>
                    <select id="setting-covers"><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></div>
                <div class="form-group"><label for="setting-spacing">Spacing</label>
                    <select id="setting-spacing"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div>
                <label class="toggle-row"><input id="setting-welcome" type="checkbox"> Show library welcome banner</label>
            </section>
        </div>
        <div class="settings-actions">
            <button id="save-settings" class="primary-button">Save preferences</button>
            <button id="reset-settings" class="secondary-button">Restore defaults</button>
        </div>
    `;

    const fields = {
        theme: "setting-theme", layout: "setting-layout", accent: "setting-accent",
        libraryView: "setting-view", coverSize: "setting-covers", spacing: "setting-spacing"
    };
    Object.entries(fields).forEach(([key, id]) => {
        const field = document.getElementById(id);
        field.value = settingsDraft[key];
        field.addEventListener("change", () => {
            settingsDraft[key] = field.value;
            if (key === "accent") document.getElementById("setting-accent-value").textContent = field.value.toUpperCase();
        });
        if (key === "accent") field.addEventListener("input", () => {
            document.getElementById("setting-accent-value").textContent = field.value.toUpperCase();
        });
    });
    document.getElementById("setting-welcome").checked = settingsDraft.showWelcome;
    document.getElementById("setting-welcome").addEventListener("change", event => {
        settingsDraft.showWelcome = event.target.checked;
    });
    document.getElementById("save-settings").addEventListener("click", () => {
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
}

function showSettings() {
    pageTitle.textContent = "Settings";
    pageContent.innerHTML = `
        <div class="page-heading"><h1>Settings</h1><p>Application information and general preferences.</p></div>
        <section class="settings-card">
            <h2>About NEXUS Link</h2>
            <div class="about-row"><span>Version</span><strong>0.3.0</strong></div>
            <div class="about-row"><span>Platform</span><strong>Windows 10 and Windows 11</strong></div>
            <div class="about-row"><span>Mode</span><strong>Local application</strong></div>
            <p class="form-hint">Store integrations and online services are not included in this release.</p>
        </section>
        <section class="settings-card settings-secondary">
            <h2>Personalization</h2>
            <p class="settings-description">Change themes, navigation layouts and library presentation.</p>
            <button id="open-customize" class="secondary-button">Open customization</button>
        </section>
    `;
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
    if (currentPage === "customize") settingsDraft = { ...settings };
    currentPage = page;
    navigationButtons.forEach(button => button.classList.toggle("active", button.dataset.page === page));
    const renderers = { library: showLibrary, profiles: showProfiles, customize: showCustomize, settings: showSettings };
    renderers[page]();
}

navigationButtons.forEach(button => button.addEventListener("click", () => navigateTo(button.dataset.page)));

function initializeApp() {
    applyAppSettings(settings);
    updateUserIndicator();
    currentPage = "";
    navigateTo("library");
    console.log("NEXUS Link 0.3.0 initialized.");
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
