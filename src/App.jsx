import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Chess } from "chess.js";
import { Vector3 } from "three";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];

function pos(square) {
  const x = files.indexOf(square[0]) - 3.5;
  const z = ranks.indexOf(square[1]) - 3.5;
  return [x, 0, z];
}

function beep(freq, time = 0.08) {
  const audio = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audio.createOscillator();
  const gain = audio.createGain();

  osc.frequency.value = freq;
  osc.type = "sine";
  gain.gain.value = 0.15;

  osc.connect(gain);
  gain.connect(audio.destination);

  osc.start();
  osc.stop(audio.currentTime + time);
}

function MovingPiece({ target, children }) {
  const ref = useRef();
  const targetVector = useMemo(
    () => new Vector3(target[0], target[1], target[2]),
    [target[0], target[1], target[2]]
  );

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.position.lerp(
        targetVector,
        1 - Math.pow(0.001, delta)
      );
    }
  });

  return <group ref={ref}>{children}</group>;
}

function Piece({ piece, square, selected, onClick }) {
  const color = piece.color === "w" ? "#f5f5f5" : "#222831";
  const height = piece.type === "p" ? 0.35 : 0.55;

  return (
    <group
      position={[0, 0.1, 0]}
      onPointerDown={(event) => {
        event.stopPropagation();
        onClick(square);
      }}
    >
      <mesh castShadow position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.18, 0.22, height, 20]} />
        <meshStandardMaterial
          color={color}
          emissive={selected ? "#22c55e" : "#000000"}
          emissiveIntensity={selected ? 0.4 : 0}
        />
      </mesh>
    </group>
  );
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
      game.move({ from: move.from, to: move.to, promotion: "q" });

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
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 7, 8], fov: 42 }}
        >
          <color attach="background" args={["#0b0f16"]} />

          <ambientLight intensity={0.8} />
          <directionalLight position={[4, 8, 4]} intensity={1.3} castShadow />

          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.06, 0]}
            receiveShadow
          >
            <planeGeometry args={[10, 10]} />
            <meshStandardMaterial color="#151b24" />
          </mesh>

          {board.map((row, y) =>
            row.map((piece, x) => {
              const square = files[x] + ranks[y];
              const [px, , pz] = pos(square);
              const dark = (x + y) % 2 === 1;

              const isTarget = targets.has(square);
              const isLast =
                lastMove && (lastMove.from === square || lastMove.to === square);

              return (
                <mesh
                  key={square}
                  position={[px, 0, pz]}
                  receiveShadow
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    clickSquare(square);
                  }}
                >
                  <boxGeometry args={[0.98, 0.1, 0.98]} />
                  <meshStandardMaterial
                    color={
                      isTarget
                        ? "#22c55e"
                        : selected === square
                          ? "#3b82f6"
                          : isLast
                            ? "#f59e0b"
                            : dark
                              ? "#4b5563"
                              : "#e5e7eb"
                    }
                  />
                </mesh>
              );
            })
          )}

          {board.map((row, y) =>
            row.map((piece, x) => {
              if (!piece) return null;

              const square = files[x] + ranks[y];
              const target = pos(square);

              return (
                <MovingPiece key={square + piece.color + piece.type} target={target}>
                  <Piece
                    piece={piece}
                    square={square}
                    selected={selected === square}
                    onClick={clickSquare}
                  />
                </MovingPiece>
              );
            })
          )}

          <OrbitControls
            enablePan={false}
            minDistance={9}
            maxDistance={15}
            minPolarAngle={0.4}
            maxPolarAngle={1.1}
            enableDamping
          />
        </Canvas>
      </div>

      <div className="bottom">
        <span>
          {game.isGameOver()
            ? "Kết thúc"
            : "Tap quân → tap ô xanh để đi"}
        </span>
      </div>
    </div>
  );
}
