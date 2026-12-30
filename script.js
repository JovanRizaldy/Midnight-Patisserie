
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

    completionBonus: 500,
    remainingTimeBonus: 10,    

    particleCount: 24,

    feverComboThreshold: 10,
    feverDuration: 10000,
    feverComboDuration: 5000,
    feverBonusMultiplier: 2
};


/* 2. DIFFICULTY SETTINGS */

const DIFFICULTIES = {
    easy: {
        name: "Easy",
        rows: 6,
        columns: 8,
        pairs: 24,
        timeLimit: 300
    },

    normal: {
        name: "Normal",
        rows: 8,
        columns: 8,
        pairs: 32,
        timeLimit: 420
    },

    hard: {
        name: "Hard",
        rows: 10,
        columns: 10,
        pairs: 50,
        timeLimit: 600
    }
};

/* 3. LOCAL STORAGE KEYS */

const STORAGE_KEYS = {
    playerName: "mp_playerName",
    preferences: "mp_preferences",
    bestScores: "mp_bestScores",
    statistics: "mp_statistics",
    history: "mp_gameHistory",
    hasVisited: "mp_hasVisited"
};


/* 4. DEFAULT PLAYER DATA */

const DEFAULT_PLAYER_NAME = "Guest";

const DEFAULT_PREFERENCES = {
    particles: true
};

const DEFAULT_STATISTICS = {
    gamesPlayed: 0,
    gamesWon: 0,
    highestCombo: 0,
    totalPointsEarned: 0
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

    statisticsCounted: false,
    statisticsRecorded: false,    

    elapsedTime: 0,
    remainingTime: 0,
    selectedTile: null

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


// ========================================
// PERSONAL BEST SCORES
// ========================================

function updateBestScore() {

    const bestScores = loadSavedData(
        STORAGE_KEYS.bestScores,
        {
            easy: 0,
            normal: 0,
            hard: 0
        }
    );

    const difficulty = gameState.selectedDifficulty;

    const previousBest = Number(bestScores[difficulty]) || 0;

    const isNewBest = gameState.score > previousBest;

    if (isNewBest) {

        bestScores[difficulty] = gameState.score;

        saveData(STORAGE_KEYS.bestScores, bestScores);

    }

    return isNewBest;

}


// ========================================
// VICTORY STAR RATING
// ========================================

const STAR_THRESHOLDS = {
    easy: {
        twoStars: {
            score: 3500,
            remainingTime: 75
        },
        threeStars: {
            score: 4500,
            remainingTime: 150,
            highestCombo: 8
        }
    },

    normal: {
        twoStars: {
            score: 4500,
            remainingTime: 105
        },
        threeStars: {
            score: 6000,
            remainingTime: 210,
            highestCombo: 10
        }
    },

    hard: {
        twoStars: {
            score: 7000,
            remainingTime: 150
        },
        threeStars: {
            score: 9000,
            remainingTime: 300,
            highestCombo: 12
        }
    }
};


function calculateStarRating() {

    const thresholds =
        STAR_THRESHOLDS[gameState.selectedDifficulty];

    const score = gameState.score;
    const remainingTime = gameState.remainingTime;
    const highestCombo = gameState.highestCombo;

    if (
        score >= thresholds.threeStars.score &&
        remainingTime >= thresholds.threeStars.remainingTime &&
        highestCombo >= thresholds.threeStars.highestCombo
    ) {
        return 3;
    }

    if (
        score >= thresholds.twoStars.score &&
        remainingTime >= thresholds.twoStars.remainingTime
    ) {
        return 2;
    }

    return 1;

}


// ========================================
// VICTORY SCREEN
// ========================================

function showVictoryScreen() {

    // Calculate victory bonuses.
    const timeBonus =
        gameState.remainingTime *
        GAME_CONFIG.remainingTimeBonus;

    const completionBonus =
        GAME_CONFIG.completionBonus;

    // Add bonuses to the final score.
    gameState.score += timeBonus + completionBonus;

    recordGameFinished(true);

    // Calculate the final star rating.
    const stars = calculateStarRating();

    // Check for a new personal best.
    const isNewBest = updateBestScore();

    // Update victory screen information.
    document.getElementById("victory-final-score").textContent =
        gameState.score.toLocaleString();

    document.getElementById("victory-stars").textContent =
        "★ ".repeat(stars) + "☆ ".repeat(3 - stars);

    document.getElementById("victory-time-bonus").textContent =
        `+${timeBonus.toLocaleString()}`;

    document.getElementById("victory-completion-bonus").textContent =
        `+${completionBonus.toLocaleString()}`;

    document.getElementById("victory-highest-combo").textContent =
        `×${gameState.highestCombo}`;

    // Display personal best indicator.
    const personalBest =
        document.getElementById("victory-personal-best");

    personalBest.classList.toggle("hidden", !isNewBest);

    // Switch to the victory screen.
    document.getElementById("game-screen").classList.add("hidden");

    document.getElementById("victory-screen").classList.remove("hidden");

    gameState.currentPage = "victory";

    console.log("Victory!");
    console.log("Final score:", gameState.score);
    console.log("Star rating:", stars);
    console.log("Time bonus:", timeBonus);
    console.log("Completion bonus:", completionBonus);
    console.log("New personal best:", isNewBest);

}


// ========================================
// GAME OVER SCREEN
// ========================================

function showGameOverScreen() {

    clearFeverState();

    // Stop the combo countdown without resetting the combo.
    clearTimeout(comboResetTimeout);
    comboResetTimeout = null;
    comboTimeRemaining = 0;
    comboTimerStartedAt = null;
    recordGameFinished(false);

    // Check for a new personal best.
    const isNewBest = updateBestScore();

    // Update Game Over information.
    document.getElementById("game-over-final-score").textContent =
        gameState.score.toLocaleString();

    document.getElementById("game-over-highest-combo").textContent =
        `×${gameState.highestCombo}`;

    document.getElementById("game-over-difficulty").textContent =
        DIFFICULTIES[gameState.selectedDifficulty].name;

    // Display personal best indicator.
    const personalBest =
        document.getElementById("game-over-personal-best");

    personalBest.classList.toggle("hidden", !isNewBest);

    // Switch to the Game Over screen.
    document.getElementById("game-screen").classList.add("hidden");

    document.getElementById("game-over-screen").classList.remove("hidden");

    gameState.currentPage = "game-over";

    console.log("Game Over!");
    console.log("Final score:", gameState.score);
    console.log("Highest combo:", gameState.highestCombo);
    console.log("New personal best:", isNewBest);

}


// ========================================
// GAME OVER SCREEN BUTTONS
// ========================================

function initializeGameOverScreen() {

    // Try again with the same difficulty.
    document.getElementById("game-over-retry-btn")
        .addEventListener("click", () => {

            document.getElementById("game-over-screen")
                .classList.add("hidden");

            startGameScreen();

        });

    // Return to the main menu.
    document.getElementById("game-over-main-menu-btn")
        .addEventListener("click", () => {

            document.getElementById("game-over-screen")
                .classList.add("hidden");

            showMainMenu();

        });

}


// ========================================
// VICTORY SCREEN BUTTONS
// ========================================

function initializeVictoryScreen() {

    // Play another game with the same difficulty.
    document.getElementById("victory-play-again-btn")
        .addEventListener("click", () => {

            document.getElementById("victory-screen")
                .classList.add("hidden");

            startGameScreen();

        });

    // Return to the main menu.
    document.getElementById("victory-main-menu-btn")
        .addEventListener("click", () => {

            document.getElementById("victory-screen")
                .classList.add("hidden");

            showMainMenu();

        });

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

/* 9. LOADING SCREEN */

function updateLoadingProgress(progress, message) {
    const progressBar = document.getElementById("loading-progress");
    const percentage = document.getElementById("loading-percentage");
    const loadingMessage = document.getElementById("loading-message");

    if (progressBar) {
        progressBar.style.width = `${progress}%`;
    }

    if (percentage) {
        percentage.textContent = `${progress}%`;
    }

    if (loadingMessage) {
        loadingMessage.textContent = message;
    }
}



async function preloadEssentialAssets() {

    const essentialAssets = Array.from(
        { length: TILE_IMAGE_COUNT },
        (_, index) => getTileImagePath(index)
    );

    let loadedAssets = 0;

    const batchSize = 8;

    updateLoadingProgress(0, "Preparing dessert photographs...");

    for (
        let i = 0;
        i < essentialAssets.length;
        i += batchSize
    ) {

        const batch = essentialAssets.slice(i, i + batchSize);

        await Promise.all(
            batch.map((source) => {

                return new Promise((resolve) => {

                    const image = new Image();

                    image.onload = () => {
                        loadedAssets++;

                        const progress = Math.round(
                            (loadedAssets / essentialAssets.length) * 100
                        );

                        updateLoadingProgress(
                            progress,
                            `Preparing dessert photographs... ${loadedAssets}/${essentialAssets.length}`
                        );

                        resolve();
                    };

                    image.onerror = () => {

                        console.error("Failed to load image:", source);

                        loadedAssets++;

                        const progress = Math.round(
                            (loadedAssets / essentialAssets.length) * 100
                        );

                        updateLoadingProgress(
                            progress,
                            `Loading photographs... ${loadedAssets}/${essentialAssets.length}`
                        );

                        resolve();
                    };

                    image.src = source;

                });

            })
        );

    }

    updateLoadingProgress(
        100,
        "Your patisserie is ready!"
    );

    console.log("Dessert image preloading completed.");

}


/* 10. MAIN MENU */

function showMainMenu() {
    const loadingScreen = document.getElementById("loading-screen");
    const mainMenu = document.getElementById("main-menu");

    const welcomeMessage = document.getElementById("welcome-message");
    const playerNameInput = document.getElementById("player-name");

    const hasVisited = loadSavedData(
        STORAGE_KEYS.hasVisited,
        false
    );

    if (hasVisited) {
        welcomeMessage.textContent =
            `Welcome back, ${gameState.playerName}!`;
    } else {
        welcomeMessage.textContent =
            "Welcome to Midnight Patisserie!";
    }

    playerNameInput.value =
        gameState.playerName === DEFAULT_PLAYER_NAME
            ? ""
            : gameState.playerName;

    loadingScreen.classList.add("hidden");
    mainMenu.classList.remove("hidden");

    gameState.currentPage = "main-menu";

    saveData(STORAGE_KEYS.hasVisited, true);
}

/* ========================================
   GAME STATISTICS
   ======================================== */

function showStatisticsScreen() {
    const stats = loadSavedData(
        STORAGE_KEYS.statistics,
        DEFAULT_STATISTICS
    );

    const gamesPlayed = Number(stats.gamesPlayed) || 0;
    const gamesWon = Number(stats.gamesWon) || 0;

    const winRate = gamesPlayed > 0
        ? Math.round((gamesWon / gamesPlayed) * 100)
        : 0;

    document.getElementById("stat-games-played").textContent =
        gamesPlayed.toLocaleString();

    document.getElementById("stat-games-won").textContent =
        gamesWon.toLocaleString();

    document.getElementById("stat-win-rate").textContent =
        `${winRate}%`;

    document.getElementById("stat-highest-combo").textContent =
        `×${Number(stats.highestCombo) || 0}`;

    document.getElementById("stat-total-points").textContent =
        (Number(stats.totalPointsEarned) || 0).toLocaleString();

    document.getElementById("main-menu").classList.add("hidden");
    document.getElementById("statistics-screen").classList.remove("hidden");

    gameState.currentPage = "statistics";
}

function initializeStatisticsScreen() {
    document.getElementById("statistics-btn").addEventListener(
        "click",
        showStatisticsScreen
    );

    document.getElementById("statistics-back-btn").addEventListener(
        "click",
        () => {
            document.getElementById("statistics-screen").classList.add("hidden");
            showMainMenu();
        }
    );
}

function recordGameStarted() {
    if (gameState.statisticsCounted) {
        return;
    }

    const stats = loadSavedData(
        STORAGE_KEYS.statistics,
        DEFAULT_STATISTICS
    );

    stats.gamesPlayed = (Number(stats.gamesPlayed) || 0) + 1;

    saveData(STORAGE_KEYS.statistics, stats);

    gameState.statisticsCounted = true;

    console.log("Game recorded in statistics.");
}


function recordGameFinished(isVictory) {
    if (gameState.statisticsRecorded) {
        return;
    }

    const stats = loadSavedData(
        STORAGE_KEYS.statistics,
        DEFAULT_STATISTICS
    );

    if (isVictory) {
        stats.gamesWon = (Number(stats.gamesWon) || 0) + 1;
    }

    stats.highestCombo = Math.max(
        Number(stats.highestCombo) || 0,
        gameState.highestCombo
    );

    stats.totalPointsEarned =
        (Number(stats.totalPointsEarned) || 0) + gameState.score;

    saveData(STORAGE_KEYS.statistics, stats);

    gameState.statisticsRecorded = true;

    console.log("Game statistics updated:", stats);
}

/* 11. SAVE PLAYER NAME */

function savePlayerName() {
    const playerNameInput = document.getElementById("player-name");

    const enteredName = playerNameInput.value.trim();

    if (!enteredName) {
        playerNameInput.value = gameState.playerName;
        return;
    }

    gameState.playerName = enteredName;

    saveData(
        STORAGE_KEYS.playerName,
        gameState.playerName
    );

    document.getElementById("welcome-message").textContent =
        `Welcome back, ${gameState.playerName}!`;

    playerNameInput.value = gameState.playerName;
}


/* 12. INITIALIZE THE GAME */

async function initializeGame() {
    loadPlayerData();

    createGoldParticles();

    initializeDifficultySelection();

    initializePauseMode();

    initializeVictoryScreen();

    initializeGameOverScreen();

    initializeStatisticsScreen();

    const saveNameButton =
        document.getElementById("save-name-btn");

    saveNameButton.addEventListener(
        "click",
        savePlayerName
    );

    const playerNameInput =
        document.getElementById("player-name");

    playerNameInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            savePlayerName();
        }
    });

    console.log("Midnight Patisserie initialized!");
    console.log("Version:", GAME_CONFIG.version);

    updateLoadingProgress(0, "Preparing your experience...");

    await preloadEssentialAssets();

    showMainMenu();
}


/* 13. DIFFICULTY SELECTION */

function showDifficultyScreen() {
    document.getElementById("main-menu").classList.add("hidden");

    document.getElementById("difficulty-screen").classList.remove("hidden");

    gameState.currentPage = "difficulty";

    updateDifficultySelection(gameState.selectedDifficulty);
}


function updateDifficultySelection(difficulty) {
    gameState.selectedDifficulty = difficulty;

    const cards = document.querySelectorAll(".difficulty-card");

    cards.forEach((card) => {
        card.classList.toggle(
            "selected",
            card.dataset.difficulty === difficulty
        );
    });

    const descriptions = {
        easy: "Easy — A relaxing puzzle experience.",
        normal: "Normal — A balanced puzzle challenge.",
        hard: "Hard — A challenging puzzle for experienced players."
    };

    document.getElementById("difficulty-description").textContent =
        descriptions[difficulty];
}


function returnToMainMenu() {
    document.getElementById("difficulty-screen").classList.add("hidden");

    document.getElementById("main-menu").classList.remove("hidden");

    gameState.currentPage = "main-menu";
}


/* 14. DIFFICULTY EVENT LISTENERS */

function initializeDifficultySelection() {

    document.getElementById("play-btn").addEventListener("click", () => {
        showDifficultyScreen();
    });

    document.getElementById("start-game-btn").addEventListener(
        "click",
        startGameScreen
    );

    document.querySelectorAll(".difficulty-card").forEach((card) => {

        card.addEventListener("click", () => {

            const difficulty = card.dataset.difficulty;

            updateDifficultySelection(difficulty);

        });

    });

    document.getElementById("difficulty-back-btn").addEventListener(
        "click",
        returnToMainMenu
    );
}


/* ========================================
   GAME BOARD GENERATION
   ======================================== */


/* 15. IMAGE COLLECTION */

const TILE_IMAGE_COUNT = 85;

// Temporary dessert emojis for testing.

const TEST_TILE_EMOJIS = [
    "🍰", "🧁", "🍩", "🍪", "🍮",
    "🍫", "🍬", "🍭", "🍦", "🍨",
    "🥐", "🥞", "🧇", "🍓", "🍒",
    "🍡", "🎂", "🍯", "🥧", "🍵",
    "☕", "🫖", "🍎", "🍇", "🍉",
    "🍊", "🍋", "🍌", "🍍", "🥝",
    "🥥", "🍑", "🍐", "🫐", "🍈",
    "🍏", "🍅", "🥕", "🌽", "🥑",
    "🥨", "🥯", "🍞", "🧀", "🥖",
    "🍕", "🍔", "🍟", "🌭", "🥪",
    "🌮", "🌯", "🥗", "🍿", "🧈",
    "🥚", "🍳", "🥓", "🍗", "🍖",
    "🍤", "🍣", "🍱", "🥟", "🍥",
    "🍜", "🍲", "🥘", "🫕", "🥣",
    "🍚", "🍛", "🍙", "🍘", "🍢",
    "🧋", "🥤", "🧃", "🍶", "🥛"
];

console.log("Available test emojis:", TEST_TILE_EMOJIS.length);

function getTileImagePath(imageNumber) {
    return `assets/tiles/photo${imageNumber}.jpeg`;
}


/* 16. RANDOM IMAGE SELECTION */

function getRandomImages(amount) {
    const imageNumbers = Array.from(
        { length: TILE_IMAGE_COUNT },
        (_, index) => index
    );

    // Shuffle all available image numbers.
    for (let i = imageNumbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [imageNumbers[i], imageNumbers[j]] =
            [imageNumbers[j], imageNumbers[i]];
    }

    // Return the requested number of unique images.
    return imageNumbers.slice(0, amount);
}


/* 17. CREATE TILE PAIRS */



function generateTileData(difficulty) {

    const settings = DIFFICULTIES[difficulty];

    const totalPairs = settings.pairs;

    const tiles = [];

    // Available photograph IDs: 0–87.
    const availableImages = Array.from(
        { length: TILE_IMAGE_COUNT },
        (_, index) => index
    );

    // Shuffle available photograph IDs.
    for (let i = availableImages.length - 1; i > 0; i--) {

        const randomIndex = Math.floor(Math.random() * (i + 1));

        [availableImages[i], availableImages[randomIndex]] =
            [availableImages[randomIndex], availableImages[i]];

    }

    let remainingPairs = totalPairs;

    // Randomly assign 1–6 pairs to each photograph.
    while (remainingPairs > 0) {

        const imageNumber = availableImages.pop();

        // Choose a random number of pairs.
        // Never exceed the remaining pair count.
        const maxPairs = Math.min(5, remainingPairs);

        const pairCount = Math.floor(
            Math.random() * maxPairs
        ) + 1;

        // Add identical tiles.
        for (let i = 0; i < pairCount; i++) {

            tiles.push(imageNumber);
            tiles.push(imageNumber);

        }

        remainingPairs -= pairCount;

    }

    // Shuffle all tile positions.
    for (let i = tiles.length - 1; i > 0; i--) {

        const randomIndex = Math.floor(Math.random() * (i + 1));

        [tiles[i], tiles[randomIndex]] =
            [tiles[randomIndex], tiles[i]];

    }

    console.log("Generated tile distribution:");

    const distribution = {};

    tiles.forEach(imageNumber => {
        distribution[imageNumber] =
            (distribution[imageNumber] || 0) + 1;
    });

    console.table(distribution);

    return tiles;
}


/* 18. GENERATE GAME BOARD */


function generateGameBoard() {

    const difficulty = gameState.selectedDifficulty;
    const settings = DIFFICULTIES[difficulty];
    const board = document.getElementById("game-board");
    const tiles = generateTileData(difficulty);

    board.innerHTML = "";

    board.style.gridTemplateColumns =
        `repeat(${settings.columns}, minmax(0, 1fr))`;

    tiles.forEach((imageNumber, index) => {

        const tile = document.createElement("button");

        tile.type = "button";
        tile.className = "game-tile";
        tile.dataset.index = index;

        // Store the image number for matching.
        tile.dataset.image = imageNumber;

        // Create the actual dessert photograph.
        const image = document.createElement("img");

        image.className = "tile-image";
        image.src = getTileImagePath(imageNumber);
        image.alt = "Dessert tile";
        image.draggable = false;

        tile.appendChild(image);

        tile.addEventListener("click", () => {
            handleTileClick(tile);
        });

        board.appendChild(tile);

    });

    gameState.remainingPairs = settings.pairs;

    gameState.score = 0;
    gameState.combo = 0;
    gameState.highestCombo = 0;
    gameState.selectedTile = null;

    document.getElementById("game-score").textContent = "0";

    document.getElementById("game-combo").textContent = "×0";

    document.getElementById("game-difficulty-title").textContent =
        settings.name;

    console.log(
        `Generated ${settings.rows} × ${settings.columns} board`
    );

    console.log(`${settings.pairs} pairs created`);

}


/* 20. CONNECTION PATH VALIDATION */

// Check whether two tiles can be connected
// using a maximum of two turns.



function findConnectionPath(firstTile, secondTile) {

    const board = document.getElementById("game-board");
    const tiles = Array.from(board.children);

    const firstIndex = tiles.indexOf(firstTile);
    const secondIndex = tiles.indexOf(secondTile);

    if (firstIndex === -1 || secondIndex === -1) {
        return null;
    }

    if (firstIndex === secondIndex) {
        return null;
    }

    const settings = DIFFICULTIES[gameState.selectedDifficulty];

    const rows = settings.rows;
    const columns = settings.columns;

    const paddedRows = rows + 2;
    const paddedColumns = columns + 2;

    const grid = Array.from(
        { length: paddedRows },
        () => Array(paddedColumns).fill(0)
    );

    tiles.forEach((tile, index) => {

        const row = Math.floor(index / columns) + 1;
        const column = (index % columns) + 1;

        if (!tile.classList.contains("empty")) {
            grid[row][column] = 1;
        }

    });

    const startRow = Math.floor(firstIndex / columns) + 1;
    const startColumn = (firstIndex % columns) + 1;

    const endRow = Math.floor(secondIndex / columns) + 1;
    const endColumn = (secondIndex % columns) + 1;

    grid[startRow][startColumn] = 0;
    grid[endRow][endColumn] = 0;

    const directions = [
        [-1, 0],
        [0, 1],
        [1, 0],
        [0, -1]
    ];

    const queue = [{
        row: startRow,
        column: startColumn,
        direction: -1,
        turns: 0,
        path: [{ row: startRow, column: startColumn }]
    }];

    const bestTurns = Array.from(
        { length: paddedRows },
        () => Array.from(
            { length: paddedColumns },
            () => [Infinity, Infinity, Infinity, Infinity]
        )
    );

    let queueIndex = 0;

    while (queueIndex < queue.length) {

        const current = queue[queueIndex++];

        if (
            current.row === endRow &&
            current.column === endColumn
        ) {
            return current.path;
        }

        directions.forEach((direction, directionIndex) => {

            const nextRow = current.row + direction[0];
            const nextColumn = current.column + direction[1];

            if (
                nextRow < 0 ||
                nextRow >= paddedRows ||
                nextColumn < 0 ||
                nextColumn >= paddedColumns
            ) {
                return;
            }

            if (grid[nextRow][nextColumn] === 1) {
                return;
            }

            const turning =
                current.direction !== -1 &&
                current.direction !== directionIndex;

            const nextTurns =
                current.turns + (turning ? 1 : 0);

            if (nextTurns > 2) {
                return;
            }

            if (
                bestTurns[nextRow][nextColumn][directionIndex]
                <= nextTurns
            ) {
                return;
            }

            bestTurns[nextRow][nextColumn][directionIndex] =
                nextTurns;

            queue.push({
                row: nextRow,
                column: nextColumn,
                direction: directionIndex,
                turns: nextTurns,
                path: [
                    ...current.path,
                    { row: nextRow, column: nextColumn }
                ]
            });

        });

    }

    return null;
}

function drawConnectionLine(path) {

    const svg = document.getElementById("connection-svg");
    const board = document.getElementById("game-board");

    if (!svg || !board || !path) return;

    const settings = DIFFICULTIES[gameState.selectedDifficulty];

    const rows = settings.rows;
    const columns = settings.columns;

    const svgRect = svg.getBoundingClientRect();
    const boardRect = board.getBoundingClientRect();

    const svgWidth = svgRect.width;
    const svgHeight = svgRect.height;

    svg.setAttribute("width", svgWidth);
    svg.setAttribute("height", svgHeight);
    svg.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);

    const tiles = Array.from(board.children);

    if (tiles.length < rows * columns) return;

    const boardLeft = boardRect.left - svgRect.left;
    const boardTop = boardRect.top - svgRect.top;
    const boardRight = boardRect.right - svgRect.left;
    const boardBottom = boardRect.bottom - svgRect.top;

    const points = path.map(cell => {

        let x;
        let y;

        // Calculate horizontal position.
        if (cell.column === 0) {

            x = boardLeft;

        } else if (cell.column === columns + 1) {

            x = boardRight;

        } else {

            const tileIndex = cell.column - 1;
            const tileRect = tiles[tileIndex].getBoundingClientRect();

            x = tileRect.left + tileRect.width / 2 - svgRect.left;

        }

        // Calculate vertical position.
        if (cell.row === 0) {

            y = boardTop;

        } else if (cell.row === rows + 1) {

            y = boardBottom;

        } else {

            const tileIndex = (cell.row - 1) * columns;
            const tileRect = tiles[tileIndex].getBoundingClientRect();

            y = tileRect.top + tileRect.height / 2 - svgRect.top;

        }

        // Use actual tile centers for interior intersections.
        if (
            cell.row >= 1 &&
            cell.row <= rows &&
            cell.column >= 1 &&
            cell.column <= columns
        ) {

            const tileIndex =
                (cell.row - 1) * columns + (cell.column - 1);

            const tileRect = tiles[tileIndex].getBoundingClientRect();

            x = tileRect.left + tileRect.width / 2 - svgRect.left;
            y = tileRect.top + tileRect.height / 2 - svgRect.top;

        }

        return `${x},${y}`;

    });

    svg.innerHTML = "";

    const line = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "polyline"
    );

    line.setAttribute("points", points.join(" "));
    line.classList.add("connection-line");

    svg.appendChild(line);

}

/* Check whether two tiles can connect. */

function canConnectTiles(firstTile, secondTile) {

    return findConnectionPath(firstTile, secondTile) !== null;

}


/* 22. AUTOMATIC DEADLOCK DETECTION */

function hasAnyValidMove() {

    const board = document.getElementById("game-board");

    const tiles = Array.from(board.children).filter(
        tile => !tile.classList.contains("empty")
    );

    // Group occupied tiles by photograph ID.
    const imageGroups = new Map();

    tiles.forEach(tile => {

        const imageNumber = tile.dataset.image;

        if (!imageGroups.has(imageNumber)) {
            imageGroups.set(imageNumber, []);
        }

        imageGroups.get(imageNumber).push(tile);

    });

    // Only check tiles with identical photographs.
    for (const matchingTiles of imageGroups.values()) {

        for (let i = 0; i < matchingTiles.length; i++) {

            for (let j = i + 1; j < matchingTiles.length; j++) {

                if (
                    canConnectTiles(
                        matchingTiles[i],
                        matchingTiles[j]
                    )
                ) {
                    return true;
                }

            }

        }

    }

    return false;
}


/* 23. AUTOMATIC BOARD SHUFFLE */


function shuffleRemainingTiles() {

    const board = document.getElementById("game-board");

    const occupiedTiles = Array.from(board.children).filter(
        tile => !tile.classList.contains("empty")
    );

    if (occupiedTiles.length < 2) {
        return;
    }

    const imageNumbers = occupiedTiles.map(
        tile => Number(tile.dataset.image)
    );

    let attempts = 0;
    const maxAttempts = 1000;

    do {

        const shuffledImages = [...imageNumbers];

        // Shuffle remaining image numbers.
        for (let i = shuffledImages.length - 1; i > 0; i--) {

            const randomIndex = Math.floor(
                Math.random() * (i + 1)
            );

            [shuffledImages[i], shuffledImages[randomIndex]] =
                [shuffledImages[randomIndex], shuffledImages[i]];

        }

        // Update the photographs in occupied positions.
        occupiedTiles.forEach((tile, index) => {

            const imageNumber = shuffledImages[index];

            tile.dataset.image = imageNumber;

            const image = tile.querySelector(".tile-image");

            if (image) {
                image.src = getTileImagePath(imageNumber);
            }

        });

        attempts++;

    } while (
        !hasAnyValidMove() &&
        attempts < maxAttempts
    );

    gameState.selectedTile = null;

    console.log("Board rearranged!");
    console.log("Remaining pairs:", gameState.remainingPairs);

    showBoardNotification("Board rearranged!");

}


/* 24. BOARD NOTIFICATION */

function showBoardNotification(message) {

    const board = document.getElementById("game-board");

    let notification = document.getElementById(
        "board-notification"
    );

    if (!notification) {

        notification = document.createElement("div");

        notification.id = "board-notification";
        notification.className = "board-notification";

        board.parentElement.appendChild(notification);

    }

    notification.textContent = message;

    notification.classList.remove("hidden");

    clearTimeout(notification.hideTimeout);

    notification.hideTimeout = setTimeout(() => {

        notification.classList.add("hidden");

    }, 2000);

}

/* ========================================
   COMBO SYSTEM
   ======================================== */

// Start or restart the combo countdown.
function startComboTimer() {

    clearTimeout(comboResetTimeout);

    comboTimerStartedAt = Date.now();

    comboResetTimeout = setTimeout(() => {

        comboTimeRemaining = 0;
        comboTimerStartedAt = null;

        resetCombo();

    }, comboTimeRemaining);

}


function updateFeverCountdown() {

    const countdown = document.getElementById("fever-countdown");
    const countdownValue = document.getElementById("fever-countdown-value");

    if (!countdown || !countdownValue) {
        return;
    }

    const elapsed = feverTimerStartedAt
        ? Date.now() - feverTimerStartedAt
        : 0;

    const remaining = Math.max(
        0,
        feverTimeRemaining - elapsed
    );

    const seconds = Math.ceil(remaining / 1000);

    countdownValue.textContent = seconds;

    countdown.classList.toggle("urgent", seconds <= 3);

}



function activateFever() {

    if (feverActive) {
        return;
    }

    feverActive = true;

    feverTimeRemaining = GAME_CONFIG.feverDuration;

    const frame = document.querySelector(".game-board-frame");
    const announcement = document.getElementById("fever-announcement");
    const countdown = document.getElementById("fever-countdown");

    if (frame) {
        frame.classList.add("fever-active");
    }

    if (announcement) {

        announcement.classList.remove("hidden");

        clearTimeout(feverAnnouncementTimeout);

        feverAnnouncementTimeout = setTimeout(() => {
            announcement.classList.add("hidden");
        }, 2500);

    }

    if (countdown) {
        countdown.classList.remove("hidden");
    }

    updateFeverCountdown();

    startFeverTimer();

    console.log("MIDNIGHT PATISSERIE FEVER ACTIVATED!");

}


function startFeverTimer() {

    clearTimeout(feverTimeout);
    clearInterval(feverDisplayInterval);

    feverTimerStartedAt = Date.now();

    updateFeverCountdown();

    feverDisplayInterval = setInterval(() => {

        updateFeverCountdown();

    }, 250);

    feverTimeout = setTimeout(() => {

        endFever();

    }, feverTimeRemaining);

}


function pauseFeverTimer() {

    if (feverTimeout) {

        clearTimeout(feverTimeout);

        clearInterval(feverDisplayInterval);
        feverDisplayInterval = null;

        feverTimeout = null;

        const elapsed = Date.now() - feverTimerStartedAt;

        feverTimeRemaining = Math.max(
            0,
            feverTimeRemaining - elapsed
        );

        feverTimerStartedAt = null;

      

    }



}


function resumeFeverTimer() {

    if (feverActive && feverTimeRemaining > 0) {

        startFeverTimer();

    }

}

function endFever() {

    clearTimeout(feverTimeout);
    clearInterval(feverDisplayInterval);
    clearTimeout(feverAnnouncementTimeout);

    feverTimeout = null;
    feverDisplayInterval = null;
    feverAnnouncementTimeout = null;

    feverTimeRemaining = 0;
    feverTimerStartedAt = null;
    feverActive = false;

    const frame = document.querySelector(".game-board-frame");
    const announcement = document.getElementById("fever-announcement");
    const countdown = document.getElementById("fever-countdown");

    if (frame) {
        frame.classList.remove("fever-active");
    }

    if (announcement) {
        announcement.classList.add("hidden");
    }

    if (countdown) {
        countdown.classList.add("hidden");
        countdown.classList.remove("urgent");
    }

    console.log("Patisserie Fever ended!");

    // Return to the normal combo timer.
    if (gameState.combo > 0) {

        comboTimeRemaining = GAME_CONFIG.comboDuration;

        startComboTimer();

    }

}

function clearFeverState() {

    clearTimeout(feverTimeout);
    clearInterval(feverDisplayInterval);
    clearTimeout(feverAnnouncementTimeout);

    feverTimeout = null;
    feverDisplayInterval = null;
    feverAnnouncementTimeout = null;

    feverTimeRemaining = 0;
    feverTimerStartedAt = null;
    feverActive = false;

    const frame = document.querySelector(".game-board-frame");
    const announcement = document.getElementById("fever-announcement");
    const countdown = document.getElementById("fever-countdown");

    if (frame) {
        frame.classList.remove("fever-active");
    }

    if (announcement) {
        announcement.classList.add("hidden");
    }

    if (countdown) {
        countdown.classList.add("hidden");
        countdown.classList.remove("urgent");
    }

}

// Pause the combo countdown.
function pauseComboTimer() {

    if (comboResetTimeout) {

        clearTimeout(comboResetTimeout);

        comboResetTimeout = null;

        const elapsed = Date.now() - comboTimerStartedAt;

        comboTimeRemaining = Math.max(
            0,
            comboTimeRemaining - elapsed
        );

        comboTimerStartedAt = null;

    }

}


// Resume the combo countdown.
function resumeComboTimer() {

    if (gameState.combo > 0 && comboTimeRemaining > 0) {

        startComboTimer();

    }

}


// Reset the combo.
function resetCombo() {

    clearTimeout(comboResetTimeout);

    comboResetTimeout = null;
    comboTimeRemaining = 0;
    comboTimerStartedAt = null;

    gameState.combo = 0;

    document.getElementById("game-combo").textContent = "×0";

    console.log("Combo reset!");

}


// Increase the combo.

function increaseCombo() {

    clearTimeout(comboResetTimeout);

    gameState.combo++;

    if (gameState.combo > gameState.highestCombo) {
        gameState.highestCombo = gameState.combo;
    }

    // Activate Fever when the combo reaches ×15.
    if (
        gameState.combo >= GAME_CONFIG.feverComboThreshold &&
        !feverActive
    ) {

        activateFever();

    }

    document.getElementById("game-combo").textContent =
        `×${gameState.combo}`;

    showComboNotification();

    console.log("Current combo:", gameState.combo);
    console.log("Highest combo:", gameState.highestCombo);

    // Use the longer combo timer during Fever.
    comboTimeRemaining = feverActive
        ? GAME_CONFIG.feverComboDuration
        : GAME_CONFIG.comboDuration;

    startComboTimer();

}


function calculateSpeedBonus() {

    const currentTime = Date.now();

    if (lastMatchTime === null) {
        lastMatchTime = currentTime;
        return 0;
    }

    const timeBetweenMatches =
        (currentTime - lastMatchTime) / 1000;

    lastMatchTime = currentTime;

    if (timeBetweenMatches < 1) {
        return 50;
    }

    if (timeBetweenMatches < 2) {
        return 30;
    }

    if (timeBetweenMatches <= 3) {
        return 10;
    }

    return 0;
}

function calculateComboBonus() {

    if (gameState.combo <= 1) {
        return 0;
    }

    if (gameState.combo === 2) {
        return 50;
    }

    if (gameState.combo === 3) {
        return 100;
    }

    if (gameState.combo === 4) {
        return 150;
    }

    if (gameState.combo === 5) {
        return 200;
    }

    return 250;
}

function showComboNotification() {

    const notification = document.getElementById(
        "combo-notification"
    );

    if (!notification) return;

    if (gameState.combo < 2) {
        notification.classList.add("hidden");
        return;
    }

    notification.textContent =
        `COMBO ×${gameState.combo}`;

    // Remove previous animation classes.
    notification.classList.remove(
        "combo-level-1",
        "combo-level-2",
        "combo-level-3",
        "combo-level-4"
    );

    // Choose the animation level.
    let celebrationClass;

    if (gameState.combo <= 4) {
        celebrationClass = "combo-level-1";
    } else if (gameState.combo <= 9) {
        celebrationClass = "combo-level-2";
    } else if (gameState.combo <= 14) {
        celebrationClass = "combo-level-3";
    } else {
        celebrationClass = "combo-level-4";
    }

    notification.classList.remove("hidden");

    // Restart the animation without forcing synchronous layout.
    requestAnimationFrame(() => {
        notification.classList.add(celebrationClass);
    });

    clearTimeout(notification.hideTimeout);

    notification.hideTimeout = setTimeout(() => {
        notification.classList.add("hidden");
    }, 1200);

}

function showScoreNotification(base, speed, combo) {

    const notification = document.getElementById(
        "score-notification"
    );

    notification.innerHTML = "";

    const messages = [
        `+${base} BASE`,
        speed > 0 ? `+${speed} SPEED BONUS` : null,
        combo > 0 ? `+${combo} COMBO BONUS` : null
    ];

    messages.forEach((message) => {

        if (!message) return;

        const line = document.createElement("span");

        line.textContent = message;

        notification.appendChild(line);

    });

}

/* 21. REMOVE MATCHED TILES */


function removeMatchedTiles(firstTile, secondTile) {

    // Prevent additional selections during the animation.
    gameState.isAnimating = true;

    // Remove selection styling.
    firstTile.classList.remove("selected");
    secondTile.classList.remove("selected");

    // Disable interaction.
    firstTile.disabled = true;
    secondTile.disabled = true;

    // Play the golden disappearance animation.
    firstTile.classList.add("matched");
    secondTile.classList.add("matched");

    // Clear current selection.
    gameState.selectedTile = null;

    // Wait for the animation to finish.
    setTimeout(() => {

        // Mark both positions as empty.
        firstTile.classList.add("empty");
        secondTile.classList.add("empty");

        // Remove stored image identifiers.
        firstTile.dataset.image = "";
        secondTile.dataset.image = "";

        // Remove their contents.
        firstTile.innerHTML = "";
        secondTile.innerHTML = "";

        // Update remaining pairs.
        gameState.remainingPairs--;

        // Increase combo after a successful match.
        increaseCombo();


        const feverMultiplier = feverActive
            ? GAME_CONFIG.feverBonusMultiplier
            : 1;

        const speedBonus =
            calculateSpeedBonus() * feverMultiplier;

        const comboBonus =
            calculateComboBonus() * feverMultiplier;

        const matchScore =
            GAME_CONFIG.baseMatchScore +
            speedBonus +
            comboBonus;

        console.log("Fever active:", feverActive);
        console.log("Fever multiplier:", feverMultiplier);


        gameState.score += matchScore;

        document.getElementById("game-score").textContent =
            gameState.score;

        // Display individual score components.
        showScoreNotification(
            GAME_CONFIG.baseMatchScore,
            speedBonus,
            comboBonus
        );

        console.log("Base score:", GAME_CONFIG.baseMatchScore);
        console.log("Speed bonus:", speedBonus);
        console.log("Combo bonus:", comboBonus);
        console.log("Match score:", matchScore);
        console.log("Total score:", gameState.score);

        console.log("Pair removed!");
        console.log("Remaining pairs:", gameState.remainingPairs);
        console.log("Current score:", gameState.score);


        // Allow tile selection again.
        gameState.isAnimating = false;

        // Check whether all pairs have been matched.
        if (gameState.remainingPairs === 0) {

            // Stop the game timer.
            clearInterval(gameTimerInterval);

            gameState.isPlaying = false;

            // Stop the combo countdown without resetting the combo.
            clearTimeout(comboResetTimeout);
            comboResetTimeout = null;

            console.log("All pairs completed! Victory!");

            clearFeverState();

            showVictoryScreen();

            return;
        }

        // Check for deadlock and rearrange the board if necessary.
        if (!hasAnyValidMove()) {
            shuffleRemainingTiles();
        }


    }, 350);

}


/* 19. TILE SELECTION */

function handleTileClick(tile) {

    if (
        !gameState.isPlaying ||
        gameState.isPaused ||
        gameState.isAnimating
    ) {
        return;
    }

    // Clicking an already selected tile deselects it.
    if (gameState.selectedTile === tile) {
        tile.classList.remove("selected");
        gameState.selectedTile = null;
        return;
    }

    // Select the first tile.
    if (!gameState.selectedTile) {
        gameState.selectedTile = tile;
        tile.classList.add("selected");
        return;
    }

    // Select the second tile.
    const firstTile = gameState.selectedTile;

    firstTile.classList.remove("selected");

    gameState.selectedTile = tile;
    tile.classList.add("selected");

    // Check matching photographs.
    if (firstTile.dataset.image === tile.dataset.image) {

        // Calculate the connection path only once.
        const path = findConnectionPath(firstTile, tile);

        if (path) {

            console.log("Valid match! Tiles can be connected.");

            drawConnectionLine(path);

            setTimeout(() => {

                document.getElementById("connection-svg").innerHTML = "";

                removeMatchedTiles(firstTile, tile);

            }, 350);

        } else {

            console.log("Match blocked! No valid connecting path.");
            resetCombo();

        }

    } else {

        console.log("Different tiles selected.");
        resetCombo();

    }
}

/* 19. START GAME SCREEN */

function startGameScreen() {

    document.getElementById("difficulty-screen").classList.add("hidden");

    document.getElementById("game-screen").classList.remove("hidden");

    gameState.currentPage = "game";

    gameState.isPlaying = false;
    gameState.isPaused = false;

    gameState.statisticsCounted = false;
    gameState.statisticsRecorded = false;    

    const settings = DIFFICULTIES[gameState.selectedDifficulty];

    gameState.remainingTime = settings.timeLimit;

    clearFeverState();

    generateGameBoard();

    updateTimerDisplay();

    startCountdown();

}

/* ========================================
   COUNTDOWN AND GAME TIMER
   ======================================== */


/* 20. TIMER VARIABLES */

let gameTimerInterval = null;

let comboResetTimeout = null;
let comboTimeRemaining = 0;
let comboTimerStartedAt = null;

let lastMatchTime = null;

// PATISSERIE FEVER STATE
let feverTimeout = null;
let feverTimeRemaining = 0;
let feverTimerStartedAt = null;
let feverActive = false;
let feverDisplayInterval = null;
let feverAnnouncementTimeout = null;

/* 21. FORMAT TIMER */

function formatTime(seconds) {

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;

}


/* 22. UPDATE TIMER DISPLAY */

function updateTimerDisplay() {

    const timerDisplay = document.getElementById("game-timer");

    const progressBar = document.getElementById("game-timer-progress");

    timerDisplay.textContent = formatTime(gameState.remainingTime);

    const settings = DIFFICULTIES[gameState.selectedDifficulty];

    const percentage = (
        gameState.remainingTime / settings.timeLimit
    ) * 100;

    progressBar.style.width = `${percentage}%`;

}


/* 23. START GAME TIMER */

function startGameTimer() {

    clearInterval(gameTimerInterval);

    recordGameStarted();

    gameState.elapsedTime = 0;

    gameState.isPlaying = true;

    gameTimerInterval = setInterval(() => {

        if (!gameState.isPlaying || gameState.isPaused) {
            return;
        }

        gameState.elapsedTime++;

        gameState.remainingTime--;

        updateTimerDisplay();

        if (gameState.remainingTime <= 0) {

            gameState.remainingTime = 0;

            updateTimerDisplay();

            clearInterval(gameTimerInterval);

            gameState.isPlaying = false;

            console.log("Time is up!");

            showGameOverScreen();

        }

    }, 1000);

}


// ========================================
// PRIVACY PAUSE MODE
// ========================================


function pauseGame() {

    if (!gameState.isPlaying || gameState.isPaused) {
        return;
    }

    gameState.isPaused = true;

    pauseComboTimer();
    pauseFeverTimer();

    document.getElementById("pause-overlay").classList.remove("hidden");

    console.log("Game paused.");

}


function resumeGame() {

    if (!gameState.isPaused) {
        return;
    }

    gameState.isPaused = false;

    resumeComboTimer();
    resumeFeverTimer();

    document.getElementById("pause-overlay").classList.add("hidden");

    console.log("Game resumed.");

}


// Initialize pause and resume buttons.
function initializePauseMode() {

    document.getElementById("pause-btn").addEventListener(
        "click",
        pauseGame
    );

    document.getElementById("resume-btn").addEventListener(
        "click",
        resumeGame
    );

}


/* 24. COUNTDOWN SEQUENCE */

let countdownInterval = null;

function startCountdown() {

    const overlay = document.getElementById("countdown-overlay");
    const countdownNumber = document.getElementById("countdown-number");

    // Clear any previous countdown.
    clearInterval(countdownInterval);

    const countdownSequence = ["3", "2", "1", "GO!"];

    let currentStep = 0;

    overlay.classList.remove("hidden");

    countdownNumber.textContent = countdownSequence[currentStep];

    countdownInterval = setInterval(() => {

        currentStep++;

        if (currentStep < countdownSequence.length) {

            countdownNumber.textContent = countdownSequence[currentStep];

        } else {

            clearInterval(countdownInterval);
            countdownInterval = null;

            overlay.classList.add("hidden");

            startGameTimer();

        }

    }, 1000);

}

/* 13. STARTUP */

document.addEventListener("DOMContentLoaded", () => {
    initializeGame();
});
