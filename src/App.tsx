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
  
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [isMobile, setIsMobile] = useState<boolean>(false);

  const workerRef = useRef<Worker | null>(null);
  const resolveRef = useRef<((m: string) => void) | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gameRef = useRef(game);
  const isProcessingRef = useRef(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 900);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => { gameRef.current = game; }, [game]);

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
      w.postMessage("stop"); w.postMessage("ucinewgame");
      if (elo > 0 && elo < 3000) {
        w.postMessage("setoption name UCI_LimitStrength value true");
        w.postMessage(`setoption name UCI_Elo value ${elo}`);
      } else {
        w.postMessage("setoption name UCI_LimitStrength value false");
      }
      w.postMessage(`position fen ${fen}`); w.postMessage(`go depth ${depth}`);
    });
  };

  const playSFX = (type: string) => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;
    if (type === "move") {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "square"; osc.frequency.setValueAtTime(400, now); osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(now + 0.1);
    } else if (type === "capture") {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "square"; osc.frequency.setValueAtTime(150, now); osc.frequency.exponentialRampToValueAtTime(50, now + 0.3);
      gain.gain.setValueAtTime(0.3, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(now + 0.3);
    } else if (type === "gameover") {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "sawtooth"; osc.frequency.setValueAtTime(300, now); osc.frequency.exponentialRampToValueAtTime(80, now + 1.5);
      gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(now + 1.5);
    } else if (type === "8bit") {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "square"; osc.frequency.setValueAtTime(400, now); osc.frequency.setValueAtTime(600, now + 0.1);
      osc.frequency.setValueAtTime(800, now + 0.2); osc.frequency.setValueAtTime(1000, now + 0.3);
      gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(now + 0.5);
    }
  };

  const toggleMusic = () => setIsMusicOn(!isMusicOn);
  const isUserTurn = (g: Chess) => g.turn() === (userColor === "white" ? "w" : "b");
  const getPieceName = (p: string) => {
    const n = p.toUpperCase();
    return n === "P" ? "Pion" : n === "N" ? "Kuda" : n === "B" ? "Uskup" : n === "R" ? "Benteng" : n === "Q" ? "Ratu" : n === "K" ? "Raja" : "Bidak";
  };

  const applyMove = (g: Chess, from: string, to: string, promo = "q") => {
    try {
      const move = g.move({ from, to, promotion: promo });
      if (!move) return null;
      if ((move as any).captured) playSFX("capture"); else playSFX("move");
      setLastMoveSquares({ from, to });
      setMoveHistory((prev) => [...prev, move.san]);
      setHistoryIndex((prev) => prev + 1);
      setGame(new Chess(g.fen()));
      return move;
    } catch { return null; }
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
    return true;
  };

  const refreshHint = async (g: Chess) => {
    if (appState !== "PLAYING_ANALYSIS") return;
    if (!isUserTurn(g)) { setBestMove(""); setAiHint(`Giliran ${g.turn() === "w" ? "Putih" : "Hitam"} (lawan)...`); return; }
    if (!sfReady) { setAiHint("Menunggu Stockfish siap..."); return; }
    setAiHint("Menganalisis...");
    const uci = await getBestMove(g.fen(), 0, 15);
    if (!uci || uci.length < 4) { setAiHint(""); setBestMove(""); return; }
    const from = uci.slice(0, 2), to = uci.slice(2, 4);
    const b = g.board(), f = from.charCodeAt(0) - 97, r = 8 - parseInt(from[1]), p = b[r][f];
    setBestMove(`${from}${to}`);
    setAiHint(`Langkah terbaik: ${p ? getPieceName(p.type) : "Bidak"} dari ${from.toUpperCase()} ke ${to.toUpperCase()}`);
    setArrow([[from, to, "rgba(255, 0, 0, 0.8)"]]); 
  };

  const autoMove = async () => {
    if (appState !== "PLAYING_ANALYSIS" || gameOver) return;
    if (!isUserTurn(gameRef.current)) return;
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;

    try {
      setAiHint("Menganalisis...");
      const uci = await getBestMove(gameRef.current.fen(), 0, 15);
      if (!uci || uci.length < 4) {
        setAiHint(""); setBestMove(""); isProcessingRef.current = false; return;
      }
      const from = uci.slice(0, 2), to = uci.slice(2, 4);
      const b = gameRef.current.board(), f = from.charCodeAt(0) - 97, r = 8 - parseInt(from[1]), p = b[r][f];
      
      setBestMove(`${from}${to}`);
      setAiHint(`Langkah terbaik: ${p ? getPieceName(p.type) : "Bidak"} dari ${from.toUpperCase()} ke ${to.toUpperCase()}`);
      setArrow([[from, to, "rgba(255, 0, 0, 0.8)"]]);

      setTimeout(async () => {
        await onDrop({ sourceSquare: from, targetSquare: to });
        isProcessingRef.current = false;
        setTimeout(() => autoMove(), 500);
      }, 1000);
    } catch (err) {
      console.error(err);
      isProcessingRef.current = false;
    }
  };

  useEffect(() => {
    if (appState === "PLAYING_ANALYSIS" && !gameOver) {
      if (sfReady && !isProcessingRef.current) {
        setTimeout(() => autoMove(), 500);
      }
    }
  }, [game, sfReady, appState, gameOver]);

  const runBotMove = async (fen: string) => {
    if (gameOver) return;
    setIsBotThinking(true);
    try {
      await new Promise((r) => setTimeout(r, 2000));
      const g2 = new Chess(fen);
      const lm = g2.moves({ verbose: true });
      if (lm.length === 0) { setIsBotThinking(false); return; }
      let from = "", to = "", promo = "q";
      if (Math.random() < 0.4) {
        const r = lm[Math.floor(Math.random() * lm.length)];
        from = r.from; to = r.to; if (r.promotion) promo = r.promotion;
      } else {
        const uci = await getBestMove(fen, 300, 1);
        if (!uci || uci.length < 4) {
          const r = lm[Math.floor(Math.random() * lm.length)];
          from = r.from; to = r.to;
        } else {
          from = uci.slice(0, 2); to = uci.slice(2, 4); promo = uci.length > 4 ? uci[4] : "q";
        }
      }
      const applied = applyMove(g2, from, to, promo);
      if (applied) checkGameOver(g2);
    } finally { setIsBotThinking(false); }
  };

  const onDrop = async ({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string }) => {
    if (gameOver || isBotThinking) return false;
    if (appState === "PLAYING_BOT" && !isUserTurn(game)) return false;
    const gc = new Chess(game.fen());
    const applied = applyMove(gc, sourceSquare, targetSquare);
    if (!applied) return false;
    if (checkGameOver(gc)) return true;
    setBestMove(""); setAiHint(""); setSelectedSquare(null); setArrow([]);
    if (appState === "PLAYING_ANALYSIS") setTimeout(() => refreshHint(gc), 300);
    else if (appState === "PLAYING_BOT") await runBotMove(gc.fen());
    return true;
  };

  const handleSquareClick = (square: string) => {
    if (gameOver || isBotThinking) return;
    if (appState === "PLAYING_BOT" && !isUserTurn(game)) return;
    const piece = game.get(square as any);
    const isOwnPiece = piece && piece.color === (game.turn() === "w" ? "w" : "b");
    if (selectedSquare) {
      if (isOwnPiece) setSelectedSquare(square);
      else onDrop({ sourceSquare: selectedSquare, targetSquare: square });
    } else {
      if (isOwnPiece) setSelectedSquare(square);
    }
  };

  const undoMove = () => {
    if (historyIndex >= 0) {
      const newIndex = historyIndex - 1;
      const gc = new Chess();
      for (let i = 0; i <= newIndex; i++) gc.move(moveHistory[i]);
      setHistoryIndex(newIndex);
      setGame(new Chess(gc.fen()));
      setLastMoveSquares(null); setArrow([]); playSFX("move");
    }
  };

  const redoMove = () => {
    if (historyIndex < moveHistory.length - 1) {
      const newIndex = historyIndex + 1;
      const gc = new Chess();
      for (let i = 0; i <= newIndex; i++) gc.move(moveHistory[i]);
      setHistoryIndex(newIndex);
      setGame(new Chess(gc.fen()));
      setLastMoveSquares(null); setArrow([]); playSFX("move");
    }
  };

  const resetGame = () => {
    const ng = new Chess();
    setGame(ng); setMoveHistory([]); setBestMove(""); setLastMoveSquares(null);
    setGameOver(false); setWinner(""); setAiHint(""); setIsBotThinking(false);
    setOzarRage(false); setSelectedSquare(null); setArrow([]); setHistoryIndex(-1);
    isProcessingRef.current = false;
    if (appState === "PLAYING_BOT" && userColor === "black") setTimeout(() => runBotMove(ng.fen()), 500);
    if (appState === "PLAYING_ANALYSIS") setTimeout(() => refreshHint(ng), 300);
  };

  const startAnalysisMode = (color: "white" | "black") => {
    setUserColor(color); setAppState("PLAYING_ANALYSIS");
    const ng = new Chess();
    setGame(ng); setMoveHistory([]); setBestMove(""); setLastMoveSquares(null);
    setGameOver(false); setWinner(""); setAiHint(""); setIsBotThinking(false);
    setOzarRage(false); setSelectedSquare(null); setArrow([]); setHistoryIndex(-1);
    isProcessingRef.current = false;
    setTimeout(() => refreshHint(ng), 300);
    if (!isMusicOn) toggleMusic();
  };

  const startBotMode = () => {
    setAppState("PLAYING_BOT");
    const ng = new Chess();
    setGame(ng); setMoveHistory([]); setBestMove(""); setLastMoveSquares(null);
    setGameOver(false); setWinner(""); setAiHint(""); setIsBotThinking(false);
    setOzarRage(false); setSelectedSquare(null); setArrow([]); setHistoryIndex(-1);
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
      s[bestMove.substring(2, 4)] = { backgroundColor: "rgba(255, 0, 0, 0.5)" }; 
    }
    if (selectedSquare) s[selectedSquare] = { backgroundColor: "rgba(255, 255, 0, 0.5)" };
    return s;
  };

  if (appState === "MAIN_MENU") {
    return (
      <div style={{ ...bgStyle(bgMenu), position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", zIndex: 10 }}>
          <div style={{ fontSize: "60px", color: "#d4af37", filter: "drop-shadow(0 0 10px rgba(212, 175, 55, 0.5))", marginBottom: "10px" }}>♞</div>
          <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "10px", flexWrap: "wrap", justifyContent: "center" }}>
            <div style={{ height: "1px", width: "60px", background: "linear-gradient(90deg, transparent, #d4af37)" }}></div>
            <h1 style={{ color: "#d4af37", margin: 0, fontSize: isMobile ? "2rem" : "3.5rem", letterSpacing: "5px", fontFamily: "'Cinzel', serif", textShadow: "0 0 20px rgba(212, 175, 55, 0.3)" }}>RAHMAN</h1>
            <div style={{ height: "1px", width: "60px", background: "linear-gradient(90deg, #d4af37, transparent)" }}></div>
          </div>
          <h2 style={{ color: "#e0e0e0", margin: "0 0 20px 0", fontSize: "1.8rem", letterSpacing: "12px", fontWeight: "300", textAlign: "center" }}>CHESS AI</h2>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", border: "1px solid #444", padding: "6px 16px", borderRadius: "20px", background: "rgba(0,0,0,0.5)", marginBottom: "40px" }}>
            <span style={{ color: sfReady ? "#00ff00" : "#ffa500", fontSize: "12px" }}>●</span>
            <span style={{ color: "#ccc", fontSize: "0.9rem" }}>{sfReady ? "Stockfish Ready" : "Loading Engine..."}</span>
          </div>
          <div style={{ width: isMobile ? "90%" : "400px", display: "flex", flexDirection: "column", gap: "15px" }}>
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
        <div style={{ ...menuCard, width: isMobile ? "90%" : "400px" }}>
          <h2 style={{ color: "#d4af37", marginTop: 0, textAlign: "center" }}>Kamu Mau Jadi Apa?</h2>
          <p style={{ color: "#ccc", fontSize: "0.9rem", marginBottom: "20px", textAlign: "center" }}>Hint "langkah terbaik" hanya muncul untuk warna yang kamu pilih.</p>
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
        <div style={{ ...menuCard, width: isMobile ? "90%" : "400px" }}>
          <h2 style={{ color: "#d4af37", marginTop: 0, textAlign: "center" }}>Pilih Lawan</h2>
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
            <button onClick={startBotMode} style={{ ...btnStyle, flex: 2 }} disabled={!sfReady}>{sfReady ? "Mulai Lawan OzarEmyu!" : "Loading..."}</button>
          </div>
        </div>
      </div>
    );
  }

  const userTurnBool = isUserTurn(game);
  const isDraw = winner.includes("REMIS");
  const currentBg = appState === "PLAYING_ANALYSIS" ? bgMenuAnalisis : appState === "PLAYING_BOT" ? bgOzarEmyu : bgImage;

  return (
    <div style={{ ...bgStyle(currentBg), flexDirection: "column", padding: isMobile ? "10px" : "20px 40px", position: "relative", overflowY: "auto" }}>
      <header style={{ textAlign: "center", marginBottom: isMobile ? "10px" : "30px", width: "100%" }}>
        <div style={{ fontSize: "30px", color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37", marginBottom: "5px" }}>♛</div>
        <h1 style={{ color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37", margin: 0, fontSize: isMobile ? "1.5rem" : "2.5rem", fontFamily: "'Cinzel', serif", letterSpacing: "2px", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
          <span style={{ height: "1px", width: isMobile ? "20px" : "80px", background: `linear-gradient(90deg, transparent, ${appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37"})` }}></span>
          RAHMAN CHESS AI
          <span style={{ height: "1px", width: isMobile ? "20px" : "80px", background: `linear-gradient(90deg, ${appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37"}, transparent)` }}></span>
        </h1>
        <p style={{ color: "#aaa", margin: "5px 0 0 0", letterSpacing: "2px", fontSize: "0.75rem" }}>
          {appState === "PLAYING_ANALYSIS" ? `ANALYSIS MODE • ${userColor.toUpperCase()} TO MOVE` : "BOT MODE • OZAREMYU"}
        </p>
        <button onClick={toggleMusic} style={{ background: "rgba(0,0,0,0.5)", border: "1px solid #555", color: isMusicOn ? "#d4af37" : "#888", padding: "5px 15px", borderRadius: "15px", cursor: "pointer", marginTop: "10px", fontSize: "0.8rem" }}>
          {isMusicOn ? "🔊 Musik ON" : "🔇 Musik OFF"}
        </button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "300px 1fr 300px", gap: "20px", width: "100%", maxWidth: "1300px", alignItems: "stretch", margin: "0 auto" }}>
        
        {isMobile && (
          <div style={{ ...panelStyle, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "15px", background: appState === "PLAYING_BOT" ? "rgba(30, 0, 0, 0.8)" : undefined, border: appState === "PLAYING_BOT" ? "1px solid #ff0000" : undefined }}>
            <div style={{ color: appState === "PLAYING_BOT" ? "#ff0000" : "#d4af37", fontWeight: "bold" }}>
              {appState === "PLAYING_BOT" ? (isBotThinking ? "OzarEmyu Berpikir..." : "Status Bot") : "Coach"}
            </div>
            <div style={{ color: "#fff", fontWeight: "bold" }}>{game.turn() === "w" ? "Putih" : "Hitam"}</div>
          </div>
        )}

        {!isMobile && (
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
                <button onClick={() => autoMove()} style={btnOutlineGoldStyle}>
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
        )}

        <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
          <div style={{ position: "relative", width: isMobile ? "100%" : "650px", maxWidth: "650px", aspectRatio: "1/1", display: "flex", justifyContent: "center", alignItems: "center" }}>
            {appState === "PLAYING_BOT" && (
              <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", backgroundImage: `url(${papanOzarEmyu})`, backgroundSize: "contain", backgroundPosition: "center", backgroundRepeat: "no-repeat", zIndex: 0 }} />
            )}
            <div style={{ position: "relative", zIndex: 1, width: isMobile ? "90%" : "480px", aspectRatio: "1/1", display: "flex", justifyContent: "center", alignItems: "center" }}>
              <ChessboardAny
                position={game.fen()}
                onPieceDrop={(source: string, target: string) => onDrop({ sourceSquare: source, targetSquare: target })}
                onSquareClick={handleSquareClick}
                boardWidth={isMobile ? window.innerWidth * 0.85 : 480} 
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

        {isMobile && appState === "PLAYING_ANALYSIS" && (
           <div style={{ ...panelStyle, display: "flex", flexDirection: "column", padding: "15px" }}>
             <p style={{ margin: "0 0 10px 0", fontSize: "0.9rem", color: "#eee", textAlign: "center" }}>{aiHint || "Silakan jalanin langkahmu..."}</p>
             <button onClick={() => autoMove()} style={{ ...btnOutlineGoldStyle, padding: "8px" }}>
               💡 Langkah Terbaik
             </button>
           </div>
        )}

        {!isMobile && (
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
        )}
      </div>

      <div style={{ marginTop: isMobile ? "15px" : "30px", display: "flex", justifyContent: "center", gap: "5px", background: "rgba(20, 20, 20, 0.9)", padding: isMobile ? "10px" : "15px 30px", borderRadius: "50px", border: `1px solid ${appState === "PLAYING_BOT" ? "rgba(255, 0, 0, 0.3)" : "rgba(212, 175, 55, 0.3)"}`, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", marginBottom: "20px", flexWrap: "wrap" }}>
        <button onClick={undoMove} style={{ ...btnBottomBarStyle, fontSize: isMobile ? "0.8rem" : "1rem" }} disabled={historyIndex < 0}>
          <span style={{ fontSize: "1.2rem" }}>↩</span> {isMobile ? "" : "Sebelumnya"}
        </button>
        <div style={{ width: "1px", background: "#444" }}></div>
        <button onClick={redoMove} style={{ ...btnBottomBarStyle, fontSize: isMobile ? "0.8rem" : "1rem" }} disabled={historyIndex >= moveHistory.length - 1}>
          <span style={{ fontSize: "1.2rem" }}>↪</span> {isMobile ? "" : "Selanjutnya"}
        </button>
        <div style={{ width: "1px", background: "#444" }}></div>
        <button onClick={resetGame} style={{ ...btnBottomBarStyle, fontSize: isMobile ? "0.8rem" : "1rem" }}>
          <span style={{ fontSize: "1.2rem" }}>🔄</span> {isMobile ? "" : "New Game"}
        </button>
        <div style={{ width: "1px", background: "#444" }}></div>
        <button onClick={() => setAppState("MAIN_MENU")} style={{ ...btnBottomBarStyle, fontSize: isMobile ? "0.8rem" : "1rem" }}>
          <span style={{ fontSize: "1.2rem" }}>🏠</span> {isMobile ? "" : "Menu"}
        </button>
      </div>

      {gameOver && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.85)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", zIndex: 1000, backdropFilter: "blur(5px)", padding: "20px", overflowY: "auto" }}>
          <h1 style={{ color: isDraw ? "#ffeb3b" : ozarRage ? "#ff0000" : "#d4af37", fontSize: isMobile ? "2.5rem" : "3.5rem", margin: "0 0 10px 0", textShadow: "0 0 20px rgba(0,0,0,0.5)", textAlign: "center" }}>
            {isDraw ? "GAME OVER" : ozarRage ? "OZAREMYU KALAH!" : "GAME OVER"}
          </h1>
          <p style={{ fontSize: isMobile ? "1.2rem" : "1.5rem", color: "#fff", margin: "0 0 30px 0", textAlign: "center" }}>
            {isDraw ? <strong style={{ color: "#ffeb3b" }}>REMIS (SERI)</strong> : <>Pemenang: <strong style={{ color: "#d4af37" }}>{winner}</strong></>}
          </p>

          <div style={{ background: "#262421", borderRadius: "12px", width: "100%", maxWidth: "400px", padding: "20px", border: "1px solid #444", color: "#fff", boxShadow: "0 10px 30px rgba(0,0,0,0.8)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #444", paddingBottom: "10px" }}>
              <h2 style={{ margin: 0, fontSize: "1.1rem", color: "#e0e0e0" }}>📊 Ulasan Permainan</h2>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
              <div style={{ textAlign: "center", flex: 1 }}>
                <div style={{ color: "#aaa", marginBottom: "5px", fontSize: "0.9rem" }}>Akurasi</div>
                <div style={{ background: "#fff", color: "#000", padding: "10px", borderRadius: "8px", fontSize: "1.2rem", fontWeight: "bold" }}>
                  95.5
                </div>
              </div>
              <div style={{ width: "15px" }}></div>
              <div style={{ textAlign: "center", flex: 1 }}>
                <div style={{ color: "#aaa", marginBottom: "5px", fontSize: "0.9rem" }}>Akurasi Lawan</div>
                <div style={{ background: "#444", color: "#fff", padding: "10px", borderRadius: "8px", fontSize: "1.2rem", fontWeight: "bold" }}>
                  92.1
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", marginTop: "25px", flexDirection: isMobile ? "column" : "row" }}>
              <button onClick={resetGame} style={{ ...btnStyle, flex: 1 }}>Main Lagi</button>
              <button onClick={() => setAppState("MAIN_MENU")} style={{ ...btnSecondaryStyle, flex: 1 }}>Menu Utama</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const bgStyle = (img: string, extra: CSSProperties = {}): CSSProperties => ({
  backgroundColor: "#0d0d0d", backgroundImage: img ? `url(${img})` : "none", backgroundSize: "cover",
  backgroundPosition: "center", backgroundAttachment: "fixed", minHeight: "100vh", width: "100vw",
  display: "flex", justifyContent: "center", alignItems: "center", color: "#e0e0e0", 
  fontFamily: "sans-serif", ...extra,
});

const menuCard: CSSProperties = { background: "rgba(26, 26, 26, 0.95)", backdropFilter: "blur(10px)", padding: "40px", borderRadius: "16px", border: "1px solid #d4af37", width: "400px", textAlign: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.8)" };
const panelStyle: CSSProperties = { background: "linear-gradient(135deg, rgba(20, 20, 20, 0.95), rgba(10, 10, 10, 0.95))", padding: "20px", borderRadius: "12px", border: "1px solid rgba(212, 175, 55, 0.3)", boxShadow: "0 4px 20px rgba(0,0,0,0.5)" };
const btnStyle: CSSProperties = { background: "linear-gradient(90deg, #d4af37, #e8c84a)", color: "#111", border: "none", borderRadius: "8px", padding: "10px 20px", fontWeight: "bold", cursor: "pointer", fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center" };
const btnSecondaryStyle: CSSProperties = { background: "rgba(0,0,0,0.6)", color: "#e0e0e0", border: "1px solid #555", borderRadius: "8px", padding: "10px 20px", fontWeight: "bold", cursor: "pointer", fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center" };
const btnActiveStyle: CSSProperties = { ...btnStyle, boxShadow: "0 0 10px rgba(212, 175, 55, 0.4)" };
const btnOutlineGoldStyle: CSSProperties = { background: "rgba(212, 175, 55, 0.05)", color: "#d4af37", border: "1px solid #d4af37", borderRadius: "8px", padding: "10px 15px", fontWeight: "bold", cursor: "pointer", width: "100%", transition: "all 0.3s ease" };
const btnBottomBarStyle: CSSProperties = { background: "transparent", color: "#d4af37", border: "none", display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "1rem", padding: "5px 15px", transition: "color 0.2s" };