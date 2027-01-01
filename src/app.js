// NEXUS Launcher 0.2.0
// Main application logic

const pageContent = document.getElementById("page-content");
const pageTitle = document.getElementById("page-title");
const navigationButtons = document.querySelectorAll(".nav-button");

// Default profile
const defaultProfile = {
    username: "Guest",
    displayName: "NEXUS User",
    bio: "Welcome to my NEXUS profile.",
    accent: "#5865f2"
};

// Load saved profile or use default
let profile = loadProfile();
let savedProfile = { ...profile };
let currentPage = "library";

function loadProfile() {
    try {
        const stored = localStorage.getItem("nexus-profile");
        if (!stored) return { ...defaultProfile };

        const parsed = JSON.parse(stored);
        return {
            ...defaultProfile,
            displayName: typeof parsed.displayName === "string"
                ? parsed.displayName.slice(0, 24)
                : defaultProfile.displayName,
            bio: typeof parsed.bio === "string"
                ? parsed.bio.slice(0, 160)
                : defaultProfile.bio,
            accent: typeof parsed.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(parsed.accent)
                ? parsed.accent
                : defaultProfile.accent
        };
    } catch (error) {
        console.error("Could not load profile:", error);
        return { ...defaultProfile };
    }
}

// Save profile locally
function saveProfile() {
    try {
        localStorage.setItem("nexus-profile", JSON.stringify(profile));
        savedProfile = { ...profile };
        updateUserIndicator();
        showNotification("Profile saved successfully!");
    } catch (error) {
        console.error("Could not save profile:", error);
        showNotification("Could not save profile.");
    }
}

// Update username in the top bar
function updateUserIndicator() {
    const indicator = document.querySelector(".user-indicator");

    if (indicator) {
        indicator.textContent = profile.displayName || "Guest";
    }
}

// Notifications
function showNotification(message) {
    let notification = document.getElementById("nexus-notification");

    if (!notification) {
        notification = document.createElement("div");
        notification.id = "nexus-notification";
        notification.style.cssText = `
            position: fixed;
            bottom: 25px;
            right: 25px;
            background: #252936;
            color: white;
            border: 1px solid var(--accent);
            padding: 14px 20px;
            border-radius: 9px;
            z-index: 1000;
            font-size: 14px;
        `;

        document.body.appendChild(notification);
    }

    notification.textContent = message;
    notification.style.display = "block";

    clearTimeout(notification.timeout);
    notification.timeout = setTimeout(() => {
        notification.style.display = "none";
    }, 2500);
}

// PAGE: LIBRARY
function showLibrary() {
    pageTitle.textContent = "Game Library";

    pageContent.innerHTML = `
        <h1>Your Library</h1>
        <p>Your games, all in one place.</p>

        <div class="game-grid">
            <div class="game-card">
                <div class="game-placeholder">GAME 01</div>
                <h3>Sample Game</h3>
                <p>Example library entry</p>
            </div>
        </div>

        <p style="margin-top: 25px; color: #9296a5;">
            Your library is currently using sample data.
        </p>
    `;
}

// PAGE: PROFILES
function showProfiles() {
    pageTitle.textContent = "Profiles";

    pageContent.innerHTML = `
        <h1>NEXUS Profiles</h1>
        <p>Discover gaming identities.</p>

        <div class="game-card" style="max-width: 380px; padding: 22px;">
            <h2 style="margin-bottom: 12px;">
                ${escapeHTML(profile.displayName)}
            </h2>

            <p class="profile-bio" style="margin-bottom: 15px;">
                ${escapeHTML(profile.bio)}
            </p>

            <span style="color: var(--muted); font-size: 13px;">
                Local profile preview
            </span>
        </div>

        <p style="margin-top: 25px; color: #9296a5;">
            Public online profiles are not available yet.
        </p>
    `;
}

// PAGE: CUSTOMIZE
function showCustomize() {
    pageTitle.textContent = "Customize Profile";

    pageContent.innerHTML = `
        <h1>Customize your profile</h1>
        <p>Make your NEXUS identity your own.</p>

        <div class="game-card" style="max-width: 480px; padding: 24px;">

            <label for="display-name">Display name</label>
            <input
                id="display-name"
                type="text"
                maxlength="24"
                value="${escapeHTML(profile.displayName)}"
                style="${inputStyle}"
            >

            <label for="profile-bio">Bio</label>
            <textarea
                id="profile-bio"
                maxlength="160"
                rows="4"
                style="${inputStyle}"
            >${escapeHTML(profile.bio)}</textarea>

            <label for="profile-accent">Accent colour</label>
            <input
                id="profile-accent"
                type="color"
                value="${profile.accent}"
                style="width: 100%; height: 45px; margin: 10px 0 20px;"
            >

            <button
                id="save-profile"
                class="nav-button active"
                style="width: 100%; text-align: center;"
            >
                Save changes
            </button>
        </div>
    `;

    document.getElementById("profile-accent").addEventListener("input", event => {
        applyAccent(event.target.value);
    });

    document.getElementById("save-profile").addEventListener("click", () => {
        const name = document.getElementById("display-name").value.trim();
        const bio = document.getElementById("profile-bio").value.trim();
        const accent = document.getElementById("profile-accent").value;

        if (!name) {
            showNotification("Display name cannot be empty.");
            return;
        }

        if (!/^#[0-9a-fA-F]{6}$/.test(accent)) {
            showNotification("Please choose a valid accent colour.");
            return;
        }

        profile.displayName = name;
        profile.bio = bio;
        profile.accent = accent;

        applyAccent(accent);
        saveProfile();
    });
}

// Input styling
const inputStyle = `
    display: block;
    width: 100%;
    background: #101116;
    color: #f5f5f7;
    border: 1px solid #292d38;
    border-radius: 8px;
    padding: 12px;
    margin: 10px 0 20px;
    font: inherit;
    resize: vertical;
`;

// Prevent profile text from being interpreted as HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Navigation
function getCustomizeDraft() {
    const nameField = document.getElementById("display-name");
    const bioField = document.getElementById("profile-bio");
    const accentField = document.getElementById("profile-accent");

    if (!nameField || !bioField || !accentField) return null;

    return {
        displayName: nameField.value.trim(),
        bio: bioField.value.trim(),
        accent: accentField.value
    };
}

function hasUnsavedChanges() {
    if (currentPage !== "customize") return false;
    const draft = getCustomizeDraft();
    return !!draft && (
        draft.displayName !== savedProfile.displayName ||
        draft.bio !== savedProfile.bio ||
        draft.accent !== savedProfile.accent
    );
}

function applyAccent(accent) {
    document.documentElement.style.setProperty("--accent", accent);
    const hex = accent.replace("#", "");
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const linear = value => value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    document.documentElement.style.setProperty(
        "--accent-foreground",
        luminance > 0.42 ? "#101116" : "#ffffff"
    );
}

// Navigation
function navigateTo(page) {
    if (page === currentPage) return;

    if (hasUnsavedChanges()) {
        const discard = window.confirm("You have unsaved profile changes. Discard them?");
        if (!discard) return;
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

        default:
            showLibrary();
    }
}

navigationButtons.forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.page);
    });
});

// Initialize application
applyAccent(profile.accent);
updateUserIndicator();
navigateTo("library");

window.addEventListener("beforeunload", event => {
    if (!hasUnsavedChanges()) return;
    event.preventDefault();
    event.returnValue = "";
});

console.log("NEXUS Launcher 0.2.0 initialized.");