import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const app = express();
app.use(cors());

// Serve static files from dist if in production (optional for local dev but good for final)
// For now we just focus on the API/Socket part.

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", // Allow all for local dev simplicity
    methods: ["GET", "POST"]
  }
});

// Game State
let gameState = {
  players: [], // { id: 'socketid', name: 'Bob', balance: 1000, currentBet: 0 }
  pot: 0,
  logs: [],
  gameStarted: false,
  buyIn: 1000
};

const addLog = (message) => {
  const entry = {
    message,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
  gameState.logs = [entry, ...gameState.logs].slice(0, 10);
};

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Send initial state
  socket.emit('game_state', gameState);

  socket.on('join_game', ({ name, buyIn }) => {
    // If first player, set buyIn preference
    if (gameState.players.length === 0) {
        gameState.buyIn = buyIn;
    }

    const newPlayer = {
      id: socket.id,
      name: name || `Player ${socket.id.substr(0, 4)}`,
      balance: gameState.buyIn,
      currentBet: 0
    };
    gameState.players.push(newPlayer);
    addLog(`${newPlayer.name} joined the table.`);
    io.emit('game_state', gameState);
  });

  socket.on('start_game', () => {
    gameState.gameStarted = true;
    addLog("Game started!");
    io.emit('game_state', gameState);
  });

  socket.on('place_bet', ({ amount }) => {
    const player = gameState.players.find(p => p.id === socket.id);
    if (player && amount > 0 && player.balance >= amount) {
      player.balance -= amount;
      player.currentBet += amount; // Track round betting if we wanted to implemented phases
      gameState.pot += amount;
      addLog(`${player.name} bet ${amount}`);
      io.emit('game_state', gameState);
      // Emit sound event specifically
      io.emit('play_sound', 'bet');
    }
  });

  socket.on('win_pot', () => {
    const player = gameState.players.find(p => p.id === socket.id);
    if (player && gameState.pot > 0) {
      player.balance += gameState.pot;
      addLog(`${player.name} won the pot of ${gameState.pot}!`);
      gameState.pot = 0;
      io.emit('game_state', gameState);
      io.emit('play_sound', 'win');
    }
  });

  socket.on('reset_game', () => {
    gameState.players.forEach(p => {
        p.balance = gameState.buyIn;
        p.currentBet = 0;
    });
    gameState.pot = 0;
    gameState.logs = [];
    gameState.gameStarted = false;
    addLog("Game reset.");
    io.emit('game_state', gameState);
  });

  socket.on('leave_game', () => {
      const p = gameState.players.find(pl => pl.id === socket.id);
      if (p) {
        gameState.players = gameState.players.filter(pl => pl.id !== socket.id);
        addLog(`${p.name} left the table.`);
        if (gameState.players.length === 0) {
            gameState.gameStarted = false;
            gameState.pot = 0;
        }
        io.emit('game_state', gameState);
      }
  });

  socket.on('disconnect', () => {
    const p = gameState.players.find(pl => pl.id === socket.id);
    if (p) {
        gameState.players = gameState.players.filter(pl => pl.id !== socket.id);
        addLog(`${p.name} disconnected.`);
        io.emit('game_state', gameState);
    }
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
