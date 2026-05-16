document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const setupSection = document.getElementById('setupSection');
    const gameSection = document.getElementById('gameSection');
    const playerNameInput = document.getElementById('playerName');
    const startGameBtn = document.getElementById('startGameBtn');
    
    const displayPlayerName = document.getElementById('displayPlayerName');
    const playerScoreEl = document.getElementById('playerScore');
    const aiScoreEl = document.getElementById('aiScore');
    const streakCountEl = document.getElementById('streakCount');
    const statusMessage = document.getElementById('statusMessage');
    const boardEl = document.getElementById('board');
    const cells = document.querySelectorAll('.cell');
    const restartBtn = document.getElementById('restartBtn');
    
    // Modal Elements
    const gameOverModal = document.getElementById('gameOverModal');
    const modalResultText = document.getElementById('modalResultText');
    const retryBtn = document.getElementById('retryBtn');

    // Game State
    let board = ["", "", "", "", "", "", "", "", ""];
    let isPlayerTurn = true;
    let gameActive = false;
    let scores = { player: 0, ai: 0 };
    let streak = 0;
    const humanPlayer = "X";
    const aiPlayer = "O";

    // Setup
    startGameBtn.addEventListener('click', () => {
        const name = playerNameInput.value.trim() || "Player 1";
        displayPlayerName.textContent = name;
        setupSection.classList.add('hidden');
        gameSection.classList.remove('hidden');
        initGame();
    });

    // Initialize Game
    function initGame() {
        board = ["", "", "", "", "", "", "", "", ""];
        cells.forEach(cell => {
            cell.textContent = "";
            cell.classList.remove('x', 'o', 'win');
        });
        isPlayerTurn = true;
        gameActive = true;
        updateStatus("Your turn!");
        boardEl.classList.remove('disabled');
    }

    // Cell Click
    cells.forEach(cell => {
        cell.addEventListener('click', () => handleCellClick(cell));
    });

    restartBtn.addEventListener('click', initGame);

    retryBtn.addEventListener('click', () => {
        gameOverModal.classList.add('hidden');
        initGame();
    });

    async function handleCellClick(cell) {
        const index = cell.getAttribute('data-index');

        if (board[index] !== "" || !isPlayerTurn || !gameActive) {
            return;
        }

        // Make Player Move
        makeMove(index, humanPlayer);

        if (!gameActive) return;

        // AI's Turn
        isPlayerTurn = false;
        updateStatus("AI is thinking...");
        boardEl.classList.add('disabled');

        try {
            const response = await fetch('/api/move', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    board: board,
                    human_player: humanPlayer,
                    ai_player: aiPlayer
                })
            });

            const data = await response.json();

            if (data.move !== null && data.move !== undefined) {
                // Simulate thinking time for better UX
                setTimeout(() => {
                    makeMove(data.move, aiPlayer);
                    if (gameActive) {
                        isPlayerTurn = true;
                        updateStatus("Your turn!");
                        boardEl.classList.remove('disabled');
                    }
                }, 500);
            } else if (data.winner) {
                handleWinner(data.winner, data.combo);
            }
            
        } catch (error) {
            console.error("Error fetching AI move:", error);
            updateStatus("Error connecting to server.");
            isPlayerTurn = true;
            boardEl.classList.remove('disabled');
        }
    }

    function makeMove(index, player) {
        board[index] = player;
        cells[index].textContent = player;
        cells[index].classList.add(player.toLowerCase());
        
        checkLocalWinner();
    }

    function checkLocalWinner() {
        const WINNING_COMBOS = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];

        let winner = null;
        let combo = null;

        for (let c of WINNING_COMBOS) {
            if (board[c[0]] && board[c[0]] === board[c[1]] && board[c[0]] === board[c[2]]) {
                winner = board[c[0]];
                combo = c;
                break;
            }
        }

        if (!winner && !board.includes("")) {
            winner = "Tie";
        }

        if (winner) {
            handleWinner(winner, combo);
        }
    }

    function handleWinner(winner, combo) {
        gameActive = false;
        boardEl.classList.add('disabled');

        let resultMsg = "";

        if (winner === "Tie") {
            updateStatus("It's a Draw!", "#e0e0e0");
            streak = 0;
            resultMsg = "It's a Draw!";
            modalResultText.style.background = "linear-gradient(to right, #e0e0e0, #ffffff)";
        } else if (winner === humanPlayer) {
            updateStatus("You Win!", "var(--x-color)");
            scores.player++;
            streak++;
            playerScoreEl.textContent = scores.player;
            highlightCombo(combo);
            triggerConfetti();
            resultMsg = "You Win!";
            modalResultText.style.background = "linear-gradient(to right, var(--x-color), #ff80bf)";
        } else {
            updateStatus("AI Wins!", "var(--o-color)");
            scores.ai++;
            streak = 0;
            aiScoreEl.textContent = scores.ai;
            highlightCombo(combo);
            resultMsg = "AI Wins!";
            modalResultText.style.background = "linear-gradient(to right, var(--o-color), #80dfff)";
        }

        streakCountEl.textContent = streak;
        modalResultText.textContent = resultMsg;
        modalResultText.style.webkitBackgroundClip = "text";
        modalResultText.style.webkitTextFillColor = "transparent";
        
        setTimeout(() => {
            gameOverModal.classList.remove('hidden');
        }, 1200); // Wait a bit before showing the modal to let the user see the board
    }

    function highlightCombo(combo) {
        if (!combo) return;
        combo.forEach(index => {
            cells[index].classList.add('win');
        });
    }

    function updateStatus(msg, color = "var(--text-color)") {
        statusMessage.textContent = msg;
        statusMessage.style.color = color;
    }

    function triggerConfetti() {
        statusMessage.style.transform = 'scale(1.2)';
        setTimeout(() => {
            statusMessage.style.transform = 'scale(1)';
        }, 300);
    }
});
