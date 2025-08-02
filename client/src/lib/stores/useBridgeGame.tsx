import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { 
  initializeGameState, 
  applyDiceEffect, 
  checkWinCondition,
  getNextPlayer,
  createRoundBasedTurnOrder
} from "../gameLogic";

export type GamePhase = "setup" | "playing" | "ended" | "auth";

export interface Player {
  id: string;
  serverId?: string;
  localId?: string;
  name: string;
  teamColor: string;
  code: string;
  position: [number, number, number];
  spriteIndex: number;
  isNPC: boolean;
  figureString?: string;
}

export interface Team {
  id: string;
  color: string;
  players: string[];
  raftPosition: [number, number, number];
  planksToIsland: number;
  distanceToIsland: number;
}

export interface Plank {
  id: string;
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  teamId: string;
}

export interface Island {
  position: [number, number, number];
}

export interface DiceHistoryEntry {
  id: string;
  playerName: string;
  playerCode: string;
  teamColor: string;
  diceResult: number;
  effect: string;
  timestamp: Date;
}

interface HabboUser {
  uniqueId: string;
  name: string;
  figureString: string;
  motto: string;
}

interface LocalGameConfig {
  playersPerTeam: number;
  numTeams: number;
  playerNames: string[];
  playerTypes: ('player' | 'npc')[];
}

interface BridgeGameState {
  gamePhase: 'auth' | 'setup' | 'playing' | 'ended';
  teams: Team[];
  players: Player[];
  planks: Plank[];
  island: Island;
  
  // Team selection state for interactive dice effects
  pendingDiceEffect: {
    diceResult: number;
    needsTeamSelection: boolean;
    selectionType: 'steal' | 'give' | 'switch' | 'donate' | null;
    availableTeams: Team[];
  } | null;
  
  // Online game restart proposal state
  restartProposal: {
    proposedBy: string;
    votes: Array<{
      playerId: string;
      playerName: string;
      vote: 'yes' | 'no' | 'pending';
    }>;
    status: 'pending' | 'approved' | 'rejected';
  } | null;
  turnOrder: string[];
  currentTurnIndex: number;
  currentPlayer: Player | null;
  currentRound: number;
  winningTeam: string | null;
  diceHistory: DiceHistoryEntry[];
  playersPerTeam: number;
  numTeams: number;
  playerNames: string[];
  currentTeam: number;
  teamProgress: number[];
  distanceToIsland: number;
  winner: number | null;
  authenticatedUser: HabboUser | null;
  gameMode: 'online' | 'offline';
  lastLocalGameConfig: LocalGameConfig | null;
  isNPCTurn: boolean;
  npcAction: string;
  onlineRoomId: string | null;
  isOnlineGame: boolean;
  setAuthenticatedUser: (user: HabboUser, mode: 'online' | 'offline') => void;
  initializeGame: (playersPerTeam: number, numTeams: number, playerNames: string[], playerTypes?: ('player' | 'npc')[]) => void;
  initializeOnlineGame: (playersPerTeam: number, numTeams: number, playerNames: string[], playerTypes: ('player' | 'npc')[], roomId: string, serverGameState: any) => void;
  rollDice: (result: number) => void;
  nextTurn: () => void;
  addProgress: (teamIndex: number, amount: number) => void;
  resetGame: () => void;
  resetToMenu: () => void;
  replayLastLocalGame: () => void;
  startAutoNPCTurn: () => void;
  pollGameState: () => void;
  setPendingDiceEffect: (effect: { diceResult: number; needsTeamSelection: boolean; selectionType: 'steal' | 'give' | 'switch' | 'donate' | null; availableTeams: Team[]; } | null) => void;
  applySelectedTeamEffect: (selectedTeamId: string) => void;
  handleNPCTeamSelection: (diceResult: number) => void;
  proposeRestartGame: () => void;
  voteOnRestart: (vote: 'yes' | 'no') => void;
  forceReturnToMenu: () => void;
  resetGameAfterApproval: () => void;
  resetToMenu: () => void;
}

export const useBridgeGame = create<BridgeGameState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    gamePhase: "auth",
    teams: [],
    players: [],
    planks: [],
    island: { position: [0, 0, 0] },
    turnOrder: [],
    currentTurnIndex: 0,
    currentPlayer: null,
    currentRound: 1,
    winningTeam: null,
    diceHistory: [],
    playersPerTeam: 2,
    numTeams: 2,
    playerNames: [],
    currentTeam: 0,
    teamProgress: [],
    distanceToIsland: 8,
    winner: null,
    authenticatedUser: null,
    gameMode: 'offline',
    lastLocalGameConfig: null,
    isNPCTurn: false,
    npcAction: '',
    onlineRoomId: null,
    isOnlineGame: false,
    pendingDiceEffect: null,
    restartProposal: null,

    setAuthenticatedUser: (user, mode) => set({ 
      authenticatedUser: user, 
      gameMode: mode
    }),

    initializeOnlineGame: (
      playersPerTeam: number, 
      numTeams: number, 
      playerNames: string[], 
      playerTypes: ('player' | 'npc')[],
      roomId: string,
      serverGameState: any
    ) => {
      console.log("Initializing online game with:", { playersPerTeam, numTeams, playerNames, playerTypes, roomId, serverGameState });

      // Get the current user's ID
      const currentUserId = get().authenticatedUser?.uniqueId;

      // Get room details to map player IDs correctly
      fetch(`/api/rooms/${roomId}`)
        .then(response => response.json())
        .then(roomData => {
          if (roomData && roomData.players) {
            // Create players using actual server player IDs
            // In online mode, ALL players are real players (no NPCs)
            const players = roomData.players.map((serverPlayer: any, index: number) => {
              const team = serverGameState.teams.find((team: any) => team.players.includes(serverPlayer.id));
              return {
                id: serverPlayer.id, // This is the server ID used for game logic
                serverId: serverPlayer.id, // Store server ID explicitly
                localId: serverPlayer.id, // Keep consistent mapping
                name: serverPlayer.name, // Use actual player name from server
                isNPC: false, // ALL players are real in online mode
                teamColor: team?.color || 'blue',
                code: `P${index + 1}`,
                position: [0, 0, 0] as [number, number, number],
                spriteIndex: index
              };
            });

            // Find current player based on server turn
            const currentPlayer = players.find((p: Player) => p.id === serverGameState.currentPlayerId || p.serverId === serverGameState.currentPlayerId) || players[0];

            console.log('Initialized players:', players.map((p: Player) => ({ id: p.id, serverId: p.serverId, localId: p.localId, name: p.name })));
            console.log('Current player:', currentPlayer);
            console.log('Current user ID:', currentUserId);

            // Convert dice history
            const diceHistory = serverGameState.diceHistory.map((entry: any) => {
              const player = players.find((p: Player) => p.id === entry.playerId || p.serverId === entry.playerId) || 
                           roomData.players.find((p: any) => p.id === entry.playerId);
              return {
                id: `dice-${entry.timestamp}`,
                playerName: player?.name || entry.playerName || 'Jugador Desconocido',
                playerCode: players.find((p: Player) => p.id === entry.playerId)?.code || 'P?',
                teamColor: players.find((p: Player) => p.id === entry.playerId)?.teamColor || 'blue',
                diceResult: entry.diceValue,
                effect: entry.effect,
                timestamp: new Date(entry.timestamp)
              };
            });

            // Map server teams to client teams with raft positions
            const mappedTeams = serverGameState.teams.map((team: any, index: number) => ({
              ...team,
              raftPosition: [Math.cos(index * (Math.PI * 2) / serverGameState.teams.length) * 12, 0, Math.sin(index * (Math.PI * 2) / serverGameState.teams.length) * 12] as [number, number, number]
            }));

            // Generate visual planks for online games based on team progress
            const onlinePlanks: Plank[] = [];
            mappedTeams.forEach((team: any) => {
              for (let i = 1; i <= team.planksToIsland; i++) {
                // Define safe distances from raft and island
                const raftRadius = 3.5; // Distancia mínima desde el centro de la balsa
                const islandRadius = 2.5; // Distancia mínima desde el centro de la isla
                
                const islandPosition = [0, 0, 0];
                
                // Calculate direction vector from raft to island
                const directionX = islandPosition[0] - team.raftPosition[0];
                const directionZ = islandPosition[2] - team.raftPosition[2];
                const totalDistance = Math.sqrt(directionX * directionX + directionZ * directionZ);
                
                // Normalize direction vector
                const normalizedX = directionX / totalDistance;
                const normalizedZ = directionZ / totalDistance;
                
                // Calculate safe starting and ending positions
                const startX = team.raftPosition[0] + normalizedX * raftRadius;
                const startZ = team.raftPosition[2] + normalizedZ * raftRadius;
                const endX = islandPosition[0] - normalizedX * islandRadius;
                const endZ = islandPosition[2] - normalizedZ * islandRadius;
                
                // Position plank along the safe path
                const progress = (i - 1) / (team.distanceToIsland - 1);
                const plankX = startX + (endX - startX) * progress;
                const plankZ = startZ + (endZ - startZ) * progress;
                
                onlinePlanks.push({
                  id: `plank-${team.id}-${i}`,
                  position: [plankX, 0.1, plankZ],
                  rotation: [0, Math.atan2(team.raftPosition[2] - islandPosition[2], team.raftPosition[0] - islandPosition[0]), 0],
                  color: 'beige',
                  teamId: team.id
                });
              }
            });

            set({
              gamePhase: "playing",
              teams: mappedTeams,
              players,
              planks: onlinePlanks, // Generate visual planks for online games
              island: { position: [0, 0, 0] },
              turnOrder: serverGameState.turnOrder,
              currentTurnIndex: serverGameState.currentTurnIndex,
              currentPlayer,
              currentRound: serverGameState.currentRound,
              winningTeam: serverGameState.winningTeam || null,
              diceHistory,
              onlineRoomId: roomId,
              isOnlineGame: true
            });

            // Start polling for game state updates
            const startPolling = () => {
              const interval = setInterval(() => {
                get().pollGameState();
              }, 1000); // Poll every second for online games

              // Store interval reference to clean up later
              (window as any).gamePollingInterval = interval;
            };

            startPolling();
          }
        })
        .catch(error => {
          console.error('Error fetching room details:', error);
        });
    },

    initializeGame: (playersPerTeam: number, numTeams: number, playerNames: string[], playerTypes?: ('player' | 'npc')[]) => {
      console.log("Initializing game with:", { playersPerTeam, numTeams, playerNames, playerTypes });

      // Store config for local games (when playerTypes is provided, it's a local game)
      if (playerTypes) {
        set({
          lastLocalGameConfig: {
            playersPerTeam,
            numTeams,
            playerNames: [...playerNames],
            playerTypes: [...playerTypes]
          }
        });
      }

      const state = get();
      const gameState = initializeGameState(playersPerTeam, numTeams, playerNames, playerTypes, state.authenticatedUser?.figureString);

      // Create round-based turn order
      const roundBasedTurnOrder = createRoundBasedTurnOrder(gameState.players, gameState.teams);

      set({
        gamePhase: "playing",
        teams: gameState.teams,
        players: gameState.players,
        planks: gameState.planks,
        island: gameState.island,
        turnOrder: roundBasedTurnOrder,
        currentTurnIndex: 0,
        currentPlayer: gameState.players.find(p => p.id === roundBasedTurnOrder[0]) || null,
        currentRound: 1,
        winningTeam: null,
        diceHistory: []
      });

      // Enhanced Auto-roll dice for NPCs with detailed feedback
      const enhancedStartAutoNPCTurn = () => {
        const state = get();
        if (state.currentPlayer?.isNPC && state.gamePhase === 'playing') {
          console.log(`Starting NPC turn for ${state.currentPlayer.name}`);
          
          // Set NPC turn state
          set({ isNPCTurn: true, npcAction: `🤖 ${state.currentPlayer.name} lanza el dado...` });

          setTimeout(() => {
            const diceResult = Math.floor(Math.random() * 6) + 1;
            const diceEmoji = ['🎯', '🔄', '🤝', '↔️', '❌', '🎁'][diceResult - 1];
            
            set({ npcAction: `${diceEmoji} ${state.currentPlayer?.name} obtuvo ${diceResult}` });

            setTimeout(() => {
              // Handle dice effects with team selection if needed
              if ([2, 3, 4, 6].includes(diceResult)) {
                // Get available teams for selection
                const currentPlayerTeam = state.teams.find(t => t.players.includes(state.currentPlayer!.id));
                const otherTeams = state.teams.filter(t => t.id !== currentPlayerTeam?.id);
                
                if (otherTeams.length > 0) {
                  // Select target team based on dice result logic
                  let selectedTeam;
                  if (diceResult === 2) { // Steal - prefer teams with planks
                    const teamsWithPlanks = otherTeams.filter(t => t.planksToIsland > 0);
                    selectedTeam = teamsWithPlanks.length > 0 
                      ? teamsWithPlanks[Math.floor(Math.random() * teamsWithPlanks.length)]
                      : otherTeams[Math.floor(Math.random() * otherTeams.length)];
                  } else {
                    selectedTeam = otherTeams[Math.floor(Math.random() * otherTeams.length)];
                  }
                  
                  // Get effect description and emoji
                  const getEffectInfo = (dice: number) => {
                    switch(dice) {
                      case 2: return { action: 'roba tabla de', emoji: '😠' };
                      case 3: return { action: 'comparte tabla con', emoji: '😊' };
                      case 4: return { action: 'intercambia tablas con', emoji: '🤝' };
                      case 6: return { action: 'dona tabla a', emoji: '😇' };
                      default: return { action: 'afecta a', emoji: '🤖' };
                    }
                  };
                  
                  const effectInfo = getEffectInfo(diceResult);
                  set({ npcAction: `${effectInfo.emoji} ${state.currentPlayer?.name} ${effectInfo.action} Equipo ${selectedTeam.color}` });
                  
                  setTimeout(() => {
                    // Apply the dice effect with selected team
                    get().handleNPCTeamSelection(diceResult);
                    set({ isNPCTurn: false, npcAction: '' });
                  }, 2000);
                } else {
                  // No other teams available, just roll normally
                  get().rollDice(diceResult);
                  set({ isNPCTurn: false, npcAction: '' });
                }
              } else {
                // Simple effects (1 and 5) - no team selection needed
                const effectInfo = diceResult === 1 
                  ? { action: 'añade tabla', emoji: '😊' }
                  : { action: 'pierde tabla', emoji: '😢' };
                  
                set({ npcAction: `${effectInfo.emoji} ${state.currentPlayer?.name} ${effectInfo.action}` });
                
                setTimeout(() => {
                  get().rollDice(diceResult);
                  set({ isNPCTurn: false, npcAction: '' });
                }, 1500);
              }
            }, 1500); // Show dice result for 1.5 seconds
          }, 1000); // Show dice roll for 1 second
        }
      };

      // Start NPC turn if first player is NPC
      if (gameState.players.find(p => p.id === roundBasedTurnOrder[0])?.isNPC) {
        setTimeout(() => enhancedStartAutoNPCTurn(), 1000);
      }
    },

    rollDice: async (result: number) => {
      console.log("Rolling dice:", result);
      const state = get();

      if (state.gamePhase !== "playing" || !state.currentPlayer) {
        console.log("Cannot roll dice in current state");
        return;
      }

      // Handle online games differently
      if (state.isOnlineGame && state.onlineRoomId) {
        try {
          const response = await fetch(`/api/rooms/${state.onlineRoomId}/roll-dice`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              playerId: state.currentPlayer.id,
              diceValue: result
            })
          });

          const data = await response.json();

          if (response.ok) {
            // Update local state with server response
            const { gameState } = data;

            // Convert server teams to client format
            const teams = gameState.teams.map((serverTeam: any, index: number) => ({
              ...serverTeam,
              raftPosition: [Math.cos(index * (Math.PI * 2) / gameState.teams.length) * 20, 0, Math.sin(index * (Math.PI * 2) / gameState.teams.length) * 20] as [number, number, number]
            }));

            // Update current player based on server turn
            const currentPlayer = state.players.find(p => p.id === gameState.currentPlayerId) || state.players[0];

            // Convert dice history
            const diceHistory = gameState.diceHistory.map((entry: any) => {
              const player = state.players.find(p => p.id === entry.playerId || p.serverId === entry.playerId);
              return {
                id: `dice-${entry.timestamp}`,
                playerName: player?.name || entry.playerName || 'Jugador Desconocido',
                playerCode: player?.code || 'P?',
                teamColor: player?.teamColor || 'blue',
                diceResult: entry.diceValue,
                effect: entry.effect,
                timestamp: new Date(entry.timestamp)
              };
            });

            // Handle pending dice effect for team selection
            let pendingDiceEffect = null;
            if (gameState.pendingDiceEffect) {
              const availableTeams = teams.filter((team: any) => 
                gameState.pendingDiceEffect.availableTeams.includes(team.id)
              );
              
              pendingDiceEffect = {
                diceResult: gameState.pendingDiceEffect.diceResult,
                needsTeamSelection: gameState.pendingDiceEffect.needsTeamSelection,
                selectionType: gameState.pendingDiceEffect.selectionType,
                availableTeams
              };
            }

            set({
              teams,
              currentTurnIndex: gameState.currentTurnIndex,
              currentPlayer,
              currentRound: gameState.currentRound,
              diceHistory,
              winningTeam: gameState.winningTeam || null,
              gamePhase: gameState.winningTeam ? "ended" : "playing",
              pendingDiceEffect
            });

            // Online games don't have NPCs - all players are real

          } else {
            console.error('Error rolling dice online:', data.error);
            // Show error to user but don't break the game
            set({ npcAction: `Error: ${data.error}` });
            setTimeout(() => set({ npcAction: '' }), 3000);
          }
        } catch (error) {
          console.error('Network error rolling dice:', error);
          set({ npcAction: 'Error de conexión al servidor' });
          setTimeout(() => set({ npcAction: '' }), 3000);
        }
        return;
      }

      // Check if this dice result requires team selection
      const currentPlayerTeam = state.teams.find(t => t.players.includes(state.currentPlayer!.id));
      const otherTeams = state.teams.filter(t => t.id !== currentPlayerTeam?.id);

      if ([2, 3, 4, 6].includes(result) && otherTeams.length > 0) {
        // Set up pending dice effect for team selection
        const selectionType = 
          result === 2 ? 'steal' :
          result === 3 ? 'give' :
          result === 4 ? 'switch' :
          result === 6 ? 'donate' : null;

        console.log('SETTING UP TEAM SELECTION:', {
          diceResult: result,
          selectionType,
          otherTeamsCount: otherTeams.length,
          availableTeams: otherTeams.map(t => ({ id: t.id, color: t.color, planks: t.planksToIsland }))
        });

        set({
          pendingDiceEffect: {
            diceResult: result,
            needsTeamSelection: true,
            selectionType,
            availableTeams: otherTeams
          }
        });
        return;
      }

      // Apply immediate effects for dice results 1 and 5
      const effects = {
        1: "Añadir tabla a la isla",
        5: "Perder una tabla"
      };

      // Create history entry
      const historyEntry: DiceHistoryEntry = {
        id: `dice-${Date.now()}`,
        playerName: state.currentPlayer.name,
        playerCode: state.currentPlayer.code,
        teamColor: state.currentPlayer.teamColor,
        diceResult: result,
        effect: effects[result as keyof typeof effects] || "Efecto desconocido",
        timestamp: new Date()
      };

      const updatedState = applyDiceEffect(
        result,
        state.currentPlayer,
        state.teams,
        state.players,
        state.planks
      );

      // Update history entry with detailed effect message
      historyEntry.effect = updatedState.effectMessage;

      // Check for win condition
      const winningTeam = checkWinCondition(updatedState.teams);

      if (winningTeam) {
        console.log("Game won by team:", winningTeam.color);
        set({
          gamePhase: "ended",
          teams: updatedState.teams,
          players: updatedState.players,
          planks: updatedState.planks,
          winningTeam: winningTeam.id,
          diceHistory: [historyEntry, ...state.diceHistory].slice(0, 20)
        });
      } else {
        // Move to next turn - ensure different team
        const currentPlayer = state.currentPlayer;
        const currentTeam = updatedState.teams.find(team => 
          currentPlayer && team.players.includes(currentPlayer.id)
        );

        let nextTurnIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
        let nextPlayer = updatedState.players.find(p => p.id === state.turnOrder[nextTurnIndex]) || null;
        let attempts = 0;

        // With round-based turn order, just advance to next player
        nextPlayer = updatedState.players.find(p => p.id === state.turnOrder[nextTurnIndex]) || state.currentPlayer;

        // Calculate current round based on total turns completed
        const totalPlayers = state.teams.reduce((sum, team) => sum + team.players.length, 0);
        const newRound = Math.floor((state.currentTurnIndex + 1) / totalPlayers) + 1;

        set({
          teams: updatedState.teams,
          players: updatedState.players,
          planks: updatedState.planks,
          currentTurnIndex: nextTurnIndex,
          currentPlayer: nextPlayer || state.currentPlayer,
          currentRound: newRound,
          diceHistory: [historyEntry, ...state.diceHistory].slice(0, 20),
          // Clear NPC state when it's a real player's turn
          isNPCTurn: false,
          npcAction: ''
        });

        // Start NPC turn if next player is NPC and not in online game
        if (nextPlayer?.isNPC && !state.isOnlineGame) {
          setTimeout(() => get().startAutoNPCTurn(), 1000);
        }
      }
    },

    nextTurn: () => {
      const state = get();

      let nextTurnIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
      let nextPlayer = state.players.find(p => p.id === state.turnOrder[nextTurnIndex]) || state.currentPlayer;

      // Calculate current round based on total turns completed
      const totalPlayers = state.teams.reduce((sum, team) => sum + team.players.length, 0);
      const newRound = Math.floor((nextTurnIndex) / totalPlayers) + 1;

      set({
        currentTurnIndex: nextTurnIndex,
        currentPlayer: nextPlayer,
        currentRound: newRound
      });
    },

    addProgress: (teamIndex: number, amount: number) => {
      const state = get();
      const newProgress = [...state.teamProgress];
      newProgress[teamIndex] = (newProgress[teamIndex] || 0) + amount;
      set({ teamProgress: newProgress });
    },

    startAutoNPCTurn: () => {
      const state = get();
      if (state.currentPlayer?.isNPC && state.gamePhase === 'playing') {
        console.log(`Starting NPC turn for ${state.currentPlayer.name}`);
        
        // Set NPC turn state
        set({ isNPCTurn: true, npcAction: `🤖 ${state.currentPlayer.name} lanza el dado...` });

        setTimeout(() => {
          const diceResult = Math.floor(Math.random() * 6) + 1;
          const diceEmoji = ['🎯', '🔄', '🤝', '↔️', '❌', '🎁'][diceResult - 1];
          
          set({ npcAction: `${diceEmoji} ${state.currentPlayer?.name} obtuvo ${diceResult}` });

          setTimeout(() => {
            // Handle dice effects with team selection if needed
            if ([2, 3, 4, 6].includes(diceResult)) {
              // Get available teams for selection
              const currentPlayerTeam = state.teams.find(t => t.players.includes(state.currentPlayer!.id));
              const otherTeams = state.teams.filter(t => t.id !== currentPlayerTeam?.id);
              
              if (otherTeams.length > 0) {
                // Select target team based on dice result logic
                let selectedTeam;
                if (diceResult === 2) { // Steal - prefer teams with planks
                  const teamsWithPlanks = otherTeams.filter(t => t.planksToIsland > 0);
                  selectedTeam = teamsWithPlanks.length > 0 
                    ? teamsWithPlanks[Math.floor(Math.random() * teamsWithPlanks.length)]
                    : otherTeams[Math.floor(Math.random() * otherTeams.length)];
                } else {
                  selectedTeam = otherTeams[Math.floor(Math.random() * otherTeams.length)];
                }
                
                // Get effect description and emoji
                const getEffectInfo = (dice: number) => {
                  switch(dice) {
                    case 2: return { action: 'roba tabla de', emoji: '😠' };
                    case 3: return { action: 'comparte tabla con', emoji: '😊' };
                    case 4: return { action: 'intercambia tablas con', emoji: '🤝' };
                    case 6: return { action: 'dona tabla a', emoji: '😇' };
                    default: return { action: 'afecta a', emoji: '🤖' };
                  }
                };
                
                const effectInfo = getEffectInfo(diceResult);
                set({ npcAction: `${effectInfo.emoji} ${state.currentPlayer?.name} ${effectInfo.action} Equipo ${selectedTeam.color}` });
                
                setTimeout(() => {
                  // Apply the dice effect with selected team
                  get().handleNPCTeamSelection(diceResult);
                  set({ isNPCTurn: false, npcAction: '' });
                }, 2000);
              } else {
                // No other teams available, just roll normally
                get().rollDice(diceResult);
                set({ isNPCTurn: false, npcAction: '' });
              }
            } else {
              // Simple effects (1 and 5) - no team selection needed
              const effectInfo = diceResult === 1 
                ? { action: 'añade tabla', emoji: '😊' }
                : { action: 'pierde tabla', emoji: '😢' };
                
              set({ npcAction: `${effectInfo.emoji} ${state.currentPlayer?.name} ${effectInfo.action}` });
              
              setTimeout(() => {
                get().rollDice(diceResult);
                set({ isNPCTurn: false, npcAction: '' });
              }, 1500);
            }
          }, 1500); // Show dice result for 1.5 seconds
        }, 1000); // Show dice roll for 1 second
      }
    },

    // Poll server for game state updates (online games)
    pollGameState: async () => {
      const state = get();
      if (!state.isOnlineGame || !state.onlineRoomId || state.gamePhase === 'ended') return;

      try {
        const response = await fetch(`/api/rooms/${state.onlineRoomId}`);
        const roomData = await response.json();

        if (response.ok && roomData.gameState) {
          // Always update to ensure synchronization
          const gameState = roomData.gameState;

          // Convert server teams to client format with consistent positioning
          const teams = gameState.teams.map((serverTeam: any, index: number) => ({
            ...serverTeam,
            raftPosition: [Math.cos(index * (Math.PI * 2) / gameState.teams.length) * 12, 0, Math.sin(index * (Math.PI * 2) / gameState.teams.length) * 12] as [number, number, number]
          }));

          // Generate visual planks for online games based on server state
          const onlinePlanks: Plank[] = [];
          teams.forEach((team: any) => {
            for (let i = 1; i <= team.planksToIsland; i++) {
              if (team.distanceToIsland > 1) {
                // Define safe distances from raft and island
                const raftRadius = 3.5; // Distancia mínima desde el centro de la balsa
                const islandRadius = 2.5; // Distancia mínima desde el centro de la isla
                
                const islandPosition = [0, 0, 0];
                
                // Calculate direction vector from raft to island
                const directionX = islandPosition[0] - team.raftPosition[0];
                const directionZ = islandPosition[2] - team.raftPosition[2];
                const totalDistance = Math.sqrt(directionX * directionX + directionZ * directionZ);
                
                // Normalize direction vector
                const normalizedX = directionX / totalDistance;
                const normalizedZ = directionZ / totalDistance;
                
                // Calculate safe starting and ending positions
                const startX = team.raftPosition[0] + normalizedX * raftRadius;
                const startZ = team.raftPosition[2] + normalizedZ * raftRadius;
                const endX = islandPosition[0] - normalizedX * islandRadius;
                const endZ = islandPosition[2] - normalizedZ * islandRadius;
                
                // Position plank along the safe path
                const progress = (i - 1) / (team.distanceToIsland - 1);
                const plankX = startX + (endX - startX) * progress;
                const plankZ = startZ + (endZ - startZ) * progress;
                
                onlinePlanks.push({
                  id: `plank-${team.id}-${i}`,
                  position: [plankX, 0.1, plankZ],
                  rotation: [0, Math.atan2(team.raftPosition[2] - islandPosition[2], team.raftPosition[0] - islandPosition[0]), 0],
                  color: 'beige',
                  teamId: team.id
                });
              }
            }
          });

          // Update current player based on server turn
          const currentPlayer = state.players.find(p => 
            p.id === gameState.currentPlayerId || 
            (p as any).serverId === gameState.currentPlayerId ||
            (p as any).localId === gameState.currentPlayerId
          );

          // Convert dice history
          const diceHistory = gameState.diceHistory.map((entry: any) => {
            const player = state.players.find((p: Player) => p.id === entry.playerId || (p as any).serverId === entry.playerId);
            return {
              id: `dice-${entry.timestamp}`,
              playerName: player?.name || entry.playerName || 'Jugador Desconocido',
              playerCode: player?.code || 'P?',
              teamColor: player?.teamColor || 'blue',
              diceResult: entry.diceValue,
              effect: entry.effect,
              timestamp: new Date(entry.timestamp)
            };
          });

          // Update restart proposal if it exists
          const restartProposal = gameState.restartProposal || null;

          // Handle pending dice effect for team selection
          let pendingDiceEffect = null;
          if (gameState.pendingDiceEffect) {
            const availableTeams = teams.filter((team: any) => 
              gameState.pendingDiceEffect.availableTeams.includes(team.id)
            );
            
            pendingDiceEffect = {
              diceResult: gameState.pendingDiceEffect.diceResult,
              needsTeamSelection: gameState.pendingDiceEffect.needsTeamSelection,
              selectionType: gameState.pendingDiceEffect.selectionType,
              availableTeams
            };
          }

          const updatedState = {
            teams,
            planks: onlinePlanks, // Update visual planks for synchronized display
            currentTurnIndex: gameState.currentTurnIndex,
            currentPlayer: currentPlayer || state.currentPlayer,
            currentRound: gameState.currentRound,
            diceHistory,
            winningTeam: gameState.winningTeam || null,
            gamePhase: gameState.winningTeam ? "ended" as const : "playing" as const,
            pendingDiceEffect,
            restartProposal
          };

          // Only update if there are actual changes
          if (gameState.currentTurnIndex !== state.currentTurnIndex ||
              gameState.diceHistory.length !== state.diceHistory.length ||
              gameState.winningTeam !== state.winningTeam ||
              JSON.stringify(gameState.restartProposal) !== JSON.stringify(state.restartProposal)) {
            console.log('Updating game state from server:', updatedState);
            set(updatedState);
          }
        }
      } catch (error) {
        console.error('Error polling game state:', error);
        // Don't stop polling on error, just log it
      }
    },

    resetGame: () => set({
        gamePhase: 'auth',
        currentPlayer: null,
        currentTeam: 0,
        teamProgress: [],
        winner: null,
        authenticatedUser: null,
        gameMode: 'offline',
        teams: [],
        players: [],
        planks: [],
        turnOrder: [],
        currentTurnIndex: 0,
        currentRound: 1,
        winningTeam: null,
        diceHistory: []
      }),

    resetToMenu: () => {
      // Clean up polling interval
      if ((window as any).gamePollingInterval) {
        clearInterval((window as any).gamePollingInterval);
        delete (window as any).gamePollingInterval;
      }

      set(() => ({
        gamePhase: "auth",
        teams: [],
        players: [],
        planks: [],
        island: { position: [0, 0, 0] },
        turnOrder: [],
        currentTurnIndex: 0,
        currentPlayer: null,
        currentRound: 1,
        winningTeam: null,
        diceHistory: [],
        currentTeam: 0,
        teamProgress: [],
        winner: null,
        isNPCTurn: false,
        npcAction: '',
        onlineRoomId: null,
        isOnlineGame: false,
        pendingDiceEffect: null,
        restartProposal: null,
        // Maintain authentication data and last game config
        // authenticatedUser, gameMode, and lastLocalGameConfig are preserved
      }));
    },

    replayLastLocalGame: () => {
      const state = get();
      if (state.lastLocalGameConfig) {
        const config = state.lastLocalGameConfig;
        state.initializeGame(
          config.playersPerTeam,
          config.numTeams,
          config.playerNames,
          config.playerTypes
        );
      }
    },

    setPendingDiceEffect: (effect) => {
      set({ pendingDiceEffect: effect });
    },

    handleNPCTeamSelection: (diceResult: number) => {
      const state = get();
      if (!state.currentPlayer?.isNPC) return;

      const currentPlayerTeam = state.teams.find(t => t.players.includes(state.currentPlayer!.id));
      const otherTeams = state.teams.filter(t => t.id !== currentPlayerTeam?.id);
      
      if (!currentPlayerTeam || otherTeams.length === 0) {
        // Fallback to regular dice roll if no valid teams
        state.rollDice(diceResult);
        return;
      }

      // NPC selects a random team for interactive effects
      let selectedTeam: Team;
      
      if (diceResult === 2) { // Steal - prefer teams with planks
        const teamsWithPlanks = otherTeams.filter(t => t.planksToIsland > 0);
        selectedTeam = teamsWithPlanks.length > 0 
          ? teamsWithPlanks[Math.floor(Math.random() * teamsWithPlanks.length)]
          : otherTeams[Math.floor(Math.random() * otherTeams.length)];
      } else {
        // For other effects, select randomly
        selectedTeam = otherTeams[Math.floor(Math.random() * otherTeams.length)];
      }

      const newTeams = [...state.teams];
      let effectMessage = "";

      switch (diceResult) {
        case 2: // Steal
          if (selectedTeam.planksToIsland > 0) {
            selectedTeam.planksToIsland--;
            currentPlayerTeam.planksToIsland++;
            effectMessage = `Equipo ${currentPlayerTeam.color} robó 1 tabla del Equipo ${selectedTeam.color}`;
          } else {
            effectMessage = `Equipo ${selectedTeam.color} no tiene tablas para robar`;
          }
          break;
        
        case 3: // Give to both
          selectedTeam.planksToIsland++;
          currentPlayerTeam.planksToIsland++;
          effectMessage = `Equipos ${currentPlayerTeam.color} y ${selectedTeam.color} recibieron 1 tabla cada uno`;
          break;
        
        case 4: // Switch
          const tempPlanks = currentPlayerTeam.planksToIsland;
          currentPlayerTeam.planksToIsland = selectedTeam.planksToIsland;
          selectedTeam.planksToIsland = tempPlanks;
          effectMessage = `Equipos ${currentPlayerTeam.color} (${currentPlayerTeam.planksToIsland} tablas) y ${selectedTeam.color} (${selectedTeam.planksToIsland} tablas) intercambiaron`;
          break;
        
        case 6: // Add new plank to other team
          selectedTeam.planksToIsland++;
          effectMessage = `Equipo ${currentPlayerTeam.color} añadió 1 tabla nueva al Equipo ${selectedTeam.color}`;
          break;
        
        default:
          effectMessage = "Efecto no reconocido";
      }

      // Create history entry
      const historyEntry: DiceHistoryEntry = {
        id: `dice-${Date.now()}`,
        playerName: state.currentPlayer.name,
        playerCode: state.currentPlayer.code,
        teamColor: state.currentPlayer.teamColor,
        diceResult: diceResult,
        effect: effectMessage,
        timestamp: new Date()
      };

      // Recreate planks based on new team states
      const newPlanks: Plank[] = [];
      newTeams.forEach((team) => {
        for (let i = 1; i <= team.planksToIsland; i++) {
          if (team.distanceToIsland > 1) {
            const progress = (i - 1) / (team.distanceToIsland - 1);
            const islandPosition = [0, 0, 0];
            const plankX = team.raftPosition[0] + (islandPosition[0] - team.raftPosition[0]) * progress;
            const plankZ = team.raftPosition[2] + (islandPosition[2] - team.raftPosition[2]) * progress;
            
            newPlanks.push({
              id: `plank-${team.id}-${i}`,
              position: [plankX, 0.1, plankZ],
              rotation: [0, Math.atan2(team.raftPosition[2] - islandPosition[2], team.raftPosition[0] - islandPosition[0]), 0],
              color: 'beige',
              teamId: team.id
            });
          }
        }
      });

      // Check for win condition
      const winningTeam = newTeams.find(team => team.planksToIsland >= team.distanceToIsland);

      if (winningTeam) {
        set({
          gamePhase: "ended",
          teams: newTeams,
          planks: newPlanks,
          winningTeam: winningTeam.id,
          diceHistory: [historyEntry, ...state.diceHistory].slice(0, 20)
        });
      } else {
        // Move to next turn
        const nextTurnIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
        const nextPlayer = state.players.find(p => p.id === state.turnOrder[nextTurnIndex]) || state.currentPlayer;
        const totalPlayers = state.teams.reduce((sum, team) => sum + team.players.length, 0);
        const newRound = Math.floor((state.currentTurnIndex + 1) / totalPlayers) + 1;

        set({
          teams: newTeams,
          planks: newPlanks,
          currentTurnIndex: nextTurnIndex,
          currentPlayer: nextPlayer,
          currentRound: newRound,
          diceHistory: [historyEntry, ...state.diceHistory].slice(0, 20)
        });

        // Start NPC turn if next player is NPC
        if (nextPlayer?.isNPC && !state.isOnlineGame) {
          setTimeout(() => get().startAutoNPCTurn(), 1000);
        }
      }
    },

    applySelectedTeamEffect: async (selectedTeamId: string) => {
      console.log('APPLYING TEAM EFFECT:', { selectedTeamId });
      const state = get();
      
      if (!state.pendingDiceEffect) {
        console.log('No pending dice effect to apply');
        return;
      }

      // Handle online games differently
      if (state.isOnlineGame && state.onlineRoomId) {
        try {
          const response = await fetch(`/api/rooms/${state.onlineRoomId}/apply-team-effect`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              playerId: state.currentPlayer?.id,
              selectedTeamId
            })
          });

          const data = await response.json();

          if (response.ok) {
            // Update local state with server response
            const { gameState } = data;

            // Convert server teams to client format
            const teams = gameState.teams.map((serverTeam: any, index: number) => ({
              ...serverTeam,
              raftPosition: [Math.cos(index * (Math.PI * 2) / gameState.teams.length) * 20, 0, Math.sin(index * (Math.PI * 2) / gameState.teams.length) * 20] as [number, number, number]
            }));

            // Update current player based on server turn
            const currentPlayer = state.players.find(p => p.id === gameState.currentPlayerId) || state.players[0];

            // Convert dice history
            const diceHistory = gameState.diceHistory.map((entry: any) => {
              const player = state.players.find(p => p.id === entry.playerId || p.serverId === entry.playerId);
              return {
                id: `dice-${entry.timestamp}`,
                playerName: player?.name || entry.playerName || 'Jugador Desconocido',
                playerCode: player?.code || 'P?',
                teamColor: player?.teamColor || 'blue',
                diceResult: entry.diceValue,
                effect: entry.effect,
                timestamp: new Date(entry.timestamp)
              };
            });

            // Generate visual planks for online games based on team progress
            const onlinePlanks: any[] = [];
            teams.forEach((team: any) => {
              for (let i = 1; i <= team.planksToIsland; i++) {
                const progress = (i - 1) / (team.distanceToIsland - 1 || 1);
                const islandPosition = [0, 0, 0];
                const plankX = team.raftPosition[0] + (islandPosition[0] - team.raftPosition[0]) * progress;
                const plankZ = team.raftPosition[2] + (islandPosition[2] - team.raftPosition[2]) * progress;
                
                onlinePlanks.push({
                  id: `plank-${team.id}-${i}`,
                  position: [plankX, 0.1, plankZ],
                  rotation: [0, Math.atan2(team.raftPosition[2] - islandPosition[2], team.raftPosition[0] - islandPosition[0]), 0],
                  color: 'beige',
                  teamId: team.id
                });
              }
            });

            set({
              teams,
              planks: onlinePlanks,
              currentPlayer,
              currentTurnIndex: gameState.currentTurnIndex,
              currentRound: gameState.currentRound,
              winningTeam: gameState.winningTeam || null,
              diceHistory,
              pendingDiceEffect: null,
              gamePhase: gameState.winningTeam ? "ended" : "playing"
            });

            console.log('ONLINE TEAM EFFECT APPLIED SUCCESSFULLY');
          } else {
            console.error('Error applying team effect:', data.error);
          }
        } catch (error) {
          console.error('Network error applying team effect:', error);
        }
        return;
      }

      // Handle local games (existing logic)
      if (!state.currentPlayer) return;

      const { diceResult, selectionType } = state.pendingDiceEffect;
      const selectedTeam = state.teams.find(t => t.id === selectedTeamId);
      const currentPlayerTeam = state.teams.find(t => t.players.includes(state.currentPlayer!.id));
      
      if (!selectedTeam || !currentPlayerTeam) return;

      // Create immutable copies of teams
      const newTeams = state.teams.map(team => {
        if (team.id === selectedTeam.id || team.id === currentPlayerTeam.id) {
          return { ...team }; // Create a copy of teams that will be modified
        }
        return team;
      });

      // Get references to the copied teams
      const selectedTeamCopy = newTeams.find(t => t.id === selectedTeamId)!;
      const currentPlayerTeamCopy = newTeams.find(t => t.players.includes(state.currentPlayer!.id))!;
      
      let effectMessage = "";

      switch (selectionType) {
        case 'steal':
          if (selectedTeamCopy.planksToIsland > 0) {
            selectedTeamCopy.planksToIsland--;
            currentPlayerTeamCopy.planksToIsland++;
            effectMessage = `Equipo ${currentPlayerTeamCopy.color} robó 1 tabla del Equipo ${selectedTeamCopy.color}`;
          } else {
            effectMessage = `Equipo ${selectedTeamCopy.color} no tiene tablas para robar`;
          }
          break;
        
        case 'give':
          selectedTeamCopy.planksToIsland++;
          currentPlayerTeamCopy.planksToIsland++;
          effectMessage = `Equipos ${currentPlayerTeamCopy.color} y ${selectedTeamCopy.color} recibieron 1 tabla cada uno`;
          break;
        
        case 'switch':
          const tempPlanks = currentPlayerTeamCopy.planksToIsland;
          currentPlayerTeamCopy.planksToIsland = selectedTeamCopy.planksToIsland;
          selectedTeamCopy.planksToIsland = tempPlanks;
          effectMessage = `Equipos ${currentPlayerTeamCopy.color} (${currentPlayerTeamCopy.planksToIsland} tablas) y ${selectedTeamCopy.color} (${selectedTeamCopy.planksToIsland} tablas) intercambiaron`;
          break;
        
        case 'donate':
          if (currentPlayerTeamCopy.planksToIsland > 0) {
            currentPlayerTeamCopy.planksToIsland--;
            selectedTeamCopy.planksToIsland++;
            effectMessage = `Equipo ${currentPlayerTeamCopy.color} donó 1 tabla al Equipo ${selectedTeamCopy.color}`;
          } else {
            effectMessage = `Equipo ${currentPlayerTeamCopy.color} no tiene tablas para donar`;
          }
          break;
        
        default:
          effectMessage = "Efecto no reconocido";
      }

      // Create history entry
      const historyEntry: DiceHistoryEntry = {
        id: `dice-${Date.now()}`,
        playerName: state.currentPlayer.name,
        playerCode: state.currentPlayer.code,
        teamColor: state.currentPlayer.teamColor,
        diceResult: diceResult,
        effect: effectMessage,
        timestamp: new Date()
      };

      // Update planks for visual representation
      const newPlanks = [...state.planks];
      // Remove old planks and recreate based on new team states
      newPlanks.length = 0;
      
      newTeams.forEach((team) => {
        for (let i = 1; i <= team.planksToIsland; i++) {
          if (team.distanceToIsland > 1) {
            const progress = (i - 1) / (team.distanceToIsland - 1);
            const islandPosition = [0, 0, 0];
            const plankX = team.raftPosition[0] + (islandPosition[0] - team.raftPosition[0]) * progress;
            const plankZ = team.raftPosition[2] + (islandPosition[2] - team.raftPosition[2]) * progress;
            
            newPlanks.push({
              id: `plank-${team.id}-${i}`,
              position: [plankX, 0.1, plankZ],
              rotation: [0, Math.atan2(team.raftPosition[2] - islandPosition[2], team.raftPosition[0] - islandPosition[0]), 0],
              color: 'beige',
              teamId: team.id
            });
          }
        }
      });

      // Check for win condition
      const winningTeam = newTeams.find(team => team.planksToIsland >= team.distanceToIsland);

      if (winningTeam) {
        set({
          gamePhase: "ended",
          teams: newTeams,
          planks: newPlanks,
          winningTeam: winningTeam.id,
          diceHistory: [historyEntry, ...state.diceHistory].slice(0, 20),
          pendingDiceEffect: null
        });
      } else {
        // Move to next turn
        const nextTurnIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
        const nextPlayer = state.players.find(p => p.id === state.turnOrder[nextTurnIndex]) || state.currentPlayer;
        const totalPlayers = state.teams.reduce((sum, team) => sum + team.players.length, 0);
        const newRound = Math.floor((state.currentTurnIndex + 1) / totalPlayers) + 1;

        set({
          teams: newTeams,
          planks: newPlanks,
          currentTurnIndex: nextTurnIndex,
          currentPlayer: nextPlayer,
          currentRound: newRound,
          diceHistory: [historyEntry, ...state.diceHistory].slice(0, 20),
          pendingDiceEffect: null
        });

        // Start NPC turn if next player is NPC
        if (nextPlayer?.isNPC && !state.isOnlineGame) {
          setTimeout(() => get().startAutoNPCTurn(), 1000);
        }
      }

      console.log('LOCAL TEAM EFFECT APPLIED SUCCESSFULLY');
    },

    // Online game restart functions
    proposeRestartGame: async () => {
      const state = get();
      if (!state.isOnlineGame || !state.onlineRoomId || !state.authenticatedUser) return;

      try {
        const response = await fetch(`/api/rooms/${state.onlineRoomId}/propose-restart`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: state.authenticatedUser.uniqueId })
        });

        const data = await response.json();
        if (data.success && data.gameState) {
          set({ restartProposal: data.gameState.restartProposal });
        }
      } catch (error) {
        console.error('Error proposing restart:', error);
      }
    },

    voteOnRestart: async (vote: 'yes' | 'no') => {
      const state = get();
      if (!state.isOnlineGame || !state.onlineRoomId || !state.authenticatedUser) return;

      try {
        const response = await fetch(`/api/rooms/${state.onlineRoomId}/vote-restart`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            playerId: state.authenticatedUser.uniqueId,
            vote 
          })
        });

        const data = await response.json();
        if (data.success && data.gameState) {
          set({ restartProposal: data.gameState.restartProposal });
          
          // If approved, automatically reset the game
          if (data.gameState.restartProposal?.status === 'approved') {
            setTimeout(() => get().resetGameAfterApproval(), 1000);
          }
          
          // If rejected, automatically go to menu
          if (data.gameState.restartProposal?.status === 'rejected') {
            setTimeout(() => get().resetToMenu(), 3000);
          }
        }
      } catch (error) {
        console.error('Error voting on restart:', error);
      }
    },

    forceReturnToMenu: async () => {
      const state = get();
      if (!state.isOnlineGame || !state.onlineRoomId || !state.authenticatedUser) return;

      try {
        const response = await fetch(`/api/rooms/${state.onlineRoomId}/force-menu`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: state.authenticatedUser.uniqueId })
        });

        const data = await response.json();
        if (data.success) {
          // Reset to menu for all players
          get().resetToMenu();
        }
      } catch (error) {
        console.error('Error forcing return to menu:', error);
      }
    },

    resetGameAfterApproval: async () => {
      const state = get();
      if (!state.isOnlineGame || !state.onlineRoomId || !state.authenticatedUser) return;

      try {
        const response = await fetch(`/api/rooms/${state.onlineRoomId}/reset-game`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: state.authenticatedUser.uniqueId })
        });

        const data = await response.json();
        if (data.success && data.gameState) {
          // Reinitialize the game with new state
          const currentUserId = state.authenticatedUser.uniqueId;
          
          // Get room details
          const roomResponse = await fetch(`/api/rooms/${state.onlineRoomId}`);
          const roomData = await roomResponse.json();
          
          if (roomData && roomData.players) {
            get().initializeOnlineGame(
              state.playersPerTeam,
              state.numTeams,
              roomData.players.map((p: any) => p.name),
              roomData.players.map(() => 'player' as const),
              state.onlineRoomId,
              data.gameState
            );
          }
        }
      } catch (error) {
        console.error('Error resetting game:', error);
      }
    },
  }))
);