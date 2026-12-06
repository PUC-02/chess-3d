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

const names = {
  k: "Vua",
  q: "Hậu",
  r: "Xe",
  b: "Tượng",
  n: "Mã",
  p: "Tốt"
};

function beep(freq, time = 0.08) {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    const audio = new AudioContextClass();
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.value = 0.12;

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start();
    osc.stop(audio.currentTime + time);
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

  const legalMoves = useMemo(() => {
    if (!selected) return [];
    return game.moves({ square: selected, verbose: true });
  }, [selected, fen]);

  function clickSquare(square) {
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

      if (move.captured) beep(220);
      else beep(520);

      if (game.inCheck()) beep(880);

      setLastMove(move);
      setFen(game.fen());
      setSelected(null);
      return;
    }

    const piece = game.get(square);

    if (piece && piece.color === game.turn()) {
      setSelected(square);
      beep(660, 0.04);
    } else {
      setSelected(null);
    }
  }

  function undo() {
    if (game.undo()) {
      setLastMove(null);
      setSelected(null);
      setFen(game.fen());
      beep(330, 0.05);
    }
  }

  const targets = new Set(legalMoves.map((move) => move.to));

  return (
    <div className="app">
      <div className="top">
        <div className="turn">
          {game.turn() === "w" ? "Lượt Trắng" : "Lượt Đen"}
          {game.inCheck() ? " • Chiếu" : ""}
        </div>

        <button onClick={undo}>Undo</button>
      </div>

      <div className="board">
        {board.map((row, y) => (
          <div className="row" key={y}>
            {row.map((piece, x) => {
              const square = files[x] + ranks[y];
              const dark = (x + y) % 2 === 1;

              const isTarget = targets.has(square);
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
                  onClick={() => clickSquare(square)}
                >
                  {piece ? (
                    <span
                      className={`piece ${piece.color}`}
                      title={names[piece.type]}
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

      <div className="bottom">
        <span>
          {game.isGameOver()
            ? "Kết thúc ván cờ"
            : "Tap quân → tap ô xanh để đi"}
        </span>
      </div>
    </div>
  );
}
