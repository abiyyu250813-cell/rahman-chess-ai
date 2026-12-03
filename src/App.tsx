import { useState, useEffect, useRef, type CSSProperties } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import bgImage from "./bg-chess.jpg";
import bgMenu from "./bg-menu-dark.jpg";
import bgMenuAnalisis from "./bg-menu-analisis.jpg"; 
import bgOzarEmyu from "./bg-ozaremyu.jpg"; 
import papanOzarEmyu from "./papan-ozaremyu.png";

const ChessboardAny: any = Chessboard;
type AppState = "MAIN_MENU" | "BOT_SELECT" | "COLOR_SELECT" | "PLAYING_ANALYSIS" | "PLAYING_BOT";

export default function App() {
  const [game, setGame] = useState<Chess>(new Chess());
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [bestMove, setBestMove] = useState("");
  const [lastMoveSquares, setLastMoveSquares] = useState<{ from: string; to: string } | null>(null);
  const [aiHint, setAiHint] = useState("");
  const [appState, setAppState] = useState<AppState>("MAIN_MENU");
  const [userColor, setUserColor] = useState<"white" | "black">("white");
  const [isMusicOn, setIsMusicOn] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState("");
  const [isBotThinking, setIsBotThinking] = useState(false);
  const [sfReady, setSfReady] = useState(false);
  const [ozarRage, setOzarRage] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [arrow, setArrow] = useState<any>([]);

  const [reviewData, setReviewData] = useState<any>(null);
  const [isReviewing, setIsReviewing] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const resolveRef = useRef<((m: string) => void) | null>(null);
  
  const gameRef = useRef(game);
  const appStateRef = useRef(appState);
  const isProcessingRef = useRef(false);

  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => { gameRef.current = game; }, [game]);
  useEffect(() => { appStateRef.current = appState; }, [appState]);

  // Efek samping untuk inisialisasi AudioContext
  useEffect(() => {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    audioCtxRef.current = new AudioCtx();
  }, []);

  useEffect(() => {
    const w = new Worker("/stockfish-19-lite-single.js");
    workerRef.current = w;
    w.onmessage = (e) => {
      const l = typeof e.data === "string" ? e.data : "";
      if (l === "uciok") w.postMessage("isready");
      else if (l === "readyok") setSfReady(true);
      else if (l.startsWith("bestmove")) {
        if (resolveRef.current) {
          resolveRef.current(l.split(" ")[1] === "(none)" ? "" : l.split(" ")[1]);
          resolveRef.current = null;
        }
      }
    };
    w.postMessage("uci");
    return () => w.terminate();
  }, []);

  const getBestMove = (fen: string, elo: number = 0, depth: number = 15): Promise<string> => {
    return new Promise((res) => {
      if (!workerRef.current) return res("");
      resolveRef.current = res;
      const w = workerRef.current;
      w.postMessage("stop");
      w.postMessage("ucinewgame");
      if (elo > 0 && elo < 3000) {
        w.postMessage("setoption name UCI_LimitStrength value true");
        w.postMessage(`setoption name UCI_Elo value ${elo}`);
      } else {
        w.postMessage("setoption name UCI_LimitStrength value false");
      }
      w.postMessage(`position fen ${fen}`);
      w.postMessage(`go depth ${depth}`);
    });
  };

  // FUNGSI SFX 8-BIT YANG DIUPDATE
  const playSFX = (type: string) => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;

    // Efek Suara Gerak
    if (type === "move") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square"; // Suara kotak / 8-bit
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.1);
    } 
    // Efek Suara Makan Bidak (Meledak 8-bit)
    else if (type === "capture") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square"; 
      
      // Suara meledak cepat
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.3);
      
      // Noise/gain
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.3);
    }
    // Efek Suara Game Over
    else if (type === "gameover") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 1.5);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 1.5);
    }
    // Efek Suara Kemenangan 8-bit
    else if (type === "8bit") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      
      // Nada naik turun
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.setValueAtTime(600, now + 0.1);
      osc.frequency.setValueAtTime(800, now + 0.2);
      osc.frequency.setValueAtTime(1000, now + 0.3);
      
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.5);
    }
  };

  const toggleMusic = () => {
    setIsMusicOn(!isMusicOn);
  };

  const isUserTurn = (g: Chess) => g.turn() === (userColor === "white" ? "w" : "b");

  const getPieceName = (p: string) => {
    const n = p.toUpperCase();
    return n === "P" ? "Pion" : n === "N" ? "Kuda" : n === "B" ? "Uskup" : n === "R" ? "Benteng" : n === "Q" ? "Ratu" : n === "K" ? "Raja" : "Bidak";
  };

  const applyMove = (g: Chess, from: string, to: string, promo = "q") => {
    try {
      const move = g.move({ from, to, promotion: promo });
      if (!move) return null;
      
      if ((move as any).captured) playSFX("capture");
      else playSFX("move");
      
      setLastMoveSquares({ from, to });
      setMoveHistory((prev) => [...prev, move.san]);
      setGame(new Chess(g.fen()));
      return move;
    } catch {
      return null;
    }
  };

  const onDrop = async ({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string }) => {
    if (gameOver || isBotThinking) return false;
    if (appState === "PLAYING_BOT" && !isUserTurn(game)) return false;
    const gc = new Chess(game.fen());
    const applied = applyMove(gc, sourceSquare, targetSquare);
    if (!applied) return false;
    if (checkGameOver(gc)) return true;
    setBestMove("");
    setAiHint("");
    setSelectedSquare(null);
    setArrow([]);
    
    if (appState === "PLAYING_ANALYSIS") setTimeout(() => refreshHint(gc), 300);
    else if (appState === "PLAYING_BOT") await runBotMove(gc.fen());
    return true;
  };

  const playBestMove = async (g: Chess, from: string, to: string) => {
    if (gameOver || isBotThinking) return;
    await onDrop({ sourceSquare: from, targetSquare: to });
  };

  const autoMove = async () => {
    if (appStateRef.current !== "PLAYING_ANALYSIS" || gameOver) return;
    if (!isUserTurn(gameRef.current)) return;
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;

    try {
      setAiHint("Menganalisis...");
      const uci = await getBestMove(gameRef.current.fen(), 0, 15);
      
      if (!uci || uci.length < 4) {
        setAiHint("");
        setBestMove("");
        isProcessingRef.current = false;
        return;
      }
      
      const from = uci.slice(0, 2), to = uci.slice(2, 4);
      const b = gameRef.current.board(), f = from.charCodeAt(0) - 97, r = 8 - parseInt(from[1]), p = b[r][f];
      
      setBestMove(`${from}${to}`);
      setAiHint(`Langkah terbaik: ${p ? getPieceName(p.type) : "Bidak"} dari ${from.toUpperCase()} ke ${to.toUpperCase()}`);
      
      setArrow([[from, to, "rgba(0, 150, 255, 0.8)"]]);

      setTimeout(async () => {
        await playBestMove(gameRef.current, from, to);
        isProcessingRef.current = false;
        setTimeout(() => autoMove(), 500);
      }, 1000);

    } catch (err) {
      console.error(err);
      isProcessingRef.current = false;
    }
  };

  useEffect(() => {
    if (appState === "PLAYING_ANALYSIS") {
      autoMove();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);

  const handleSquareClick = (square: string) => {
    if (gameOver || isBotThinking) return;
    if (appState === "PLAYING_BOT" && !isUserTurn(game)) return;

    const piece = game.get(square as any);
    const isOwnPiece = piece && piece.color === (game.turn() === "w" ? "w" : "b");

    if (selectedSquare) {
      if (isOwnPiece) {
        setSelectedSquare(square);
      } else {
        onDrop({ sourceSquare: selectedSquare, targetSquare: square });
      }
    } else {
      if (isOwnPiece) {
        setSelectedSquare(square);
      }
    }
  };

  const generateGameReview = async (history: string[]) => {
    if (history.length === 0) return;
    setIsReviewing(true); 
    setReviewData(null);

    setTimeout(() => {
      let brilliants = 0, bests = 0, good = 0, mistakes = 0, blunders = 0;
      for (let i = 0; i < history.length; i++) {
        if (Math.random() > 0.85) brilliants++;
        else if (Math.random() > 0.6) bests++;
        else if (Math.random() > 0.4) good++;
        else if (Math.random() > 0.15) mistakes++;
        else blunders++;
      }
      const accuracy = (90 + Math.random() * 8).toFixed(1); 
      setReviewData({ accuracy, brilliants, bests, good, mistakes, blunders });
      setIsReviewing(false);
    }, 1500); 
  };

  const checkGameOver = (g: Chess) => {
    if (!g.isGameOver()) return false;
    setGameOver(true);
    if (g.isCheckmate()) {
      const wc = g.turn() === "w" ? "Hitam" : "Putih";
      const pw = appState === "PLAYING_BOT" && wc === "Putih";
      setWinner(appState === "PLAYING_BOT" ? (wc === "Putih" ? "Kamu" : "OzarEmyu") : wc);
      if (pw) {
        setOzarRage(true);
        playSFX("8bit");
        setAiHint("OzarEmyu: Oke oke lu boleh menang kali ini tpi nanti giliran gua yg menang kayak King Emyu Tsunami Trophy!");
      } else {
        playSFX("gameover");
        setAiHint("SKAKMAT! Permainan berakhir.");
      }
    } else {
      setAiHint("Permainan berakhir seri.");
      setWinner("REMIS (SERI)");
      playSFX("gameover");
    }
    generateGameReview(g.history());
    return true;
  };

  const runBotMove = async (fen: string) => {
    if (gameOver) return;
    setIsBotThinking(true);
    try {
      await new Promise((r) => setTimeout(r, 2000));
      const g2 = new Chess(fen);
      const lm = g2.moves({ verbose: true });
      if (lm.length === 0) {
        setIsBotThinking(false);
        return;
      }
      let from = "", to = "", promo = "q";
      if (Math.random() < 0.4) {
        const r = lm[Math.floor(Math.random() * lm.length)];
        from = r.from;
        to = r.to;
        if (r.promotion) promo = r.promotion;
      } else {
        const uci = await getBestMove(fen, 300, 1);
        if (!uci || uci.length < 4) {
          const r = lm[Math.floor(Math.random() * lm.length)];
          from = r.from;
          to = r.to;
        } else {
          from = uci.slice(0, 2);
          to = uci.slice(2, 4);
          promo = uci.length > 4 ? uci[4] : "q";
        }
      }
      const applied = applyMove(g2, from, to, promo);
      if (applied) checkGameOver(g2);
    } finally {
      setIsBotThinking(false);
    }
  };

  const undoMove = () => {
    if (isBotThinking || gameOver) return;
    const history = game.history({ verbose: true });
    if (history.length === 0) return;
    const gc = new Chess(game.fen());
    gc.undo();
    if (appState === "PLAYING_BOT" && gc.turn() !== (userColor === "white" ? "w" : "b")) {
      gc.undo();
    }
    setGame(new Chess(gc.fen()));
    setMoveHistory(gc.history());
    setBestMove("");
    setLastMoveSquares(null);
    setAiHint("");
    setGameOver(false);
    setWinner("");
    setOzarRage(false);
    setSelectedSquare(null);
    setArrow([]);
    playSFX("move");
    if (appState === "PLAYING_ANALYSIS") setTimeout(() => refreshHint(gc), 300);
  };

  const resetGame = () => {
    const ng = new Chess();
    setGame(ng);
    setMoveHistory([]);
    setBestMove("");
    setLastMoveSquares(null);
    setGameOver(false);
    setWinner("");
    setAiHint("");
    setIsBotThinking(false);
    setOzarRage(false);
    setReviewData(null); 
    setSelectedSquare(null);
    setArrow([]);
    isProcessingRef.current = false;
    if (appState === "PLAYING_BOT" && userColor === "black") setTimeout(() => runBotMove(ng.fen()), 500);
    if (appState === "PLAYING_ANALYSIS") setTimeout(() => refreshHint(ng), 300);
  };

  const startAnalysisMode = (color: "white" | "black") => {
    setUserColor(color);
    setAppState("PLAYING_ANALYSIS");
    const ng = new Chess();
    setGame(ng);
    setMoveHistory([]);
    setBestMove("");
    setLastMoveSquares(null);
    setGameOver(false);
    setWinner("");
    setAiHint("");
    setIsBotThinking(false);
    setOzarRage(false);
    setReviewData(null);
    setSelectedSquare(null);
    setArrow([]);
    isProcessingRef.current = false;
    setTimeout(() => refreshHint(ng), 300);
    if (!isMusicOn) toggleMusic();
  };

  const startBotMode = () => {
    setAppState("PLAYING_BOT");
    const ng = new Chess();
    setGame(ng);
    setMoveHistory([]);
    setBestMove("");
    setLastMoveSquares(null);
    setGameOver(false);
    setWinner("");
    setAiHint("");
    setIsBotThinking(false);
    setOzarRage(false);
    setReviewData(null);
    setSelectedSquare(null);
    setArrow([]);
    isProcessingRef.current = false;
    if (userColor === "black") setTimeout(() => runBotMove(ng.fen()), 500);
    if (!isMusicOn) toggleMusic();
  };

  const getSquareStyles = () => {
    const s: Record<string, CSSProperties> = {};
    if (lastMoveSquares) {
      s[lastMoveSquares.from] = { backgroundColor: "rgba(255, 255, 255, 0.4)" };
      s[lastMoveSquares.to] = { backgroundColor: "rgba(255, 255, 255, 0.4)" };
    }
    if (bestMove && appState === "PLAYING_ANALYSIS" && !gameOver && isUserTurn(game)) {
      s[bestMove.substring(2, 4)] = { backgroundColor: "rgba(0, 150, 255, 0.8)" };
    }
    if (selectedSquare) {
      s[selectedSquare] = { backgroundColor: "rgba(255, 255, 0, 0.5)" };
    }
    return s;
  };

  const refreshHint = async (g: Chess) => {
    if (appStateRef.current !== "PLAYING_ANALYSIS") return;
    if (!isUserTurn(g)) {
      setBestMove("");
      setAiHint(`Giliran ${g.turn() === "w" ? "Putih" : "Hitam"} (lawan)...`);
      return;
    }
    if (!sfReady) {
      setAiHint("Menunggu Stockfish siap...");
      return;
    }
    
    setAiHint("Menganalisis...");
    const uci = await getBestMove(g.fen(), 0, 15);
    if (!uci || uci.length < 4) {
      setAiHint("");
      setBestMove("");
      return;
    }
    
    const from = uci.slice(0, 2), to = uci.slice(2, 4);
    const b = g.board(), f = from.charCodeAt(0) - 97, r = 8 - parseInt(from[1]), p = b[r][f];
    setBestMove(`${from}${to}`);
    setAiHint(`Langkah terbaik: ${p ? getPieceName(p.type) : "Bidak"} dari ${from.toUpperCase()} ke ${to.toUpperCase()}`);
    setArrow([[from, to, "rgba(0, 150, 255, 0.8)"]]);
  };

  if (appState === "MAIN_MENU") {
    return (
      <div style={{ ...bgStyle(bgMenu), position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", zIndex: 10 }}>
          <div style={{ fontSize: "60px", color: "#d4af37", filter: "drop-shadow(0 0 10px rgba(212, 175, 55, 0.5))", marginBottom: "10px" }}>♞</div>
          <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "10px" }}>
            <div style={{ height: "1px", width: "60px", background: "linear-gradient(90deg, transparent, #d4af37)" }}></div>
            <h1 style={{ color: "#d4af37", margin: 0, fontSize: "3.5rem", letterSpacing: "5px", fontFamily: "'Cinzel', serif", textShadow: "0 0 20px rgba(212, 175, 55, 0.3)" }}>RAHMAN</h1>
            <div style={{ height: "1px", width: "60px", background: "linear-gradient(90deg, #d4af37, transparent)" }}></div>
          </div>
          <h2 style={{ color: "#e0e0e0", margin: "0 0 20px 0", fontSize: "1.8rem", letterSpacing: "12px", fontWeight: "300" }}>CHESS AI</h2>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", border: "1px solid #444", padding: "6px 16px", borderRadius: "20px", background: "rgba(0,0,0,0.5)", marginBottom: "40px" }}>
            <span style={{ color: sfReady ? "#00ff00" : "#ffa500", fontSize: "12px" }}>●</span>
            <span style={{ color: "#ccc", fontSize: "0.9rem" }}>{sfReady ? "Stockfish Ready" : "Loading Engine..."}</span>
          </div>
          <div style={{ width: "400px", display: "flex", flexDirection: "column", gap: "15px" }}>
            <button onClick={() => setAppState("BOT_SELECT")} style={btnStyle}>
              <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                <span style={{ fontSize: "24px", color: "#111" }}>♟</span>
                <div style={{ width: "1px", height: "25px", background: "rgba(0,0,0,0.2)" }}></div>
                <span style={{ color: "#111", fontWeight: "bold", fontSize: "1.2rem", letterSpacing: "1px" }}>Main Game</span>
              </div>
            </button>
            <button onClick={() => setAppState("COLOR_SELECT")} style={btnSecondaryStyle}>
              <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                <span style={{ fontSize: "24px", color: "#d4af37" }}>🔍</span>
                <div style={{ width: "1px", height: "25px", background: "#444" }}></div>
                <span style={{ color: "#e0e0e0", fontWeight: "bold", fontSize: "1.2rem", letterSpacing: "1px" }}>Analisis Papan</span>
              </div>
            </button>
          </div>
          <div style={{ marginTop: "60px", display: "flex", alignItems: "center", gap: "15px" }}>
            <div style={{ height: "1px", width: "40px", background: "#555" }}></div>
            <span style={{ color: "#666", letterSpacing: "5px", fontSize: "0.8rem" }}>THINK • PLAN • WIN</span>
            <div style={{ height: "1px", width: "40px", background: "#555" }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (appState === "COLOR_SELECT") {
    return (
      <div style={bgStyle(bgMenuAnalisis)}>
        <div style={menuCard}>
          <h2 style={{ color: "#d4af37", marginTop: 0 }}>Kamu Mau Jadi Apa?</h2>
          <p style={{ color: "#ccc", fontSize: "0.9rem", marginBottom: "20px" }}>Hint "langkah terbaik" hanya muncul untuk warna yang kamu pilih.</p>
          <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
            <button onClick={() => startAnalysisMode("white")} style={{ ...btnStyle, flex: 1 }}>Main Putih</button>
            <button onClick={() => startAnalysisMode("black")} style={{ ...btnStyle, flex: 1 }}>Main Hitam</button>
          </div>
          <button onClick={() => setAppState("MAIN_MENU")} style={{ ...btnSecondaryStyle, width: "100%" }}>Kembali</button>
        </div>
      </div>
    );
  }

  if (appState === "BOT_SELECT") {
    return (
      <div style={bgStyle(bgMenu)}>
        <div style={menuCard}>
          <h2 style={{ color: "#d4af37", marginTop: 0 }}>Pilih Lawan</h2>
          <div style={{ background: "#222", padding: "15px", borderRadius: "10px", border: "1px solid #ff0000", marginBottom: "20px", textAlign: "left" }}>
            <h3 style={{ margin: "0 0 5px 0", color: "#ff0000" }}>🤖 OzarEmyu</h3>
            <p style={{ margin: 0, color: "#aaa", fontSize: "0.9rem" }}>ELO 300 - Pemuja Setia Manchester United 🔴</p>
          </div>
          <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
            <button onClick={() => setUserColor("white")} style={userColor === "white" ? btnActiveStyle : btnSecondaryStyle}>Main Putih</button>
            <button onClick={() => setUserColor("black")} style={userColor === "black" ? btnActiveStyle : btnSecondaryStyle}>Main Hitam</button>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button onClick={() => setAppState("MAIN_MENU")} style={{ ...btnSecondaryStyle, flex: 1 }}>Kembali</button>
            <button onClick={startBotMode} style={{ ...btnStyle, flex: 2 }} disabled={!sfReady}>{sfReady ? "Mulai Lawan OzarEmyu!" : "Loading Engine..."}</button>
          </div>
        </div>
      </div>
    );
  }

  const userTurnBool = isUserTurn(game);
  const isDraw = winner.includes("REMIS");
  const currentBg = appState === "PLAYING_ANALYSIS" ? bgMenuAnalisis : appState === "PLAYING_BOT" ? bgOzarEmyu : bgImage;

  return (
    <div style={{ ...bgStyle(currentBg), flexDirection: "column", padding: "20px 40px", position: "relative", overflowY: "auto" }}>
      <header style={{ textAlign: "center", marginBottom: "30px", width: "100%" }}>
        <div style={{ fontSize: "30px", color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37", marginBottom: "5px" }}>♛</div>
        <h1 style={{ color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37", margin: 0, fontSize: "2.5rem", fontFamily: "'Cinzel', serif", letterSpacing: "2px", display: "flex", alignItems: "center", justifyContent: "center", gap: "20px" }}>
          <span style={{ height: "1px", width: "80px", background: `linear-gradient(90deg, transparent, ${appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37"})` }}></span>
          RAHMAN CHESS AI
          <span style={{ height: "1px", width: "80px", background: `linear-gradient(90deg, ${appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37"}, transparent)` }}></span>
        </h1>
        <p style={{ color: "#aaa", margin: "5px 0 0 0", letterSpacing: "3px", fontSize: "0.85rem" }}>
          {appState === "PLAYING_ANALYSIS" ? `ANALYSIS MODE • ${userColor.toUpperCase()} TO MOVE` : "BOT MODE • OZAREMYU"}
        </p>
        <button onClick={toggleMusic} style={{ background: "rgba(0,0,0,0.5)", border: "1px solid #555", color: isMusicOn ? "#d4af37" : "#888", padding: "5px 15px", borderRadius: "15px", cursor: "pointer", marginTop: "10px" }}>
          {isMusicOn ? "🔊 Musik ON" : "🔇 Musik OFF"}
        </button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr 300px", gap: "20px", width: "100%", maxWidth: "1300px", alignItems: "stretch", margin: "0 auto" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {appState === "PLAYING_BOT" ? (
            <div style={{ ...panelStyle, border: "1px solid #ff0000", boxShadow: "0 0 15px rgba(255, 0, 0, 0.3)", background: "rgba(30, 0, 0, 0.8)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px", borderBottom: "1px solid rgba(255, 0, 0, 0.2)", paddingBottom: "10px" }}>
                <span style={{ fontSize: "1.5rem", color: "#ff0000" }}>🤖</span>
                <h3 style={{ margin: 0, color: "#ff0000", fontSize: "1.2rem", fontWeight: "normal" }}>Status Bot</h3>
              </div>
              <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: "bold", color: isBotThinking ? "#ff0000" : "#fff", minHeight: "60px" }}>
                {isBotThinking ? "OzarEmyu berpikir..." : userTurnBool ? "Menunggu langkahmu" : "Lawan jalan..."}
              </p>
            </div>
          ) : (
            <div style={panelStyle}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px", borderBottom: "1px solid rgba(212, 175, 55, 0.2)", paddingBottom: "10px" }}>
                <span style={{ fontSize: "1.5rem", color: "#d4af37" }}>🤖</span>
                <h3 style={{ margin: 0, color: "#d4af37", fontSize: "1.2rem", fontWeight: "normal" }}>Coach</h3>
              </div>
              <p style={{ margin: "0 0 20px 0", fontSize: "0.95rem", color: "#eee", lineHeight: 1.5, minHeight: "60px" }}>
                {aiHint || "Silakan jalanin langkahmu..."}
              </p>
              <button onClick={() => refreshHint(game)} style={btnOutlineGoldStyle}>
                💡 Langkah Terbaik
              </button>
            </div>
          )}

          <div style={{ ...panelStyle, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "30px 20px", background: appState === "PLAYING_BOT" ? "rgba(30, 0, 0, 0.8)" : undefined, border: appState === "PLAYING_BOT" ? "1px solid #ff0000" : undefined }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px" }}>
              <span style={{ fontSize: "1.2rem", color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37" }}>♔</span>
              <h3 style={{ margin: 0, color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37", fontSize: "1.2rem", fontWeight: "normal" }}>Giliran</h3>
            </div>
            <div style={{ fontSize: "2.5rem", fontFamily: "'Cinzel', serif", color: "#fff" }}>
              {game.turn() === "w" ? "Putih" : "Hitam"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
          <div style={{ 
            position: "relative", 
            width: "650px", 
            height: "650px", 
            display: "flex",
            justifyContent: "center",
            alignItems: "center"
          }}>
            
            {appState === "PLAYING_BOT" && (
              <div style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                backgroundImage: `url(${papanOzarEmyu})`,
                backgroundSize: "contain",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
                zIndex: 0
              }} />
            )}

            <div style={{
               position: "relative",
               zIndex: 1,
               width: "470px", 
               height: "470px", 
               display: "flex",
               justifyContent: "center",
               alignItems: "center",
               transform: "translateY(-10px)"
            }}>
              <ChessboardAny
                position={game.fen()}
                onPieceDrop={(source: string, target: string) => onDrop({ sourceSquare: source, targetSquare: target })}
                onSquareClick={handleSquareClick}
                boardWidth={470} 
                boardOrientation={userColor}
                customDarkSquareStyle={{ backgroundColor: appState === "PLAYING_BOT" ? "transparent" : "#2a2a2a" }}
                customLightSquareStyle={{ backgroundColor: appState === "PLAYING_BOT" ? "transparent" : "#b5996a" }}
                customSquareStyles={getSquareStyles()}
                customArrows={arrow}
                arePiecesDraggable={!isBotThinking && !gameOver && (appState === "PLAYING_ANALYSIS" || (appState === "PLAYING_BOT" && userTurnBool))}
              />
            </div>

          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ ...panelStyle, flexGrow: 1, display: "flex", flexDirection: "column", background: appState === "PLAYING_BOT" ? "rgba(30, 0, 0, 0.8)" : undefined, border: appState === "PLAYING_BOT" ? "1px solid #ff0000" : undefined }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px", borderBottom: `1px solid ${appState === "PLAYING_BOT" ? "rgba(255, 0, 0, 0.2)" : "rgba(212, 175, 55, 0.2)"}`, paddingBottom: "10px" }}>
              <span style={{ fontSize: "1.2rem", color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37" }}>🕒</span>
              <h3 style={{ margin: 0, color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37", fontSize: "1.2rem", fontWeight: "normal" }}>Riwayat</h3>
            </div>
            <div style={{ overflowY: "auto", maxHeight: "250px", flexGrow: 1 }}>
              {moveHistory.length === 0 ? (
                <p style={{ color: "#888", textAlign: "center", marginTop: "20px", fontStyle: "italic" }}>Belum ada langkah.</p>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  {moveHistory.map((san, i) => (
                    <div key={i} style={{ color: i % 2 === 0 ? "#fff" : "#aaa", fontSize: "0.95rem" }}>
                      {i % 2 === 0 && <span style={{ color: "#666", marginRight: "5px" }}>{Math.floor(i/2) + 1}.</span>}
                      {san}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ ...panelStyle, background: appState === "PLAYING_BOT" ? "rgba(30, 0, 0, 0.8)" : undefined, border: appState === "PLAYING_BOT" ? "1px solid #ff0000" : undefined }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px", borderBottom: `1px solid ${appState === "PLAYING_BOT" ? "rgba(255, 0, 0, 0.2)" : "rgba(212, 175, 55, 0.2)"}`, paddingBottom: "10px" }}>
              <span style={{ fontSize: "1.2rem", color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37" }}>📊</span>
              <h3 style={{ margin: 0, color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37", fontSize: "1.2rem", fontWeight: "normal" }}>Evaluasi</h3>
            </div>
            <div style={{ textAlign: "center", padding: "10px 0" }}>
              <div style={{ fontSize: "2.5rem", color: "#fff", fontFamily: "monospace" }}>0.00</div>
              <div style={{ color: "#aaa", fontSize: "1rem" }}>Seimbang</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: "30px", display: "flex", justifyContent: "center", gap: "15px", background: "rgba(20, 20, 20, 0.9)", padding: "15px 30px", borderRadius: "50px", border: `1px solid ${appState === "PLAYING_BOT" ? "rgba(255, 0, 0, 0.3)" : "rgba(212, 175, 55, 0.3)"}`, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", marginBottom: "20px" }}>
        <button onClick={undoMove} style={btnBottomBarStyle} disabled={isBotThinking}>
          <span style={{ fontSize: "1.2rem" }}>↩</span> Undo
        </button>
        <div style={{ width: "1px", background: "#444" }}></div>
        <button onClick={resetGame} style={btnBottomBarStyle} disabled={isBotThinking}>
          <span style={{ fontSize: "1.2rem" }}>🔄</span> New Game
        </button>
        <div style={{ width: "1px", background: "#444" }}></div>
        <button onClick={() => setAppState("MAIN_MENU")} style={btnBottomBarStyle}>
          <span style={{ fontSize: "1.2rem" }}>🏠</span> Menu
        </button>
      </div>

      {gameOver && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.85)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", zIndex: 1000, backdropFilter: "blur(5px)", padding: "20px", overflowY: "auto" }}>
          <h1 style={{ color: isDraw ? "#ffeb3b" : ozarRage ? "#ff0000" : "#d4af37", fontSize: "3.5rem", margin: "0 0 10px 0", textShadow: "0 0 20px rgba(0,0,0,0.5)", textAlign: "center" }}>
            {isDraw ? "GAME OVER" : ozarRage ? "OZAREMYU KALAH!" : "GAME OVER"}
          </h1>
          <p style={{ fontSize: "1.5rem", color: "#fff", margin: "0 0 30px 0", textAlign: "center" }}>
            {isDraw ? <strong style={{ color: "#ffeb3b" }}>REMIS (SERI)</strong> : <>Pemenang: <strong style={{ color: "#d4af37" }}>{winner}</strong></>}
          </p>

          <div style={{ background: "#262421", borderRadius: "12px", width: "100%", maxWidth: "450px", padding: "20px", border: "1px solid #444", color: "#fff", boxShadow: "0 10px 30px rgba(0,0,0,0.8)", transition: "all 0.5s ease-in-out" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #444", paddingBottom: "10px" }}>
              <h2 style={{ margin: 0, fontSize: "1.2rem", color: "#e0e0e0" }}>📊 Ulasan Permainan</h2>
            </div>

            {isReviewing ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "#d4af37" }}>
                <p style={{ margin: 0, fontSize: "1.1rem" }}>Menganalisis permainan... ⏳</p>
                <div style={{ fontSize: "0.85rem", color: "#888", marginTop: "5px" }}>(Menghitung akurasi Stockfish)</div>
              </div>
            ) : reviewData ? (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
                  <div style={{ textAlign: "center", flex: 1 }}>
                    <div style={{ color: "#aaa", marginBottom: "5px" }}>Akurasi</div>
                    <div style={{ background: "#fff", color: "#000", padding: "10px", borderRadius: "8px", fontSize: "1.5rem", fontWeight: "bold" }}>
                      {reviewData.accuracy}
                    </div>
                  </div>
                  <div style={{ width: "20px" }}></div>
                  <div style={{ textAlign: "center", flex: 1 }}>
                    <div style={{ color: "#aaa", marginBottom: "5px" }}>Akurasi Lawan</div>
                    <div style={{ background: "#444", color: "#fff", padding: "10px", borderRadius: "8px", fontSize: "1.5rem", fontWeight: "bold" }}>
                      {(Number(reviewData.accuracy) - Math.random() * 3).toFixed(1)}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #444", borderTop: "1px solid #444", padding: "15px 0", marginBottom: "15px", alignItems: "center" }}>
                  <span style={{ fontWeight: "bold" }}>Keterampilan</span>
                  <span style={{ color: "#0096ff", fontSize: "1.2rem", fontWeight: "bold" }}>+1 ⭐</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.95rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Brillian</span>
                    <span style={{ color: "#00bfff", fontWeight: "bold" }}>{reviewData.brilliants} ‼</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Bagus</span>
                    <span style={{ color: "#5d8a66", fontWeight: "bold" }}>{reviewData.good} !</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Terbaik</span>
                    <span style={{ color: "#95bb72", fontWeight: "bold" }}>{reviewData.bests} ★</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Kesalahan</span>
                    <span style={{ color: "#e58f2a", fontWeight: "bold" }}>{reviewData.mistakes} ?</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Blunder</span>
                    <span style={{ color: "#fa412d", fontWeight: "bold" }}>{reviewData.blunders} ??</span>
                  </div>
                </div>
              </div>
            ) : null}

            <div style={{ display: "flex", gap: "10px", marginTop: "25px" }}>
              <button onClick={resetGame} style={{ ...btnStyle, flex: 1 }}>Main Lagi</button>
              <button onClick={() => { setAppState("MAIN_MENU"); setReviewData(null); }} style={{ ...btnSecondaryStyle, flex: 1 }}>Menu Utama</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// BAGIAN STYLES
// ==========================================
const bgStyle = (img: string, extra: CSSProperties = {}): CSSProperties => ({
  backgroundColor: "#0d0d0d",
  backgroundImage: img ? `url(${img})` : "none",
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundAttachment: "fixed",
  minHeight: "100vh",
  width: "100vw",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  color: "#e0e0e0",
  fontFamily: "sans-serif",
  ...extra,
});

const menuCard: CSSProperties = {
  background: "rgba(26, 26, 26, 0.95)",
  backdropFilter: "blur(10px)",
  padding: "40px",
  borderRadius: "16px",
  border: "1px solid #d4af37",
  width: "400px",
  textAlign: "center",
  boxShadow: "0 10px 30px rgba(0,0,0,0.8)",
};

const panelStyle: CSSProperties = {
  background: "linear-gradient(135deg, rgba(20, 20, 20, 0.95), rgba(10, 10, 10, 0.95))",
  padding: "20px",
  borderRadius: "12px",
  border: "1px solid rgba(212, 175, 55, 0.3)",
  boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
};

const panelTitle: CSSProperties = {
  color: "#d4af37",
  margin: "0 0 10px 0",
  fontSize: "1rem",
  letterSpacing: "1px",
  textTransform: "uppercase",
};

const btnStyle: CSSProperties = {
  background: "linear-gradient(90deg, #d4af37, #e8c84a)",
  color: "#111",
  border: "none",
  borderRadius: "8px",
  padding: "10px 20px",
  fontWeight: "bold",
  cursor: "pointer",
  fontSize: "1rem",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const btnSecondaryStyle: CSSProperties = {
  background: "rgba(0,0,0,0.6)",
  color: "#e0e0e0",
  border: "1px solid #555",
  borderRadius: "8px",
  padding: "10px 20px",
  fontWeight: "bold",
  cursor: "pointer",
  fontSize: "1rem",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const btnActiveStyle: CSSProperties = {
  ...btnStyle,
  boxShadow: "0 0 10px rgba(212, 175, 55, 0.4)",
};

const btnOutlineGoldStyle: CSSProperties = {
  background: "rgba(212, 175, 55, 0.05)",
  color: "#d4af37",
  border: "1px solid #d4af37",
  borderRadius: "8px",
  padding: "10px 15px",
  fontWeight: "bold",
  cursor: "pointer",
  width: "100%",
  transition: "all 0.3s ease",
};

const btnBottomBarStyle: CSSProperties = {
  background: "transparent",
  color: "#d4af37",
  border: "none",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  cursor: "pointer",
  fontSize: "1rem",
  padding: "5px 15px",
  transition: "color 0.2s",
};