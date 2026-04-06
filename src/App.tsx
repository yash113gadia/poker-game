import { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { io, Socket } from 'socket.io-client';
import { Chip, ChipStack } from './components/Chip';
import { playBetSound, playWinSound, playChipSound } from './utils/sound';

// Connect to the backend server
const socket: Socket = io('http://localhost:3001');

interface Player {
  id: string;
  name: string;
  balance: number;
}

interface LogEntry {
  message: string;
  timestamp: string;
}

interface GameState {
    players: Player[];
    pot: number;
    logs: LogEntry[];
    gameStarted: boolean;
    buyIn: number;
}

function App() {
  const [gameState, setGameState] = useState<GameState>({
      players: [],
      pot: 0,
      logs: [],
      gameStarted: false,
      buyIn: 1000
  });
  
  const [myPlayerName, setMyPlayerName] = useState('');
  const [betAmounts, setBetAmounts] = useState<Record<string, number>>({});
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isJoined, setIsJoined] = useState(false);

  useEffect(() => {
    socket.on('connect', () => {
        console.log('Connected to server:', socket.id);
    });

    socket.on('game_state', (newState: GameState) => {
        setGameState(newState);
        // Check if I am in the list of players to set "joined" state
        const amIIn = newState.players.some(p => p.id === socket.id);
        setIsJoined(amIIn);
    });

    socket.on('play_sound', (type: string) => {
        if (!soundEnabled) return;
        if (type === 'bet') playBetSound();
        if (type === 'win') {
            playWinSound();
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#FFD700', '#FFA500', '#FFFFFF']
            });
        }
    });

    return () => {
        socket.off('connect');
        socket.off('game_state');
        socket.off('play_sound');
    };
  }, [soundEnabled]);

  const joinGame = () => {
    if (myPlayerName.trim()) {
      socket.emit('join_game', { name: myPlayerName.trim(), buyIn: gameState.buyIn });
      if (soundEnabled) playChipSound();
    }
  };

  const leaveGame = () => {
      socket.emit('leave_game');
      setIsJoined(false);
  };

  const startGame = () => {
      socket.emit('start_game');
  };

  const handleBet = (amount: number) => {
    if (amount > 0) {
      socket.emit('place_bet', { amount });
      setBetAmounts({ ...betAmounts, [socket.id]: 0 }); // Clear my input
    }
  };

  const handleWin = () => {
      socket.emit('win_pot');
  };

  const resetGame = () => {
    if (confirm("Reset everything for all players?")) {
      socket.emit('reset_game');
    }
  };

  // Derived state
  const myPlayer = gameState.players.find(p => p.id === socket.id);

  if (!gameState.gameStarted) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
        {/* Decorative Background */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-500 rounded-full blur-3xl translate-x-[-50%] translate-y-[-50%]" />
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500 rounded-full blur-3xl translate-x-[50%] translate-y-[50%]" />
        </div>

        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-800/80 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-full max-w-md border border-slate-700 relative z-10"
        >
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-emerald-500/50">
                <Chip value={100} size="md" />
            </div>
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">
              Poker Night
            </h1>
            <p className="text-slate-400 mt-2">Multiplayer Lobby</p>
          </div>
          
          <div className="space-y-6">
            {!isJoined ? (
                <div className="flex gap-2">
                <input 
                    type="text" 
                    placeholder="Your Name"
                    value={myPlayerName}
                    onChange={(e) => setMyPlayerName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && joinGame()}
                    className="flex-1 bg-slate-900/50 border border-slate-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-white placeholder-slate-500"
                />
                <button 
                    onClick={joinGame}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-bold shadow-lg shadow-emerald-900/20 transition-all active:scale-95"
                >
                    Join
                </button>
                </div>
            ) : (
                <div className="text-center p-4 bg-emerald-900/30 rounded-lg border border-emerald-500/30">
                    <p className="text-emerald-400 font-bold">You have joined as {myPlayer?.name}</p>
                    <p className="text-xs text-emerald-600 mt-1">Waiting for host to start...</p>
                </div>
            )}

            <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
              <h3 className="text-xs font-bold text-slate-500 uppercase">Players in Lobby ({gameState.players.length})</h3>
              <AnimatePresence>
              {gameState.players.map(player => (
                <motion.div 
                    key={player.id} 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex justify-between items-center bg-slate-700/50 p-3 rounded-lg border border-slate-600/50"
                >
                  <span className="font-semibold text-slate-200 flex items-center gap-2">
                      {player.name}
                      {player.id === socket.id && <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1 rounded">YOU</span>}
                  </span>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>

            <button 
              disabled={gameState.players.length < 2}
              onClick={startGame}
              className="w-full py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 rounded-xl font-bold text-lg shadow-xl shadow-emerald-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Start Game
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-900 text-white overflow-hidden flex flex-col items-center justify-center p-4 relative">
        {/* Room Background Texture */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-wood.png')] opacity-30 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/60 pointer-events-none" />

      {/* Header controls */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50">
        <button 
            onClick={leaveGame}
            className="bg-stone-800/80 hover:bg-stone-700 text-stone-300 px-4 py-2 rounded-full text-sm font-bold backdrop-blur border border-stone-600 transition-colors"
        >
          Leave
        </button>
        
        {/* Player Info Badge (Top Center) */}
        {myPlayer && (
            <div className="bg-emerald-900/80 border border-emerald-500/50 px-4 py-2 rounded-full backdrop-blur flex items-center gap-2 shadow-xl">
                 <span className="text-emerald-200 text-sm font-bold">{myPlayer.name}</span>
                 <div className="h-4 w-[1px] bg-emerald-700"></div>
                 <span className="text-white font-mono font-bold">${myPlayer.balance}</span>
            </div>
        )}

        <div className="flex gap-2">
        <button 
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="bg-stone-800/80 hover:bg-stone-700 text-stone-300 px-3 py-2 rounded-full text-lg font-bold backdrop-blur border border-stone-600 transition-colors"
            title={soundEnabled ? "Mute Sound" : "Enable Sound"}
        >
          {soundEnabled ? '🔊' : '🔇'}
        </button>
        <button 
          onClick={resetGame}
          className="bg-red-900/50 hover:bg-red-900/80 text-red-200 px-4 py-2 rounded-full text-sm font-bold backdrop-blur border border-red-800/50 transition-colors"
        >
          Reset
        </button>
        </div>
      </div>

      {/* The Poker Table */}
      <div className="relative w-full max-w-6xl aspect-[2/1] md:aspect-[2.5/1] bg-[#2e5c3e] rounded-[100px] border-[16px] border-[#3f2e22] shadow-[0_0_50px_rgba(0,0,0,0.6),inset_0_0_100px_rgba(0,0,0,0.6)] flex items-center justify-center mx-auto my-auto">
        {/* Felt Texture */}
        <div className="absolute inset-0 rounded-[84px] opacity-40 bg-[url('https://www.transparenttextures.com/patterns/felt.png')]" />
        
        {/* Center Pot Area */}
        <div className="relative z-10 flex flex-col items-center justify-center p-8 bg-black/10 rounded-full border border-white/5 backdrop-blur-sm min-w-[200px]">
            <span className="text-emerald-200/60 font-bold uppercase tracking-widest text-sm mb-2">Current Pot</span>
            <div className="text-5xl font-black text-white drop-shadow-md font-mono flex items-center gap-3">
                <span>${gameState.pot}</span>
            </div>
            {gameState.pot > 0 && (
                <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="mt-4"
                >
                    <ChipStack amount={gameState.pot} />
                </motion.div>
            )}
        </div>

        {/* Players distributed around the table */}
        <div className="absolute inset-0 p-4 md:p-12 grid grid-cols-3 grid-rows-2 gap-4 pointer-events-none">
             {gameState.players.map((player, index) => {
                 let posClass = "";
                 if (index === 0) posClass = "row-start-1 col-start-1 self-start justify-self-start";
                 if (index === 1) posClass = "row-start-1 col-start-2 self-start justify-self-center";
                 if (index === 2) posClass = "row-start-1 col-start-3 self-start justify-self-end";
                 if (index === 3) posClass = "row-start-2 col-start-1 self-end justify-self-start";
                 if (index === 4) posClass = "row-start-2 col-start-2 self-end justify-self-center";
                 if (index === 5) posClass = "row-start-2 col-start-3 self-end justify-self-end";
                 if (index > 5) posClass = "hidden"; 

                 const isMe = player.id === socket.id;

                 return (
                    <div key={player.id} className={`${posClass} pointer-events-auto`}>
                        <PlayerSeat 
                            player={player} 
                            isMe={isMe}
                            betAmount={betAmounts[player.id] || 0}
                            onBetChange={(amt: number) => setBetAmounts({ ...betAmounts, [player.id]: amt })}
                            onBet={() => handleBet(betAmounts[player.id])}
                            onWin={handleWin}
                            canWin={gameState.pot > 0 && isMe}
                        />
                    </div>
                 );
             })}
        </div>
      </div>

      {/* Logs/Actions Log Overlay */}
      <div className="absolute bottom-4 left-4 bg-black/40 backdrop-blur-md p-3 rounded-lg border border-white/10 max-w-xs pointer-events-none">
          {gameState.logs.map((log, i) => (
              <div key={i} className="text-xs text-slate-300 font-mono mb-1 last:mb-0">
                  <span className="opacity-50 mr-2">{log.timestamp}</span>
                  {log.message}
              </div>
          ))}
      </div>
    </div>
  );
}

// Sub-component for Player Seat
function PlayerSeat({ player, isMe, betAmount, onBetChange, onBet, onWin, canWin }: any) {
    return (
        <div className="relative group">
            {/* Player Card */}
            <div className={`bg-slate-800/90 backdrop-blur border-2 ${isMe ? 'border-amber-400' : 'border-slate-600'} rounded-xl p-4 w-64 shadow-2xl relative z-20 transition-transform hover:scale-105`}>
                <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-lg text-slate-100 truncate flex items-center gap-2">
                        {player.name}
                        {isMe && <span className="text-[10px] bg-amber-500 text-black px-1 rounded font-bold">ME</span>}
                    </h3>
                    <div className="bg-slate-950 px-2 py-1 rounded text-emerald-400 font-mono font-bold">
                        ${player.balance}
                    </div>
                </div>

                {isMe ? (
                    <div className="flex gap-2">
                        <input 
                            type="number" 
                            value={betAmount || ''}
                            onChange={(e) => onBetChange(Number(e.target.value))}
                            placeholder="Bet"
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm focus:outline-none focus:border-emerald-500 transition-colors text-white"
                        />
                        <button 
                            onClick={onBet}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded text-sm font-bold shadow-lg shadow-emerald-900/50 transition-colors"
                        >
                            BET
                        </button>
                    </div>
                ) : (
                    <div className="h-8 flex items-center justify-center text-slate-500 text-xs italic">
                        Waiting for action...
                    </div>
                )}

                {/* Win Button (Only visible for ME if I can win) */}
                {canWin && (
                    <button 
                        onClick={onWin}
                        className="absolute -top-3 -right-3 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-lg transition-all bg-amber-500 text-amber-900 scale-100 animate-bounce"
                        title="Claim Pot"
                    >
                        🏆
                    </button>
                )}
            </div>

            {/* Chips visuals next to player? Maybe just keep them in the UI logic for now. 
                Could add a pile of chips here representing their current stack. */}
            <div className="absolute -left-12 top-1/2 -translate-y-1/2 hidden md:block opacity-80 pointer-events-none">
                 <ChipStack amount={player.balance} />
            </div>
        </div>
    )
}

export default App;