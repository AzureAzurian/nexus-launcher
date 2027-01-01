// NEXUS Launcher 0.2.1
// Main application logic

"use strict";

import placeholderImage from "./assets/image-placeholder.webp";

const PLACEHOLDER_IMAGE = placeholderImage;

const pageContent = document.getElementById("page-content");
const pageTitle = document.getElementById("page-title");
const userName = document.getElementById("user-name");
const userAvatar = document.querySelector(".user-avatar");
const navigationButtons = document.querySelectorAll(".nav-button");

const STORAGE_KEY = "nexus-profile";

const defaultProfile = {
    displayName: "NEXUS User",
    bio: "Welcome to my NEXUS profile.",
    accent: "#5865f2"
};

let profile = loadProfile();
let savedProfile = { ...profile };
let currentPage = "library";
let notificationTimeout = null;

// PROFILE STORAGE

function loadProfile() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (!stored) {
            return { ...defaultProfile };
        }

        const parsed = JSON.parse(stored);

        return {
            displayName: typeof parsed.displayName === "string"
                ? parsed.displayName.slice(0, 24)
                : defaultProfile.displayName,

            bio: typeof parsed.bio === "string"
                ? parsed.bio.slice(0, 160)
                : defaultProfile.bio,

            accent: typeof parsed.accent === "string" &&
                /^#[0-9a-fA-F]{6}$/.test(parsed.accent)
                ? parsed.accent
                : defaultProfile.accent
        };
    } catch (error) {
        console.error("Profile loading failed:", error);
        return { ...defaultProfile };
    }
}

function saveProfile() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));

        savedProfile = { ...profile };

        updateUserIndicator();
        showNotification("Profile saved successfully.");
    } catch (error) {
        console.error("Profile saving failed:", error);
        profile = { ...savedProfile };
        applyAccent(savedProfile.accent);
        showNotification("Could not save your profile.");
    }
}

// SECURITY

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// USER INDICATOR

function updateUserIndicator() {
    userName.textContent = profile.displayName || "Guest";

    userAvatar.innerHTML = `<img src="${PLACEHOLDER_IMAGE}" alt="Profile image placeholder">`;
}

// NOTIFICATIONS

function showNotification(message) {
    const notification = document.getElementById("nexus-notification");

    notification.textContent = message;
    notification.classList.add("visible");

    clearTimeout(notificationTimeout);

    notificationTimeout = setTimeout(() => {
        notification.classList.remove("visible");
    }, 2500);
}

// ACCENT COLOR

function applyAccent(accent) {
    if (!/^#[0-9a-fA-F]{6}$/.test(accent)) {
        accent = defaultProfile.accent;
    }

    document.documentElement.style.setProperty("--accent", accent);

    const hex = accent.slice(1);

    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;

    const linear = value =>
        value <= 0.04045
            ? value / 12.92
            : Math.pow((value + 0.055) / 1.055, 2.4);

    const luminance =
        0.2126 * linear(r) +
        0.7152 * linear(g) +
        0.0722 * linear(b);

    document.documentElement.style.setProperty(
        "--accent-foreground",
        luminance > 0.19 ? "#101116" : "#ffffff"
    );
}

// LIBRARY PAGE

function showLibrary() {
    pageTitle.textContent = "Game Library";

    pageContent.innerHTML = `
        <div class="page-heading">
            <h1>Your Library</h1>
            <p>Your games, all in one place.</p>
        </div>

        <div class="library-banner">
            <div>
                <h2>Welcome to NEXUS.</h2>
                <p>Your personal gaming workspace starts here.</p>
            </div>
            <div class="banner-mark">N</div>
        </div>

        <div class="content-label">YOUR COLLECTION</div>

        <div class="game-grid">
            <article class="game-card">
                <div class="game-placeholder"><img src="${PLACEHOLDER_IMAGE}" alt="Game cover placeholder"></div>
                <div class="game-details">
                    <h3>Sample Game</h3>
                    <p>Example library entry</p>
                </div>
            </article>
        </div>
    `;
}

// PROFILES PAGE

function showProfiles() {
    pageTitle.textContent = "Profiles";

    pageContent.innerHTML = `
        <div class="page-heading">
            <h1>NEXUS Profiles</h1>
            <p>Your gaming identity, all in one place.</p>
        </div>

        <div class="profile-card">
            <div class="profile-header">
                <div class="profile-avatar">
                    <img src="${PLACEHOLDER_IMAGE}" alt="Profile image placeholder">
                </div>

                <div>
                    <h2>${escapeHTML(profile.displayName)}</h2>
                    <div class="profile-tag">NEXUS Member</div>
                </div>
            </div>

            <div class="profile-bio">${escapeHTML(profile.bio)}</div>

            <div class="profile-footer">
                Local profile · NEXUS Launcher 0.2.1
            </div>
        </div>

        <p style="margin-top: 24px; color: var(--muted); font-size: 13px;">
            Online profiles and social features are planned for a future release.
        </p>
    `;
}

// CUSTOMIZE PAGE

function showCustomize() {
    pageTitle.textContent = "Customize Profile";

    pageContent.innerHTML = `
        <div class="page-heading">
            <h1>Customize your profile</h1>
            <p>Make your NEXUS identity your own.</p>
        </div>

        <div class="settings-card">
            <h2>Profile settings</h2>

            <div class="form-group">
                <label for="display-name">Display name</label>
                <input
                    id="display-name"
                    type="text"
                    maxlength="24"
                    autocomplete="off"
                    value="${escapeHTML(profile.displayName)}"
                    placeholder="Enter your display name"
                >
                <div class="form-hint">Maximum 24 characters.</div>
            </div>

            <div class="form-group">
                <label for="profile-bio">Biography</label>
                <textarea
                    id="profile-bio"
                    maxlength="160"
                    placeholder="Tell people about yourself..."
                >${escapeHTML(profile.bio)}</textarea>
                <div class="form-hint">Maximum 160 characters.</div>
            </div>

            <div class="form-group">
                <label for="profile-accent">Accent colour</label>

                <div class="color-control">
                    <input
                        id="profile-accent"
                        type="color"
                        value="${profile.accent}"
                    >
                    <span class="color-value" id="color-value">
                        ${profile.accent.toUpperCase()}
                    </span>
                </div>
            </div>

            <button id="save-profile" class="primary-button">
                Save changes
            </button>
        </div>
    `;

    const accentInput = document.getElementById("profile-accent");
    const colorValue = document.getElementById("color-value");

    accentInput.addEventListener("input", event => {
        applyAccent(event.target.value);
        colorValue.textContent = event.target.value.toUpperCase();
    });

    document.getElementById("save-profile").addEventListener("click", () => {
        const name = document.getElementById("display-name").value.trim();
        const bio = document.getElementById("profile-bio").value.trim();
        const accent = accentInput.value;

        if (!name) {
            showNotification("Display name cannot be empty.");
            return;
        }

        if (name.length > 24 || bio.length > 160) {
            showNotification("One of your fields is too long.");
            return;
        }

        if (!/^#[0-9a-fA-F]{6}$/.test(accent)) {
            showNotification("Invalid accent colour.");
            return;
        }

        profile = {
            displayName: name,
            bio,
            accent
        };

        applyAccent(accent);
        saveProfile();

    });
}

// UNSAVED CHANGES

function getCustomizeDraft() {
    const nameField = document.getElementById("display-name");
    const bioField = document.getElementById("profile-bio");
    const accentField = document.getElementById("profile-accent");

    if (!nameField || !bioField || !accentField) {
        return null;
    }

    return {
        displayName: nameField.value.trim(),
        bio: bioField.value.trim(),
        accent: accentField.value
    };
}

function hasUnsavedChanges() {
    if (currentPage !== "customize") {
        return false;
    }

    const draft = getCustomizeDraft();

    if (!draft) {
        return false;
    }

    return (
        draft.displayName !== savedProfile.displayName ||
        draft.bio !== savedProfile.bio ||
        draft.accent !== savedProfile.accent
    );
}

// NAVIGATION

function navigateTo(page) {
    if (!["library", "profiles", "customize"].includes(page)) {
        return;
    }

    if (page === currentPage) {
        return;
    }

    if (hasUnsavedChanges()) {
        const discard = window.confirm(
            "You have unsaved profile changes. Discard them?"
        );

        if (!discard) {
            return;
        }

        applyAccent(savedProfile.accent);
    }

    currentPage = page;

    navigationButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    switch (page) {
        case "library":
            showLibrary();
            break;

        case "profiles":
            showProfiles();
            break;

        case "customize":
            showCustomize();
            break;
    }
}

// NAVIGATION EVENTS

navigationButtons.forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.page);
    });
});

// INITIALIZE

function initializeApp() {
    applyAccent(profile.accent);
    updateUserIndicator();

    currentPage = "";

    navigateTo("library");

    console.log("NEXUS Launcher 0.2.1 initialized.");
}

window.addEventListener("beforeunload", event => {
    if (!hasUnsavedChanges()) {
        return;
    }

    event.preventDefault();
    event.returnValue = "";
});

initializeApp();