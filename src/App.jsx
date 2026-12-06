import { useMemo, useState } from "react";
import { Chess } from "chess.js";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];

const symbols = {
  w: {
    k: "♔",
    q: "♕",
    r: "♖",
    b: "♗",
    n: "♘",
    p: "♙"
  },
  b: {
    k: "♚",
    q: "♛",
    r: "♜",
    b: "♝",
    n: "♞",
    p: "♟"
  }
};

const pieceNames = {
  k: "Vua",
  q: "Hậu",
  r: "Xe",
  b: "Tượng",
  n: "Mã",
  p: "Tốt"
};

function playTone(frequency, duration = 0.08) {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    const audio = new AudioContextClass();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audio.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch (error) {
    console.log(error);
  }
}

export default function App() {
  const game = useMemo(() => new Chess(), []);
  const [fen, setFen] = useState(game.fen());
  const [selected, setSelected] = useState(null);
  const [lastMove, setLastMove] = useState(null);

  const board = useMemo(() => game.board(), [fen]);
  const history = game.history();

  const legalMoves = useMemo(() => {
    if (!selected) return [];
    return game.moves({ square: selected, verbose: true });
  }, [selected, fen]);

  const targetSquares = new Set(legalMoves.map((move) => move.to));

  function handleSquare(square) {
    if (selected === square) {
      setSelected(null);
      return;
    }

    const move = legalMoves.find((item) => item.to === square);

    if (move) {
      game.move({
        from: move.from,
        to: move.to,
        promotion: "q"
      });

      if (move.captured) playTone(180, 0.14);
      else playTone(520, 0.07);

      if (game.inCheck()) playTone(880, 0.16);

      setLastMove(move);
      setFen(game.fen());
      setSelected(null);
      return;
    }

    const piece = game.get(square);

    if (piece && piece.color === game.turn()) {
      setSelected(square);
      playTone(680, 0.04);
    } else {
      setSelected(null);
    }
  }

  function undoMove() {
    if (game.undo()) {
      setLastMove(null);
      setSelected(null);
      setFen(game.fen());
      playTone(320, 0.05);
    }
  }

  function newGame() {
    game.reset();
    setLastMove(null);
    setSelected(null);
    setFen(game.fen());
    playTone(700, 0.1);
  }

  const whiteActive = game.turn() === "w";
  const blackActive = game.turn() === "b";

  return (
    <div className="app">
      <div className="glow glow-one" />
      <div className="glow glow-two" />

      <header className="header">
        <div className="logo">
          <span className="logo-icon">♞</span>
          <span>Chess <b>Neon</b></span>
        </div>

        <div className="header-actions">
          <button className="ghost" onClick={undoMove}>
            ↩ Undo
          </button>

          <button className="primary" onClick={newGame}>
            New
          </button>
        </div>
      </header>

      <main className="main">
        <div className={`player-card black ${blackActive ? "active" : ""}`}>
          <div className="avatar black-avatar">♚</div>
          <div>
            <div className="player-name">Black</div>
            <div className="player-status">
              {blackActive ? "Đang đi" : "Chờ lượt"}
            </div>
          </div>
        </div>

        <div className="board-shell">
          <div className="board">
            {board.map((row, y) => (
              <div className="row" key={y}>
                {row.map((piece, x) => {
                  const square = files[x] + ranks[y];
                  const dark = (x + y) % 2 === 1;

                  const isTarget = targetSquares.has(square);
                  const isSelected = selected === square;
                  const isLast =
                    lastMove &&
                    (lastMove.from === square || lastMove.to === square);

                  let className = "square";

                  if (dark) className += " dark";
                  if (isTarget) className += " target";
                  if (isSelected) className += " selected";
                  if (isLast) className += " last";

                  return (
                    <button
                      key={square}
                      className={className}
                      onClick={() => handleSquare(square)}
                    >
                      {piece ? (
                        <span
                          className={`piece ${piece.color}`}
                          title={pieceNames[piece.type]}
                        >
                          {symbols[piece.color][piece.type]}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className={`player-card white ${whiteActive ? "active" : ""}`}>
          <div className="avatar white-avatar">♔</div>
          <div>
            <div className="player-name">White</div>
            <div className="player-status">
              {whiteActive ? "Đang đi" : "Chờ lượt"}
            </div>
          </div>
        </div>

        <div className="info-panel">
          <div className="info-title">Trạng thái</div>

          <div className="status-text">
            {game.isGameOver()
              ? "Kết thúc ván cờ"
              : game.inCheck()
                ? "Chiếu tướng!"
                : "Chọn quân để xem nước đi"}
          </div>

          <div className="info-title">Nước đi</div>

          <div className="move-list">
            {history.length === 0 ? (
              <span className="empty">Chưa có nước đi</span>
            ) : (
              history.slice(-14).join("  •  ")
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
