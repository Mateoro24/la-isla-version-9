import { Team, Player, Plank, Island } from "./stores/useBridgeGame";

export function initializeGameState(
  playersPerTeam: number,
  numTeams: number,
  playerNames: string[],
  playerTypes?: ('player' | 'npc')[],
  authenticatedUserFigureString?: string
) {
  const teamColors = ['Azul', 'Verde', 'Rojo', 'Amarillo', 'Púrpura', 'Naranja'];
  const teams: Team[] = [];
  const players: Player[] = [];
  const planks: Plank[] = [];

  // Calculate distance to island based on number of teams
  const distanceToIsland = getDistanceToIsland(numTeams);

  // Position rafts around the island - increased distance to move rafts farther away
  const raftRadius = 18;

  for (let teamIndex = 0; teamIndex < numTeams; teamIndex++) {
    const angle = (teamIndex / numTeams) * Math.PI * 2;
    const raftX = Math.cos(angle) * raftRadius;
    const raftZ = Math.sin(angle) * raftRadius;

    const team: Team = {
      id: `team-${teamIndex}`,
      color: teamColors[teamIndex] || `Equipo${teamIndex + 1}`, // Fallback si no hay suficientes colores
      players: [],
      raftPosition: [raftX, 0, raftZ],
      planksToIsland: 0,
      distanceToIsland
    };

    // Create players for this team
    for (let playerIndex = 0; playerIndex < playersPerTeam; playerIndex++) {
      const playerNameIndex = teamIndex * playersPerTeam + playerIndex;
      const playerName = playerNames[playerNameIndex] || `Jugador ${playerNameIndex + 1}`;
      const playerId = `player-${teamIndex}-${playerIndex}`;

      const player: Player = {
        id: playerId,
        name: playerName,
        teamColor: team.color,
        code: `${String.fromCharCode(65 + playerIndex)}${team.color?.charAt(0)?.toUpperCase() || 'T'}`, // A, B, C, D, E + team color
        position: [
          raftX + (playerIndex - playersPerTeam/2) * 0.8,
          0.5,
          raftZ
        ] as [number, number, number],
        spriteIndex: (playerNameIndex % 5) + 1,
        isNPC: playerTypes ? playerTypes[playerNameIndex] === 'npc' : false,
        figureString: playerNameIndex === 0 ? authenticatedUserFigureString : undefined // Assign figureString to the first player (user)
      };

      players.push(player);
      team.players.push(player.id);
    }

    teams.push(team);
  }

  // Create round-based turn order
  const turnOrder = createRoundBasedTurnOrder(players, teams);

  const island: Island = {
    position: [0, 0, 0]
  };

  console.log("Game initialized:", { teams, players, turnOrder, distanceToIsland });

  return {
    teams,
    players,
    planks,
    island,
    turnOrder
  };
}

export function applyDiceEffect(
  diceResult: number,
  currentPlayer: Player,
  teams: Team[],
  players: Player[],
  planks: Plank[]
) {
  console.log(`Applying dice effect ${diceResult} for player ${currentPlayer.name}`);

  const newTeams = [...teams];
  const newPlayers = [...players];
  const newPlanks = [...planks];

  const currentTeam = newTeams.find(t => t.players.includes(currentPlayer.id));
  if (!currentTeam) return { teams: newTeams, players: newPlayers, planks: newPlanks, effectMessage: "Error: Equipo no encontrado" };

  // Effects will be handled after this block

  let effectMessage = "";

  switch (diceResult) {
    case 1: // Add plank to island
      effectMessage = addPlankToTeam(currentTeam, newPlanks);
      break;

    case 2: // Steal plank from other team
      effectMessage = stealPlankFromOtherTeam(currentTeam, newTeams, newPlanks);
      break;

    case 3: // Add plank to self and another team
      const msg1 = addPlankToTeam(currentTeam, newPlanks);
      const msg2 = addPlankToRandomOtherTeam(currentTeam, newTeams, newPlanks);
      effectMessage = `${msg1}. ${msg2}`;
      break;

    case 4: // Switch total planks with another team
      effectMessage = switchPlanksWithRandomTeam(currentTeam, newTeams);
      break;

    case 5: // Lose a plank
      effectMessage = removePlankFromTeam(currentTeam, newPlanks);
      break;

    case 6: // Give plank to another team
      effectMessage = givePlankToRandomTeam(currentTeam, newTeams, newPlanks);
      break;

    default:
      effectMessage = "Efecto desconocido";
  }

  return { teams: newTeams, players: newPlayers, planks: newPlanks, effectMessage };
}

function getDistanceToIsland(numTeams: number): number {
  // Always return 8 planks required to win, regardless of number of teams
  return 8;
}

function addPlankToTeam(team: Team, planks: Plank[]): string {
  if (team.planksToIsland >= team.distanceToIsland) {
    return `Equipo ${team.color} ya alcanzó el límite de tablas`;
  }

  team.planksToIsland++;

  // Define safe distances from raft and island
  const raftRadius = 3.5; // Distancia mínima desde el centro de la balsa
  const islandRadius = 2.5; // Distancia mínima desde el centro de la isla
  
  const islandPosition = [0, 0, 0]; // Island is at center
  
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
  
  // Calculate available distance for planks
  const availableDistance = Math.sqrt((endX - startX) * (endX - startX) + (endZ - startZ) * (endZ - startZ));
  
  // Position plank along the safe path
  const progress = (team.planksToIsland - 1) / (team.distanceToIsland - 1);
  const plankX = startX + (endX - startX) * progress;
  const plankZ = startZ + (endZ - startZ) * progress;

  const newPlank: Plank = {
    id: `plank-${team.id}-${team.planksToIsland}`, // Deterministic ID for sync
    position: [plankX, 0.1, plankZ], // Slightly above water
    rotation: [0, Math.atan2(team.raftPosition[2] - islandPosition[2], team.raftPosition[0] - islandPosition[0]), 0],
    color: 'beige',
    teamId: team.id
  };

  planks.push(newPlank);
  const message = `Equipo ${team.color} añadió 1 tabla (Total: ${team.planksToIsland}/${team.distanceToIsland})`;
  console.log(message);
  return message;
}

function removePlankFromTeam(team: Team, planks: Plank[]): string {
  if (team.planksToIsland <= 0) {
    return `Equipo ${team.color} no tiene tablas para perder`;
  }

  // Find the last plank for this team
  const teamPlanks = planks.filter(p => p.teamId === team.id);
  if (teamPlanks.length > 0) {
    const lastPlank = teamPlanks[teamPlanks.length - 1];
    const plankIndex = planks.findIndex(p => p.id === lastPlank.id);
    if (plankIndex >= 0) {
      planks.splice(plankIndex, 1);
      team.planksToIsland--;
      const message = `Equipo ${team.color} perdió 1 tabla (Total: ${team.planksToIsland}/${team.distanceToIsland})`;
      console.log(message);
      return message;
    }
  }

  return `No se pudo remover tabla del equipo ${team.color}`;
}

function stealPlankFromOtherTeam(currentTeam: Team, teams: Team[], planks: Plank[]): string {
  const otherTeams = teams.filter(t => t.id !== currentTeam.id && t.planksToIsland > 0);
  if (otherTeams.length === 0) {
    return `Equipo ${currentTeam.color} no pudo robar - ningún equipo tiene tablas`;
  }

  const randomTeam = otherTeams[Math.floor(Math.random() * otherTeams.length)];
  removePlankFromTeam(randomTeam, planks);
  addPlankToTeam(currentTeam, planks);

  const message = `Equipo ${currentTeam.color} robó 1 tabla del Equipo ${randomTeam.color}`;
  console.log(message);
  return message;
}

function addPlankToRandomOtherTeam(currentTeam: Team, teams: Team[], planks: Plank[]): string {
  const otherTeams = teams.filter(t => t.id !== currentTeam.id);
  if (otherTeams.length === 0) {
    return `No hay otros equipos disponibles`;
  }

  const randomTeam = otherTeams[Math.floor(Math.random() * otherTeams.length)];
  const message = addPlankToTeam(randomTeam, planks);

  console.log(`Team ${currentTeam.color} gave plank to team ${randomTeam.color}`);
  return `Equipo ${randomTeam.color} también recibió 1 tabla`;
}

function givePlankToRandomTeam(currentTeam: Team, teams: Team[], planks: Plank[]): string {
  const otherTeams = teams.filter(t => t.id !== currentTeam.id);
  if (otherTeams.length === 0) {
    return `No hay otros equipos disponibles`;
  }

  const randomTeam = otherTeams[Math.floor(Math.random() * otherTeams.length)];
  addPlankToTeam(randomTeam, planks);

  const message = `Equipo ${currentTeam.color} añadió 1 tabla nueva al Equipo ${randomTeam.color}`;
  console.log(message);
  return message;
}

function switchPlanksWithRandomTeam(currentTeam: Team, teams: Team[]): string {
  const otherTeams = teams.filter(t => t.id !== currentTeam.id);
  if (otherTeams.length === 0) {
    return `No hay otros equipos para intercambiar`;
  }

  const randomTeam = otherTeams[Math.floor(Math.random() * otherTeams.length)];

  // Switch the total number of planks between teams
  const tempPlanks = currentTeam.planksToIsland;
  currentTeam.planksToIsland = randomTeam.planksToIsland;
  randomTeam.planksToIsland = tempPlanks;

  const message = `Equipo ${currentTeam.color} (${currentTeam.planksToIsland} tablas) intercambió con Equipo ${randomTeam.color} (${randomTeam.planksToIsland} tablas)`;
  console.log(message);
  return message;
}

function switchRaftsWithRandomPlayer(currentPlayer: Player, players: Player[], teams: Team[]) {
  const otherPlayers = players.filter(p => p.id !== currentPlayer.id);
  if (otherPlayers.length === 0) return;

  const randomPlayer = otherPlayers[Math.floor(Math.random() * otherPlayers.length)];

  // Get current teams
  const currentTeam = teams.find(t => t.players.includes(currentPlayer.id));
  const otherTeam = teams.find(t => t.players.includes(randomPlayer.id));

  if (!currentTeam || !otherTeam) return;

  // Update player team colors and codes
  const oldCurrentColor = currentPlayer.teamColor;
  const oldOtherColor = randomPlayer.teamColor;

  currentPlayer.teamColor = oldOtherColor;
  currentPlayer.code = `${currentPlayer.name.charAt(0).toUpperCase()}${oldOtherColor.charAt(0).toUpperCase()}`;
  currentPlayer.position = [otherTeam.raftPosition[0], 0.5, otherTeam.raftPosition[2]];

  randomPlayer.teamColor = oldCurrentColor;
  randomPlayer.code = `${randomPlayer.name.charAt(0).toUpperCase()}${oldCurrentColor.charAt(0).toUpperCase()}`;
  randomPlayer.position = [currentTeam.raftPosition[0], 0.5, currentTeam.raftPosition[2]];

  // Update team player lists
  currentTeam.players = currentTeam.players.filter(id => id !== currentPlayer.id);
  currentTeam.players.push(randomPlayer.id);

  otherTeam.players = otherTeam.players.filter(id => id !== randomPlayer.id);
  otherTeam.players.push(currentPlayer.id);

  console.log(`${currentPlayer.name} switched rafts with ${randomPlayer.name}`);
}

export function checkWinCondition(teams: Team[]): Team | null {
  // A team wins when they reach exactly the required number of planks to the island
  const winningTeam = teams.find(team => team.planksToIsland >= team.distanceToIsland) || null;

  if (winningTeam) {
    console.log(`¡VICTORIA! Equipo ${winningTeam.color} ha ganado con ${winningTeam.planksToIsland} tablas de ${winningTeam.distanceToIsland} requeridas!`);
  }

  return winningTeam;
}

export function getNextPlayer(currentPlayerId: string, turnOrder: string[]): string {
  const currentIndex = turnOrder.indexOf(currentPlayerId);
  const nextIndex = (currentIndex + 1) % turnOrder.length;
  return turnOrder[nextIndex];
}

// Create round-based turn order: A players first, then B players, etc.
export function createRoundBasedTurnOrder(players: Player[], teams: Team[]): string[] {
  const turnOrder: string[] = [];
  const maxPlayersPerTeam = Math.max(...teams.map(team => team.players.length));

  // For each player position (A, B, C, D, E)
  for (let round = 0; round < maxPlayersPerTeam; round++) {
    // Go through each team
    teams.forEach(team => {
      if (round < team.players.length) {
        const playerId = team.players[round];
        turnOrder.push(playerId);
      }
    });
  }

  return turnOrder;
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}