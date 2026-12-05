const ws = new WebSocket('ws://localhost:8080');

function extractFEN() {
    const board = document.querySelector('chess-board');
    if (board && board.getAttribute('data-fen')) {
        return board.getAttribute('data-fen');
    }
    if (window.chesscom && window.chesscom.game && window.chesscom.game.getFEN) {
        return window.chesscom.game.getFEN();
    }
    return null;
}

setInterval(() => {
    const fen = extractFEN();
    if (fen && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ fen: fen }));
    }
}, 1000);