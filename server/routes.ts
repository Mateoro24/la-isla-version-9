import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

// Game room interface
interface GameRoom {
  id: string;
  hostId: string;
  hostName: string;
  numTeams: number;
  playersPerTeam: number;
  totalPlanks: number;
  players: Array<{
    id: string;
    name: string;
    isHost: boolean;
  }>;
  status: 'waiting' | 'playing' | 'finished';
  createdAt: Date;
  maxPlayers: number;
  currentPlayers: number;
  gameState?: {
    currentTurnIndex: number;
    currentPlayerId: string;
    currentRound: number;
    turnOrder: string[];
    teams: Array<{
      id: string;
      color: string;
      planksToIsland: number;
      distanceToIsland: number;
      players: string[];
    }>;
    diceHistory: Array<{
      playerId: string;
      playerName: string;
      diceValue: number;
      effect: string;
      timestamp: Date;
    }>;
    winningTeam?: string;
    pendingDiceEffect?: {
      diceResult: number;
      needsTeamSelection: boolean;
      selectionType: 'steal' | 'give' | 'switch' | 'donate' | null;
      availableTeams: string[];
      currentPlayerId: string;
    } | null;
    restartProposal?: {
      proposedBy: string;
      votes: Array<{
        playerId: string;
        playerName: string;
        vote: 'yes' | 'no' | 'pending';
      }>;
      status: 'pending' | 'approved' | 'rejected';
    } | null;
  };
}

// In-memory storage for game rooms
const gameRooms = new Map<string, GameRoom>();

export async function registerRoutes(app: Express): Promise<Server> {
  // Generate unique room ID
  const generateRoomId = (): string => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  // Create new game room
  app.post('/api/rooms/create', (req, res) => {
    try {
      const { hostId, hostName, numTeams, playersPerTeam } = req.body;
      
      if (!hostId || !hostName || !numTeams || !playersPerTeam) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      if (numTeams < 3 || numTeams > 6) {
        return res.status(400).json({ error: 'Teams must be between 3 and 6' });
      }

      if (playersPerTeam < 2 || playersPerTeam > 4) {
        return res.status(400).json({ error: 'Players per team must be between 2 and 4' });
      }

      const roomId = generateRoomId();
      const maxPlayers = numTeams * playersPerTeam;
      const totalPlanks = 8; // Always 8 planks required to win regardless of number of teams

      const room: GameRoom = {
        id: roomId,
        hostId,
        hostName,
        numTeams,
        playersPerTeam,
        totalPlanks,
        players: [{
          id: hostId,
          name: hostName,
          isHost: true
        }],
        status: 'waiting',
        createdAt: new Date(),
        maxPlayers,
        currentPlayers: 1
      };

      gameRooms.set(roomId, room);

      res.json({
        success: true,
        room: {
          id: roomId,
          numTeams,
          playersPerTeam,
          totalPlanks,
          maxPlayers,
          currentPlayers: 1
        }
      });
    } catch (error) {
      console.error('Error creating room:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get list of available rooms
  app.get('/api/rooms/list', (req, res) => {
    try {
      const availableRooms = Array.from(gameRooms.values())
        .filter(room => room.status === 'waiting' && room.currentPlayers < room.maxPlayers)
        .map(room => ({
          id: room.id,
          hostName: room.hostName,
          numTeams: room.numTeams,
          playersPerTeam: room.playersPerTeam,
          totalPlanks: room.totalPlanks,
          currentPlayers: room.currentPlayers,
          maxPlayers: room.maxPlayers,
          createdAt: room.createdAt
        }));

      res.json({ rooms: availableRooms });
    } catch (error) {
      console.error('Error listing rooms:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Join a room
  app.post('/api/rooms/:roomId/join', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId, playerName } = req.body;

      if (!playerId || !playerName) {
        return res.status(400).json({ error: 'Missing player information' });
      }

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      if (room.status !== 'waiting') {
        return res.status(400).json({ error: 'Room is not accepting new players' });
      }

      if (room.currentPlayers >= room.maxPlayers) {
        return res.status(400).json({ error: 'Room is full' });
      }

      // Check if player already in room
      if (room.players.some(p => p.id === playerId)) {
        return res.status(400).json({ error: 'Player already in room' });
      }

      // Add player to room
      room.players.push({
        id: playerId,
        name: playerName,
        isHost: false
      });
      room.currentPlayers = room.players.length;

      gameRooms.set(roomId, room);

      res.json({
        success: true,
        room: {
          id: room.id,
          players: room.players,
          currentPlayers: room.currentPlayers,
          maxPlayers: room.maxPlayers
        }
      });
    } catch (error) {
      console.error('Error joining room:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get room details
  app.get('/api/rooms/:roomId', (req, res) => {
    try {
      const { roomId } = req.params;
      const room = gameRooms.get(roomId);
      
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      res.json({
        id: room.id,
        hostName: room.hostName,
        numTeams: room.numTeams,
        playersPerTeam: room.playersPerTeam,
        totalPlanks: room.totalPlanks,
        players: room.players,
        currentPlayers: room.currentPlayers,
        maxPlayers: room.maxPlayers,
        status: room.status,
        gameState: room.gameState
      });
    } catch (error) {
      console.error('Error getting room:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Start game (host only)
  app.post('/api/rooms/:roomId/start', (req, res) => {
    try {
      const { roomId } = req.params;
      const { hostId } = req.body;

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      if (room.hostId !== hostId) {
        return res.status(403).json({ error: 'Only host can start the game' });
      }

      if (room.currentPlayers < room.maxPlayers) {
        return res.status(400).json({ error: 'Not enough players to start' });
      }

      // Initialize game state
      const teamColors = ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Púrpura', 'Naranja'];
      const teams = Array.from({ length: room.numTeams }, (_, index) => ({
        id: `team-${index + 1}`,
        color: teamColors[index] || `Equipo${index + 1}`,
        planksToIsland: 0,
        distanceToIsland: room.totalPlanks,
        players: room.players
          .filter((_, playerIndex) => Math.floor(playerIndex / room.playersPerTeam) === index)
          .map(p => p.id)
      }));

      // Create turn order (round-based: A players first, then B players, etc.)
      const turnOrder: string[] = [];
      for (let playerIndex = 0; playerIndex < room.playersPerTeam; playerIndex++) {
        for (let teamIndex = 0; teamIndex < room.numTeams; teamIndex++) {
          const playerInTeam = room.players[teamIndex * room.playersPerTeam + playerIndex];
          if (playerInTeam) {
            turnOrder.push(playerInTeam.id);
          }
        }
      }

      // Host always starts first in online games
      const hostIndex = turnOrder.findIndex(id => id === room.hostId);
      const randomStartIndex = hostIndex >= 0 ? hostIndex : 0;
      
      console.log('Created turn order:', turnOrder);
      console.log('Random starting player index:', randomStartIndex);
      console.log('Starting player:', turnOrder[randomStartIndex]);
      console.log('Players in room:', room.players.map(p => ({ id: p.id, name: p.name })));

      room.status = 'playing';
      room.gameState = {
        currentTurnIndex: randomStartIndex,
        currentPlayerId: turnOrder[randomStartIndex],
        currentRound: 1,
        turnOrder,
        teams,
        diceHistory: []
      };

      gameRooms.set(roomId, room);

      res.json({ 
        success: true,
        gameState: room.gameState
      });
    } catch (error) {
      console.error('Error starting game:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Roll dice in online game with team selection support
  app.post('/api/rooms/:roomId/roll-dice', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId, diceValue } = req.body;

      if (!playerId || !diceValue) {
        return res.status(400).json({ error: 'Missing playerId or diceValue' });
      }

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      if (room.status !== 'playing' || !room.gameState) {
        return res.status(400).json({ error: 'Game not in playing state' });
      }

      // Verify it's the current player's turn
      if (room.gameState.currentPlayerId !== playerId) {
        return res.status(400).json({ error: 'Not your turn' });
      }

      // Clear any existing pending dice effect
      room.gameState.pendingDiceEffect = null;

      // Apply dice effect logic
      const currentTeam = room.gameState.teams.find(team => team.players.includes(playerId));
      if (!currentTeam) {
        return res.status(400).json({ error: 'Player team not found' });
      }

      let effectMessage = "";
      const newTeams = [...room.gameState.teams];
      let needsTeamSelection = false;
      let selectionType: 'steal' | 'give' | 'switch' | 'donate' | null = null;
      let availableTeams: string[] = [];

      // Handle dice effects with team selection support
      switch (diceValue) {
        case 1: // Add plank to island
          currentTeam.planksToIsland = Math.min(
            currentTeam.planksToIsland + 1, 
            room.totalPlanks
          );
          effectMessage = `${room.players.find(p => p.id === playerId)?.name} añadió una tabla a la isla`;
          break;

        case 2: // Steal plank from other team - needs selection
          const teamsWithPlanks = newTeams.filter(t => t.id !== currentTeam.id && t.planksToIsland > 0);
          if (teamsWithPlanks.length > 0) {
            needsTeamSelection = true;
            selectionType = 'steal';
            availableTeams = teamsWithPlanks.map(t => t.id);
            effectMessage = "Esperando selección de equipo para robar tabla";
          } else {
            effectMessage = `${room.players.find(p => p.id === playerId)?.name} no pudo robar tablas (no hay equipos válidos)`;
          }
          break;

        case 3: // Add plank to self and another team - needs selection
          currentTeam.planksToIsland = Math.min(
            currentTeam.planksToIsland + 1, 
            room.totalPlanks
          );
          const otherTeamsForGive = newTeams.filter(t => t.id !== currentTeam.id);
          if (otherTeamsForGive.length > 0) {
            needsTeamSelection = true;
            selectionType = 'give';
            availableTeams = otherTeamsForGive.map(t => t.id);
            effectMessage = "Tu equipo ganó 1 tabla. Esperando selección de equipo para dar tabla adicional";
          }
          break;

        case 4: // Switch total planks with another team - needs selection
          const otherTeamsForSwitch = newTeams.filter(t => t.id !== currentTeam.id);
          if (otherTeamsForSwitch.length > 0) {
            needsTeamSelection = true;
            selectionType = 'switch';
            availableTeams = otherTeamsForSwitch.map(t => t.id);
            effectMessage = "Esperando selección de equipo para intercambiar tablas";
          }
          break;

        case 5: // Lose a plank
          if (currentTeam.planksToIsland > 0) {
            currentTeam.planksToIsland = Math.max(0, currentTeam.planksToIsland - 1);
            effectMessage = `${room.players.find(p => p.id === playerId)?.name} perdió una tabla`;
          } else {
            effectMessage = `${room.players.find(p => p.id === playerId)?.name} no tenía tablas que perder`;
          }
          break;

        case 6: // Give plank to another team - needs selection
          const otherTeamsForDonate = newTeams.filter(t => t.id !== currentTeam.id);
          if (otherTeamsForDonate.length > 0) {
            needsTeamSelection = true;
            selectionType = 'donate';
            availableTeams = otherTeamsForDonate.map(t => t.id);
            effectMessage = "Esperando selección de equipo para donar tabla";
          }
          break;
      }

      // Set pending dice effect if team selection is needed
      if (needsTeamSelection) {
        room.gameState.pendingDiceEffect = {
          diceResult: diceValue,
          needsTeamSelection: true,
          selectionType,
          availableTeams,
          currentPlayerId: playerId
        };
      } else {
        // Add to dice history and advance turn for non-interactive effects
        room.gameState.diceHistory.unshift({
          playerId,
          playerName: room.players.find(p => p.id === playerId)?.name || 'Jugador Desconocido',
          diceValue,
          effect: effectMessage,
          timestamp: new Date()
        });

        // Limit dice history to 20 entries (newest first)
        if (room.gameState.diceHistory.length > 20) {
          room.gameState.diceHistory = room.gameState.diceHistory.slice(0, 20);
        }

        // Update teams
        room.gameState.teams = newTeams;

        // Check for winning team
        const winningTeam = newTeams.find(team => team.planksToIsland >= room.totalPlanks);
        if (winningTeam) {
          room.gameState.winningTeam = winningTeam.id;
          room.status = 'finished';
        }

        // Advance to next player
        const nextTurnIndex = (room.gameState.currentTurnIndex + 1) % room.gameState.turnOrder.length;
        room.gameState.currentTurnIndex = nextTurnIndex;
        room.gameState.currentPlayerId = room.gameState.turnOrder[nextTurnIndex];

        // Check if we completed a round
        if (nextTurnIndex === 0) {
          room.gameState.currentRound += 1;
        }
      }

      gameRooms.set(roomId, room);

      res.json({
        success: true,
        gameState: room.gameState,
        effectMessage
      });
    } catch (error) {
      console.error('Error rolling dice:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Apply selected team effect in online game
  app.post('/api/rooms/:roomId/apply-team-effect', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId, selectedTeamId } = req.body;

      if (!playerId || !selectedTeamId) {
        return res.status(400).json({ error: 'Missing playerId or selectedTeamId' });
      }

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      if (room.status !== 'playing' || !room.gameState) {
        return res.status(400).json({ error: 'Game not in playing state' });
      }

      // Verify there's a pending dice effect
      if (!room.gameState.pendingDiceEffect) {
        return res.status(400).json({ error: 'No pending dice effect' });
      }

      // Verify it's the correct player
      if (room.gameState.pendingDiceEffect.currentPlayerId !== playerId) {
        return res.status(400).json({ error: 'Not your turn' });
      }

      // Verify selected team is available
      if (!room.gameState.pendingDiceEffect.availableTeams.includes(selectedTeamId)) {
        return res.status(400).json({ error: 'Invalid team selection' });
      }

      const currentTeam = room.gameState.teams.find(team => team.players.includes(playerId));
      const selectedTeam = room.gameState.teams.find(team => team.id === selectedTeamId);
      
      if (!currentTeam || !selectedTeam) {
        return res.status(400).json({ error: 'Team not found' });
      }

      const newTeams = [...room.gameState.teams];
      const pendingEffect = room.gameState.pendingDiceEffect;
      let effectMessage = "";

      // Apply the pending dice effect with the selected team
      switch (pendingEffect.selectionType) {
        case 'steal':
          if (selectedTeam.planksToIsland > 0) {
            selectedTeam.planksToIsland = Math.max(0, selectedTeam.planksToIsland - 1);
            currentTeam.planksToIsland = Math.min(
              currentTeam.planksToIsland + 1, 
              room.totalPlanks
            );
            effectMessage = `${room.players.find(p => p.id === playerId)?.name} robó una tabla del equipo ${selectedTeam.color}`;
          } else {
            effectMessage = `${room.players.find(p => p.id === playerId)?.name} no pudo robar tabla (equipo sin tablas)`;
          }
          break;

        case 'give':
          selectedTeam.planksToIsland = Math.min(
            selectedTeam.planksToIsland + 1, 
            room.totalPlanks
          );
          effectMessage = `${room.players.find(p => p.id === playerId)?.name} añadió una tabla para sí mismo y para el equipo ${selectedTeam.color}`;
          break;

        case 'switch':
          const tempPlanks = currentTeam.planksToIsland;
          currentTeam.planksToIsland = selectedTeam.planksToIsland;
          selectedTeam.planksToIsland = tempPlanks;
          effectMessage = `${room.players.find(p => p.id === playerId)?.name} intercambió tablas con el equipo ${selectedTeam.color}`;
          break;

        case 'donate':
          selectedTeam.planksToIsland = Math.min(
            selectedTeam.planksToIsland + 1, 
            room.totalPlanks
          );
          effectMessage = `${room.players.find(p => p.id === playerId)?.name} donó una tabla al equipo ${selectedTeam.color}`;
          break;
      }

      // Add to dice history (newest first)
      room.gameState.diceHistory.unshift({
        playerId,
        playerName: room.players.find(p => p.id === playerId)?.name || 'Jugador Desconocido',
        diceValue: pendingEffect.diceResult,
        effect: effectMessage,
        timestamp: new Date()
      });

      // Limit dice history to 20 entries (newest first)
      if (room.gameState.diceHistory.length > 20) {
        room.gameState.diceHistory = room.gameState.diceHistory.slice(0, 20);
      }

      // Update teams
      room.gameState.teams = newTeams;

      // Clear pending dice effect
      room.gameState.pendingDiceEffect = null;

      // Check for winning team
      const winningTeam = newTeams.find(team => team.planksToIsland >= room.totalPlanks);
      if (winningTeam) {
        room.gameState.winningTeam = winningTeam.id;
        room.status = 'finished';
      }

      // Advance to next player
      const nextTurnIndex = (room.gameState.currentTurnIndex + 1) % room.gameState.turnOrder.length;
      room.gameState.currentTurnIndex = nextTurnIndex;
      room.gameState.currentPlayerId = room.gameState.turnOrder[nextTurnIndex];

      // Check if we completed a round
      if (nextTurnIndex === 0) {
        room.gameState.currentRound += 1;
      }

      gameRooms.set(roomId, room);

      res.json({
        success: true,
        gameState: room.gameState,
        effectMessage
      });
    } catch (error) {
      console.error('Error applying team effect:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Leave room
  app.post('/api/rooms/:roomId/leave', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId } = req.body;

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      // Remove player from room
      room.players = room.players.filter(p => p.id !== playerId);
      room.currentPlayers = room.players.length;

      // If host left, delete room or assign new host
      if (room.hostId === playerId) {
        if (room.players.length === 0) {
          gameRooms.delete(roomId);
          return res.json({ success: true, roomDeleted: true });
        } else {
          // Assign new host
          room.hostId = room.players[0].id;
          room.hostName = room.players[0].name;
          room.players[0].isHost = true;
        }
      }

      gameRooms.set(roomId, room);

      res.json({ success: true });
    } catch (error) {
      console.error('Error leaving room:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Roll dice endpoint for online games
  app.post('/api/rooms/:roomId/roll-dice', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId, diceValue } = req.body;

      const room = gameRooms.get(roomId);
      if (!room || !room.gameState) {
        return res.status(404).json({ error: 'Room or game state not found' });
      }

      // Validate it's the player's turn
      if (room.gameState.currentPlayerId !== playerId) {
        return res.status(400).json({ error: 'Not your turn' });
      }

      // Validate dice value
      if (!diceValue || diceValue < 1 || diceValue > 6) {
        return res.status(400).json({ error: 'Invalid dice value' });
      }

      const player = room.players.find(p => p.id === playerId);
      if (!player) {
        return res.status(404).json({ error: 'Player not found' });
      }

      // Apply dice effect
      const { updatedTeams, effectMessage } = applyDiceEffect(
        diceValue, 
        playerId, 
        room.gameState.teams, 
        room.players
      );

      // Add to history
      const historyEntry = {
        playerId,
        playerName: player.name,
        diceValue,
        effect: effectMessage,
        timestamp: new Date()
      };

      // Check for win condition
      const winningTeam = updatedTeams.find(team => team.planksToIsland >= team.distanceToIsland);

      // Update game state
      let nextTurnIndex = (room.gameState.currentTurnIndex + 1) % room.gameState.turnOrder.length;
      const nextPlayerId = room.gameState.turnOrder[nextTurnIndex];
      const totalPlayers = room.gameState.turnOrder.length;
      const newRound = Math.floor(nextTurnIndex / totalPlayers) + 1;

      console.log(`Turn advancing: ${room.gameState.currentTurnIndex} -> ${nextTurnIndex}, Player: ${room.gameState.currentPlayerId} -> ${nextPlayerId}`);

      room.gameState = {
        ...room.gameState,
        teams: updatedTeams,
        currentTurnIndex: nextTurnIndex,
        currentPlayerId: nextPlayerId,
        currentRound: newRound,
        diceHistory: [historyEntry, ...room.gameState.diceHistory.slice(0, 19)], // Keep last 20
        winningTeam: winningTeam?.id
      };

      if (winningTeam) {
        room.status = 'finished';
        console.log(`Game finished! Winning team: ${winningTeam.color}`);
      }

      gameRooms.set(roomId, room);

      console.log('Updated game state:', {
        currentTurnIndex: room.gameState.currentTurnIndex,
        currentPlayerId: room.gameState.currentPlayerId,
        currentRound: room.gameState.currentRound,
        teamsProgress: room.gameState.teams.map(t => ({ color: t.color, planks: t.planksToIsland }))
      });

      res.json({
        success: true,
        gameState: room.gameState,
        effectMessage
      });
    } catch (error) {
      console.error('Error rolling dice:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Helper function to apply dice effects
  function applyDiceEffect(
    diceValue: number, 
    playerId: string, 
    teams: any[], 
    players: any[]
  ): { updatedTeams: any[], effectMessage: string } {
    const updatedTeams = [...teams];
    const currentTeam = updatedTeams.find(team => team.players.includes(playerId));
    const currentPlayer = players.find(p => p.id === playerId);
    
    let effectMessage = '';

    switch (diceValue) {
      case 1: // Add plank to island
        if (currentTeam) {
          currentTeam.planksToIsland = Math.min(
            currentTeam.planksToIsland + 1, 
            currentTeam.distanceToIsland
          );
          effectMessage = `${currentPlayer?.name} añadió una tabla a la isla`;
        }
        break;
      
      case 2: // Steal plank from another team
        const victimTeam = updatedTeams
          .filter(team => team.id !== currentTeam?.id && team.planksToIsland > 0)
          .sort(() => Math.random() - 0.5)[0];
        
        if (victimTeam && currentTeam) {
          victimTeam.planksToIsland = Math.max(0, victimTeam.planksToIsland - 1);
          currentTeam.planksToIsland = Math.min(
            currentTeam.planksToIsland + 1, 
            currentTeam.distanceToIsland
          );
          effectMessage = `${currentPlayer?.name} robó una tabla del equipo ${victimTeam.color}`;
        } else {
          effectMessage = `${currentPlayer?.name} no pudo robar tablas (no hay equipos válidos)`;
        }
        break;
      
      case 3: // Add plank to self and another team
        if (currentTeam) {
          currentTeam.planksToIsland = Math.min(
            currentTeam.planksToIsland + 1, 
            currentTeam.distanceToIsland
          );
          
          const beneficiaryTeam = updatedTeams
            .filter(team => team.id !== currentTeam.id)
            .sort(() => Math.random() - 0.5)[0];
          
          if (beneficiaryTeam) {
            beneficiaryTeam.planksToIsland = Math.min(
              beneficiaryTeam.planksToIsland + 1, 
              beneficiaryTeam.distanceToIsland
            );
            effectMessage = `${currentPlayer?.name} añadió una tabla para sí mismo y para el equipo ${beneficiaryTeam.color}`;
          }
        }
        break;
      
      case 4: // Exchange planks with another team
        const exchangeTeam = updatedTeams
          .filter(team => team.id !== currentTeam?.id)
          .sort(() => Math.random() - 0.5)[0];
        
        if (exchangeTeam && currentTeam) {
          const tempPlanks = currentTeam.planksToIsland;
          currentTeam.planksToIsland = exchangeTeam.planksToIsland;
          exchangeTeam.planksToIsland = tempPlanks;
          effectMessage = `${currentPlayer?.name} intercambió tablas con el equipo ${exchangeTeam.color}`;
        }
        break;
      
      case 5: // Lose a plank
        if (currentTeam) {
          currentTeam.planksToIsland = Math.max(0, currentTeam.planksToIsland - 1);
          effectMessage = `${currentPlayer?.name} perdió una tabla`;
        }
        break;
      
      case 6: // Give plank to another team
        const recipientTeam = updatedTeams
          .filter(team => team.id !== currentTeam?.id)
          .sort(() => Math.random() - 0.5)[0];
        
        if (recipientTeam && currentTeam && currentTeam.planksToIsland > 0) {
          currentTeam.planksToIsland = Math.max(0, currentTeam.planksToIsland - 1);
          recipientTeam.planksToIsland = Math.min(
            recipientTeam.planksToIsland + 1, 
            recipientTeam.distanceToIsland
          );
          effectMessage = `${currentPlayer?.name} donó una tabla al equipo ${recipientTeam.color}`;
        } else {
          effectMessage = `${currentPlayer?.name} no tenía tablas para donar`;
        }
        break;
    }

    return { updatedTeams, effectMessage };
  }

  // Propose game restart (host only)
  app.post('/api/rooms/:roomId/propose-restart', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId } = req.body;

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      if (room.hostId !== playerId) {
        return res.status(403).json({ error: 'Only host can propose restart' });
      }

      if (room.status !== 'finished') {
        return res.status(400).json({ error: 'Game must be finished to propose restart' });
      }

      // Initialize voting for all players
      const votes = room.players.map(player => ({
        playerId: player.id,
        playerName: player.name,
        vote: player.id === playerId ? 'yes' as const : 'pending' as const
      }));

      if (room.gameState) {
        room.gameState.restartProposal = {
          proposedBy: playerId,
          votes,
          status: 'pending'
        };
      }

      gameRooms.set(roomId, room);

      res.json({
        success: true,
        gameState: room.gameState
      });
    } catch (error) {
      console.error('Error proposing restart:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Vote on restart proposal
  app.post('/api/rooms/:roomId/vote-restart', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId, vote } = req.body;

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      if (!room.gameState?.restartProposal) {
        return res.status(400).json({ error: 'No restart proposal found' });
      }

      const proposal = room.gameState.restartProposal;
      const voteEntry = proposal.votes.find(v => v.playerId === playerId);
      if (!voteEntry) {
        return res.status(400).json({ error: 'Player not found in voting list' });
      }

      // Update vote
      voteEntry.vote = vote;

      // Check if all players have voted
      const pendingVotes = proposal.votes.filter(v => v.vote === 'pending');
      const noVotes = proposal.votes.filter(v => v.vote === 'no');

      if (noVotes.length > 0) {
        // If any player votes no, reject the proposal and return all to menu
        proposal.status = 'rejected';
        
        // Automatically return all players to menu after rejection
        setTimeout(() => {
          room.status = 'waiting';
          if (room.gameState) {
            room.gameState.restartProposal = null;
            room.gameState.winningTeam = undefined;
          }
          gameRooms.set(roomId, room);
        }, 3000); // Give 3 seconds for players to see the rejection message
        
      } else if (pendingVotes.length === 0) {
        // If all players voted yes, approve the proposal
        proposal.status = 'approved';
      }

      gameRooms.set(roomId, room);

      res.json({
        success: true,
        gameState: room.gameState
      });
    } catch (error) {
      console.error('Error voting on restart:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Force return to menu (host only)
  app.post('/api/rooms/:roomId/force-menu', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId } = req.body;

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      if (room.hostId !== playerId) {
        return res.status(403).json({ error: 'Only host can force return to menu' });
      }

      // Mark room for deletion or reset
      room.status = 'waiting';
      if (room.gameState) {
        room.gameState.restartProposal = null;
        room.gameState.winningTeam = undefined;
      }

      gameRooms.set(roomId, room);

      res.json({
        success: true,
        action: 'return-to-menu'
      });
    } catch (error) {
      console.error('Error forcing return to menu:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Reset game for approved restart
  app.post('/api/rooms/:roomId/reset-game', (req, res) => {
    try {
      const { roomId } = req.params;
      const { playerId } = req.body;

      const room = gameRooms.get(roomId);
      if (!room) {
        return res.status(404).json({ error: 'Room not found' });
      }

      if (room.hostId !== playerId) {
        return res.status(403).json({ error: 'Only host can reset game' });
      }

      if (room.gameState?.restartProposal?.status !== 'approved') {
        return res.status(400).json({ error: 'Restart proposal not approved' });
      }

      // Reset game state for new game
      const teamColors = ['Azul', 'Verde', 'Rojo', 'Amarillo', 'Púrpura', 'Naranja'];
      const shuffledColors = teamColors.slice(0, room.numTeams).sort(() => Math.random() - 0.5);
      
      const teams = shuffledColors.map((color, index) => ({
        id: `team-${index + 1}`,
        color,
        planksToIsland: 0,
        distanceToIsland: room.totalPlanks,
        players: [] as string[]
      }));

      // Reassign players to teams
      const shuffledPlayers = [...room.players].sort(() => Math.random() - 0.5);
      shuffledPlayers.forEach((player, index) => {
        const teamIndex = Math.floor(index / room.playersPerTeam);
        if (teams[teamIndex]) {
          teams[teamIndex].players.push(player.id);
        }
      });

      const turnOrder = shuffledPlayers.map(p => p.id);

      room.gameState = {
        currentTurnIndex: 0,
        currentPlayerId: turnOrder[0],
        currentRound: 1,
        turnOrder,
        teams,
        diceHistory: [],
        restartProposal: null,
        pendingDiceEffect: null
      };

      room.status = 'playing';
      gameRooms.set(roomId, room);

      res.json({
        success: true,
        gameState: room.gameState
      });
    } catch (error) {
      console.error('Error resetting game:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
