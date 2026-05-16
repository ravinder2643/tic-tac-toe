from flask import Flask, render_template, request, jsonify
import math

app = Flask(__name__)

# Winning combinations
WINNING_COMBOS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], # rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], # cols
    [0, 4, 8], [2, 4, 6]             # diagonals
]

def check_winner(board):
    for combo in WINNING_COMBOS:
        if board[combo[0]] and board[combo[0]] == board[combo[1]] == board[combo[2]]:
            return board[combo[0]], combo
    if "" not in board:
        return "Tie", None
    return None, None

def minimax(board, depth, is_maximizing, ai_player, human_player):
    winner, _ = check_winner(board)
    if winner == ai_player:
        return 10 - depth
    elif winner == human_player:
        return depth - 10
    elif winner == "Tie":
        return 0

    if is_maximizing:
        best_score = -math.inf
        for i in range(9):
            if board[i] == "":
                board[i] = ai_player
                score = minimax(board, depth + 1, False, ai_player, human_player)
                board[i] = ""
                best_score = max(score, best_score)
        return best_score
    else:
        best_score = math.inf
        for i in range(9):
            if board[i] == "":
                board[i] = human_player
                score = minimax(board, depth + 1, True, ai_player, human_player)
                board[i] = ""
                best_score = min(score, best_score)
        return best_score

def get_best_move(board, ai_player, human_player):
    best_score = -math.inf
    best_move = -1
    for i in range(9):
        if board[i] == "":
            board[i] = ai_player
            # Use Minimax to find the best move
            score = minimax(board, 0, False, ai_player, human_player)
            board[i] = ""
            if score > best_score:
                best_score = score
                best_move = i
    return best_move

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/move", methods=["POST"])
def make_move():
    data = request.get_json()
    board = data.get("board")
    human_player = data.get("human_player", "X")
    ai_player = data.get("ai_player", "O")

    winner, combo = check_winner(board)
    if winner:
        return jsonify({"move": None, "winner": winner, "combo": combo})

    best_move = get_best_move(board, ai_player, human_player)
    
    if best_move != -1:
        board[best_move] = ai_player

    winner, combo = check_winner(board)
    
    return jsonify({
        "move": best_move,
        "winner": winner,
        "combo": combo
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)
