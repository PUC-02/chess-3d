import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { createRoomCode } from "./lib/room";
import { joinChessRoom } from "./lib/multiplayer";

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

function Home({ onPractice, onComputer, onFriend }) {
  return (
    <div className="home">
      <div className="home-logo">
        <span className="home-icon">♞</span>
        <h1>Chess <b>Neon</b></h1>
        <p>Chơi cờ mọi lúc, mọi nơi</p>
      </div>

      <button className="mode-card practice" onClick={onPractice}>
        <div className="mode-icon">🎯</div>
        <div>
          <h2>Luyện tập</h2>
          <p>Chơi 2 người trên cùng máy</p>
        </div>
        <span className="arrow">→</span>
      </button>

      <button className="mode-card computer" onClick={onComputer}>
        <div className="mode-icon">🤖</div>
        <div>
          <h2>Chơi với máy</h2>
          <p>Đấu AI, chọn độ khó</p>
        </div>
        <span className="arrow">→</span>
      </button>

      <button className="mode-card friend" onClick={onFriend}>
        <div className="mode-icon">👥</div>
        <div>
          <h2>Chơi với bạn</h2>
          <p>Tạo phòng hoặc nhập mã mời</p>
        </div>
        <span className="arrow">→</span>
      </button>
    </div>
  );
}

function FriendMode({ onCreate, onJoin, onBack }) {
  const [code, setCode] = useState("");

  return (
    <div className="screen">
      <button className="back" onClick={onBack}>
        ← Home
      </button>

      <h1>Chơi với bạn</h1>
      <p className="subtitle">
        Tạo phòng và gửi mã cho bạn, hoặc nhập mã để vào phòng.
      </p>

      <button className="primary big" onClick={onCreate}>
        Tạo phòng mới
      </button>

      <div className="divider">
        <span>hoặc</span>
      </div>

      <input
        className="room-input"
        value={code}
        onChange={(event) =>
          setCode(event.target.value.toUpperCase())
        }
        placeholder="Nhập mã phòng"
        maxLength={6}
      />

      <button
        className="primary big"
        disabled={code.length !== 6}
        onClick={() => onJoin(code)}
      >
        Vào phòng
      </button>
    </div>
  );
}

function WaitingRoom({ code, players, onBack }) {
  const inviteLink = `${window.location.origin}${window.location.pathname}?room=${code}`;

  function copyCode() {
    navigator.clipboard.writeText(code);
    playTone(700, 0.05);
  }

  function shareLink() {
    if (navigator.share) {
      navigator.share({
        title: "Chess Neon",
        text: `Vào phòng cờ: ${code}`,
        url: inviteLink
      });
    } else {
      navigator.clipboard.writeText(inviteLink);
    }
  }

  return (
    <div className="screen">
      <button className="back" onClick={onBack}>
        ← Home
      </button>

      <h1>Phòng của bạn</h1>

      <div className="room-code">{code}</div>

      <div className="room-actions">
        <button className="ghost" onClick={copyCode}>
          Copy mã
        </button>

        <button className="primary" onClick={shareLink}>
          Chia sẻ
        </button>
      </div>

      <div className="waiting">
        {players >= 2
          ? "Đối thủ đã vào phòng!"
          : "Đang chờ đối thủ vào phòng..."}
      </div>

      {players >= 2 ? (
        <button
          className="primary big"
          onClick={() => {
            window.location.href = inviteLink;
          }}
        >
          Bắt đầu chơi
        </button>
      ) : null}
    </div>
  );
}

function GameBoard({
  mode,
  roomCode,
  playerColor,
  onExit
}) {
  const game = useMemo(() => new Chess(), []);
  const [fen, setFen] = useState(game.fen());
  const [selected, setSelected] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const roomRef = useRef(null);

  const board = useMemo(() => game.board(), [fen]);

  const legalMoves = useMemo(() => {
    if (!selected) return [];
    return game.moves({ square: selected, verbose: true });
  }, [selected, fen]);

  useEffect(() => {
    if (mode !== "online" || !roomCode) return;

    roomRef.current = joinChessRoom(roomCode, {
      onMove(move) {
        game.move({
          from: move.from,
          to: move.to,
          promotion: move.promotion || "q"
        });

        setLastMove(move);
        setFen(game.fen());
        playTone(520, 0.07);

        if (game.inCheck()) playTone(880, 0.16);
      },
      onPlayers() {}
    });

    return () => {
      if (roomRef.current) {
        roomRef.current.leave();
      }
    };
  }, [mode, roomCode, game]);

  function canMove() {
    if (mode === "practice") return true;

    if (mode === "computer") return game.turn() === "w";

    if (mode === "online") {
      return game.turn() === playerColor;
    }

    return false;
  }

  function handleSquare(square) {
    if (!canMove()) return;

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

      const moveData = {
        from: move.from,
        to: move.to,
        promotion: "q"
      };

      if (move.captured) playTone(180, 0.14);
      else playTone(520, 0.07);

      if (game.inCheck()) playTone(880, 0.16);

      setLastMove(moveData);
      setFen(game.fen());
      setSelected(null);

      if (mode === "online" && roomRef.current) {
        roomRef.current.sendMove(moveData);
      }

      if (mode === "computer") {
        setTimeout(() => {
          const moves = game.moves({ verbose: true });

          if (moves.length > 0) {
            const randomMove =
              moves[Math.floor(Math.random() * moves.length)];

            game.move({
              from: randomMove.from,
              to: randomMove.to,
              promotion: "q"
            });

            setLastMove({
              from: randomMove.from,
              to: randomMove.to,
              promotion: "q"
            });

            setFen(game.fen());
            playTone(420, 0.07);
          }
        }, 650);
      }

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
    if (mode === "online") return;

    if (game.undo()) {
      setLastMove(null);
      setSelected(null);
      setFen(game.fen());
      playTone(320, 0.05);
    }
  }

  const targets = new Set(legalMoves.map((move) => move.to));

  return (
    <div className="app">
      <div className="glow glow-one" />
      <div className="glow glow-two" />

      <header className="header">
        <button className="back" onClick={onExit}>
          ←
        </button>

        <div className="mode-label">
          {mode === "practice"
            ? "Luyện tập"
            : mode === "computer"
              ? "Chơi với máy"
              : `Phòng ${roomCode}`}
        </div>

        <button className="ghost" onClick={undoMove}>
          ↩
        </button>
      </header>

      <main className="main">
        <div
          className={`player-card black ${
            game.turn() === "b" ? "active" : ""
          }`}
        >
          <div className="avatar black-avatar">♚</div>
          <div>
            <div className="player-name">Black</div>
            <div className="player-status">
              {game.turn() === "b" ? "Đang đi" : "Chờ lượt"}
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

                  const isTarget = targets.has(square);
                  const isSelected = selected === square;
                  const isLast =
                    lastMove &&
                    (lastMove.from === square ||
                      lastMove.to === square);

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

        <div
          className={`player-card white ${
            game.turn() === "w" ? "active" : ""
          }`}
        >
          <div className="avatar white-avatar">♔</div>
          <div>
            <div className="player-name">White</div>
            <div className="player-status">
              {game.turn() === "w" ? "Đang đi" : "Chờ lượt"}
            </div>
          </div>
        </div>

        <div className="info-panel">
          <div className="status-text">
            {game.isGameOver()
              ? "Kết thúc ván cờ"
              : game.inCheck()
                ? "Chiếu tướng!"
                : mode === "online"
                  ? `Bạn cầm quân ${
                      playerColor === "w" ? "Trắng" : "Đen"
                    }`
                  : "Tap quân → tap ô xanh để đi"}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("home");
  const [mode, setMode] = useState("practice");
  const [roomCode, setRoomCode] = useState("");
  const [playerColor, setPlayerColor] = useState("w");
  const [players, setPlayers] = useState(1);
  const [gameKey, setGameKey] = useState(0);

  const urlRoom = new URLSearchParams(window.location.search).get("room");

  useEffect(() => {
    if (urlRoom) {
      setRoomCode(urlRoom);
      setPlayerColor("b");
      setScreen("game");
      setMode("online");
      setGameKey((value) => value + 1);
    }
  }, [urlRoom]);

  function startPractice() {
    setMode("practice");
    setScreen("game");
    setGameKey((value) => value + 1);
  }

  function startComputer() {
    setMode("computer");
    setScreen("game");
    setGameKey((value) => value + 1);
  }

  function createRoom() {
    const code = createRoomCode();
    setRoomCode(code);
    setPlayerColor("w");
    setPlayers(1);
    setScreen("waiting");
  }

  function joinRoom(code) {
    setRoomCode(code);
    setPlayerColor("b");
    setScreen("game");
    setMode("online");
    setGameKey((value) => value + 1);
  }

  if (screen === "home") {
    return (
      <Home
        onPractice={startPractice}
        onComputer={startComputer}
        onFriend={() => setScreen("friend")}
      />
    );
  }

  if (screen === "friend") {
    return (
      <FriendMode
        onCreate={createRoom}
        onJoin={joinRoom}
        onBack={() => setScreen("home")}
      />
    );
  }

  if (screen === "waiting") {
    return (
      <WaitingRoom
        code={roomCode}
        players={players}
        onBack={() => setScreen("home")}
      />
    );
  }

  return (
    <GameBoard
      key={gameKey}
      mode={mode}
      roomCode={roomCode}
      playerColor={playerColor}
      onExit={() => setScreen("home")}
    />
  );
}
