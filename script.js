document.addEventListener('DOMContentLoaded', () => {
    // Game State
    const GRID_SIZE = 5;
    let currentPos = { x: 0, y: 0 };
    let score = 0;
    let moveCount = 0;
    let pathHistory = [];
    let visitedEdges = new Set();
    let isGameOver = false;

    // DOM Elements
    const gridEl = document.getElementById('grid');
    const characterEl = document.getElementById('character');
    const scoreEl = document.getElementById('current-score');
    const moveCountEl = document.getElementById('move-count');
    const startScoreInput = document.getElementById('start-score');
    const resetBtn = document.getElementById('reset-btn');
    const pathSvg = document.getElementById('path-svg');
    const modal = document.getElementById('message-modal');
    const modalCloseBtn = document.getElementById('modal-close');
    const finalScoreEl = document.getElementById('final-score');
    const pathLogEl = document.getElementById('path-log');
    const copyPathBtn = document.getElementById('copy-path-btn');

    // Constants for styling
    const CELL_SIZE = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cell-size')) || 60;
    const GRID_GAP = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--grid-gap')) || 10;

    // Initialize Grid
    function initGrid() {
        gridEl.innerHTML = ''; // Clear existing
        gridEl.appendChild(pathSvg); // Re-append SVG
        gridEl.appendChild(characterEl); // Re-append Character

        for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
                const cell = document.createElement('div');
                cell.classList.add('cell');
                cell.dataset.x = x;
                cell.dataset.y = y;

                if (x === 2 && y === 0) cell.classList.add('start');
                if (x === GRID_SIZE - 1 && y === GRID_SIZE - 1) cell.classList.add('end');

                gridEl.appendChild(cell);
            }
        }
    }

    // Initialize Game
    function initGame() {
        currentPos = { x: 2, y: 0 };
        startScoreInput.value = "4"; // Set default input value
        score = parseFloat(startScoreInput.value) || 4;
        moveCount = 0;
        pathHistory = [{ x: 2, y: 0 }];
        visitedEdges = new Set();
        isGameOver = false;

        updateUI();
        updateCharacterPosition();
        drawPath();
        clearPathLog();
        addLogEntry("Start", currentPos, score);
        modal.classList.add('hidden');

        // Re-render grid to update start cell class
        initGrid();
    }

    // Movement Logic
    function move(dx, dy) {
        if (isGameOver) return;

        const newX = currentPos.x + dx;
        const newY = currentPos.y + dy;

        // Check bounds
        if (newX < 0 || newX >= GRID_SIZE || newY < 0 || newY >= GRID_SIZE) {
            return; // Invalid move
        }

        // Create edge key (canonical form to treat A->B and B->A as same edge)
        const p1 = `${currentPos.x},${currentPos.y}`;
        const p2 = `${newX},${newY}`;
        const edgeKey = p1 < p2 ? `${p1}-${p2}` : `${p2}-${p1}`;

        if (visitedEdges.has(edgeKey)) {
            return; // Edge already traversed
        }

        // Apply Math Rules
        let moveName = "";
        // Right: +2, Down: *2, Left: -2, Up: /2
        if (dx === 1) { score += 2; moveName = "Right"; }
        else if (dy === 1) { score *= 2; moveName = "Down"; }
        else if (dx === -1) { score -= 2; moveName = "Left"; }
        else if (dy === -1) { score /= 2; moveName = "Up"; }

        // Update State
        visitedEdges.add(edgeKey);

        // Update State
        currentPos = { x: newX, y: newY };
        moveCount++;
        pathHistory.push({ ...currentPos });

        updateUI();
        updateCharacterPosition();
        drawPath();
        addLogEntry(moveName, currentPos, score);

        // Check Win Condition
        if (newX === GRID_SIZE - 1 && newY === GRID_SIZE - 1) {
            handleWin();
        }
    }

    function updateUI() {
        scoreEl.textContent = Number.isInteger(score) ? score : score.toFixed(2);
        moveCountEl.textContent = moveCount;
    }

    function updateCharacterPosition() {
        // Calculate pixel position
        // x * (size + gap)
        const xPos = currentPos.x * (CELL_SIZE + GRID_GAP) + 5; // +5 for centering offset defined in CSS
        const yPos = currentPos.y * (CELL_SIZE + GRID_GAP) + 5;

        characterEl.style.transform = `translate(${xPos}px, ${yPos}px)`;
    }

    function drawPath() {
        // Clear existing path
        pathSvg.innerHTML = '';

        if (pathHistory.length < 2) return;

        const points = pathHistory.map(pos => {
            const x = pos.x * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
            const y = pos.y * (CELL_SIZE + GRID_GAP) + CELL_SIZE / 2;
            return `${x},${y}`;
        }).join(' ');

        const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        polyline.setAttribute('points', points);
        polyline.setAttribute('fill', 'none');
        polyline.setAttribute('stroke', '#3b82f6');
        polyline.setAttribute('stroke-width', '4');
        polyline.setAttribute('stroke-linecap', 'round');
        polyline.setAttribute('stroke-linejoin', 'round');
        polyline.setAttribute('opacity', '0.6');

        pathSvg.appendChild(polyline);
    }

    function clearPathLog() {
        pathLogEl.innerHTML = '';
    }

    function addLogEntry(action, pos, currentScore) {
        const entry = document.createElement('div');
        entry.classList.add('log-entry');
        const scoreDisplay = Number.isInteger(currentScore) ? currentScore : currentScore.toFixed(2);
        entry.innerHTML = `
            <div><span class="step">${action}</span> to (${pos.x},${pos.y})</div>
            <div class="score">${scoreDisplay}</div>
        `;
        pathLogEl.appendChild(entry);
        pathLogEl.scrollTop = pathLogEl.scrollHeight; // Auto-scroll
    }

    function copyPathToClipboard() {
        const logEntries = Array.from(pathLogEl.children).map(el => {
            return el.innerText.replace('\n', ' | Score: ');
        }).join('\n');

        navigator.clipboard.writeText(logEntries).then(() => {
            const originalText = copyPathBtn.textContent;
            copyPathBtn.textContent = "Copied!";
            setTimeout(() => {
                copyPathBtn.textContent = originalText;
            }, 2000);
        });
    }

    function handleWin() {
        isGameOver = true;
        finalScoreEl.textContent = Number.isInteger(score) ? score : score.toFixed(2);
        setTimeout(() => {
            modal.classList.remove('hidden');
        }, 300);
    }

    // Event Listeners
    document.addEventListener('keydown', (e) => {
        switch (e.key) {
            case 'ArrowRight': move(1, 0); break;
            case 'ArrowDown': move(0, 1); break;
            case 'ArrowLeft': move(-1, 0); break;
            case 'ArrowUp': move(0, -1); break;
        }
    });

    resetBtn.addEventListener('click', initGame);
    modalCloseBtn.addEventListener('click', initGame);
    copyPathBtn.addEventListener('click', copyPathToClipboard);
    startScoreInput.addEventListener('change', () => {
        if (!isGameOver && moveCount === 0) {
            score = parseFloat(startScoreInput.value) || 0;
            updateUI();
            clearPathLog();
            addLogEntry("Start", currentPos, score);
        }
    });

    // Initial Setup
    initGrid();
    initGame();
});
