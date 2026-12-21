
/* ========================================
   MIDNIGHT PATISSERIE
   ELEGANT GOLD EDITION
   ======================================== */

/* 1. GAME CONFIGURATION */

const GAME_CONFIG = {
    name: "Midnight Patisserie",
    version: "1.0.001",

    comboDuration: 3000,

    baseMatchScore: 100,

    particleCount: 24
};


/* 2. DIFFICULTY SETTINGS */

const DIFFICULTIES = {
    easy: {
        name: "Easy",
        rows: 6,
        columns: 8,
        pairs: 24
    },

    normal: {
        name: "Normal",
        rows: 8,
        columns: 8,
        pairs: 32
    },

    hard: {
        name: "Hard",
        rows: 10,
        columns: 10,
        pairs: 50
    }
};


/* 3. LOCAL STORAGE KEYS */

const STORAGE_KEYS = {
    playerName: "mp_playerName",
    preferences: "mp_preferences",
    bestScores: "mp_bestScores",
    statistics: "mp_statistics",
    history: "mp_gameHistory"
};


/* 4. DEFAULT PLAYER DATA */

const DEFAULT_PLAYER_NAME = "Guest";

const DEFAULT_PREFERENCES = {
    particles: true
};


/* 5. GAME STATE */

const gameState = {
    currentPage: "loading",

    playerName: DEFAULT_PLAYER_NAME,

    selectedDifficulty: "normal",

    score: 0,
    remainingPairs: 0,
    combo: 0,
    highestCombo: 0,

    isPlaying: false,
    isPaused: false,

    elapsedTime: 0,
    remainingTime: 0
};


/* 6. LOCAL STORAGE HELPERS */

function loadSavedData(key, fallback) {
    try {
        const savedData = localStorage.getItem(key);

        return savedData !== null
            ? JSON.parse(savedData)
            : fallback;

    } catch (error) {
        console.warn("Could not load saved data:", key);

        return fallback;
    }
}


function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));

        return true;

    } catch (error) {
        console.error("Could not save data:", key);

        return false;
    }
}


/* 7. LOAD PLAYER DATA */

function loadPlayerData() {
    gameState.playerName = loadSavedData(
        STORAGE_KEYS.playerName,
        DEFAULT_PLAYER_NAME
    );

    if (
        typeof gameState.playerName !== "string" ||
        !gameState.playerName.trim()
    ) {
        gameState.playerName = DEFAULT_PLAYER_NAME;
    }

    gameState.preferences = loadSavedData(
        STORAGE_KEYS.preferences,
        DEFAULT_PREFERENCES
    );
}


/* 8. GOLD PARTICLE BACKGROUND */

function createGoldParticles() {
    if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
        return;
    }

    const particleContainer = document.createElement("div");

    particleContainer.className = "gold-particles";
    particleContainer.setAttribute("aria-hidden", "true");

    for (
        let i = 0;
        i < GAME_CONFIG.particleCount;
        i++
    ) {
        const particle = document.createElement("span");

        particle.className = "gold-particle";

        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;

        particle.style.animationDelay = `${Math.random() * 8}s`;
        particle.style.animationDuration =
            `${6 + Math.random() * 6}s`;

        particleContainer.appendChild(particle);
    }

    document.body.appendChild(particleContainer);
}


/* 9. INITIALIZE THE GAME */

function initializeGame() {
    loadPlayerData();

    createGoldParticles();

    console.log("Midnight Patisserie initialized!");
    console.log("Version:", GAME_CONFIG.version);
    console.log("Player:", gameState.playerName);
    console.log("Available difficulties:", DIFFICULTIES);
}


/* 10. STARTUP */

document.addEventListener("DOMContentLoaded", () => {
    initializeGame();
});
