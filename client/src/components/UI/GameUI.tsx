import { useState } from "react";
import { useBridgeGame } from "../../lib/stores/useBridgeGame";
import { Button } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import DiceRoller from "./DiceRoller";
import DiceHistory from "./DiceHistory";
import DraggableElement from "./DraggableElement";
import TeamSelector from "./TeamSelector";
import { Badge } from "./badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./alert-dialog";

// Online game ending UI component
interface OnlineGameEndingUIProps {
  isHost: boolean;
  restartProposal: {
    proposedBy: string;
    votes: Array<{
      playerId: string;
      playerName: string;
      vote: 'yes' | 'no' | 'pending';
    }>;
    status: 'pending' | 'approved' | 'rejected';
  } | null;
  onProposeRestart: () => void;
  onVoteRestart: (vote: 'yes' | 'no') => void;
  onForceMenu: () => void;
  authenticatedUserId: string;
}

function OnlineGameEndingUI({ 
  isHost, 
  restartProposal, 
  onProposeRestart, 
  onVoteRestart, 
  onForceMenu, 
  authenticatedUserId 
}: OnlineGameEndingUIProps) {
  // If there's a restart proposal, show voting interface
  if (restartProposal) {
    const currentUserVote = restartProposal.votes.find(v => v.playerId === authenticatedUserId);
    const pendingVotes = restartProposal.votes.filter(v => v.vote === 'pending');
    const yesVotes = restartProposal.votes.filter(v => v.vote === 'yes');
    const noVotes = restartProposal.votes.filter(v => v.vote === 'no');

    if (restartProposal.status === 'approved') {
      return (
        <div className="space-y-3">
          <div className="bg-green-900/30 rounded p-3 border border-green-600">
            <p className="text-green-400 font-bold text-center">✅ ¡Votación Aprobada!</p>
            <p className="text-green-300 text-sm text-center">
              ¡Todos votaron SÍ!<br/>
              Iniciando nueva partida...
            </p>
          </div>
        </div>
      );
    }

    if (restartProposal.status === 'rejected') {
      return (
        <div className="space-y-3">
          <div className="bg-red-900/30 rounded p-3 border border-red-600">
            <p className="text-red-400 font-bold text-center">❌ Votación Rechazada</p>
            <p className="text-red-300 text-sm text-center">
              Al menos un jugador votó NO.<br/>
              Regresando al menú principal...
            </p>
          </div>
        </div>
      );
    }

    // Show voting interface
    return (
      <div className="space-y-3">
        <div className="bg-blue-900/30 rounded p-3 border border-blue-600">
          <p className="text-blue-400 font-bold text-center">🗳️ ¿VOLVER A JUGAR?</p>
          <p className="text-blue-300 text-sm text-center mb-3">
            <span className="font-bold text-yellow-300">TODOS</span> los jugadores deben votar SÍ para continuar.<br/>
            Si hay un solo voto NO, regresaremos al menú principal.
          </p>
          
          {/* Voting status */}
          <div className="space-y-2 mb-3">
            {restartProposal.votes.map(vote => (
              <div key={vote.playerId} className="flex justify-between items-center text-sm">
                <span className="text-white">{vote.playerName}</span>
                <span className={
                  vote.vote === 'yes' ? 'text-green-400' :
                  vote.vote === 'no' ? 'text-red-400' : 'text-yellow-400'
                }>
                  {vote.vote === 'yes' ? '✅ Sí' :
                   vote.vote === 'no' ? '❌ No' : '⏳ Esperando...'}
                </span>
              </div>
            ))}
          </div>

          {/* Voting buttons for current user */}
          {currentUserVote?.vote === 'pending' && (
            <div className="flex space-x-2">
              <Button 
                onClick={() => onVoteRestart('yes')}
                className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold"
              >
                ✅ SÍ
              </Button>
              <Button 
                onClick={() => onVoteRestart('no')}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold text-xs px-2"
              >
                ❌ NO (AL MENÚ)
              </Button>
            </div>
          )}

          {currentUserVote?.vote !== 'pending' && (
            <div className="text-center text-sm text-gray-400">
              Ya has votado: {currentUserVote?.vote === 'yes' ? '✅ Sí' : '❌ No'}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Host-only initial options
  if (isHost) {
    return (
      <div className="space-y-3">
        <div className="bg-yellow-900/30 rounded p-3 border border-yellow-600 mb-3">
          <p className="text-yellow-400 font-bold text-center">👑 Opciones del Host</p>
        </div>
        
        <Button 
          onClick={onProposeRestart}
          className="w-full bg-cyan-600 hover:bg-cyan-500 text-black font-bold"
        >
          🎮 Proponer: ¿VOLVER A JUGAR?
        </Button>
        
        <Button 
          onClick={onForceMenu}
          className="w-full bg-amber-600 hover:bg-amber-500 text-black font-bold"
        >
          📋 Volver al Menú (Todos)
        </Button>
      </div>
    );
  }

  // Non-host waiting message
  return (
    <div className="space-y-3">
      <div className="bg-gray-900/30 rounded p-3 border border-gray-600">
        <p className="text-gray-400 text-center">
          ⏳ Esperando decisión del host...
        </p>
      </div>
    </div>
  );
}

// Component for togglable team progress display
function LeaderboardTable() {
  const [isVisible, setIsVisible] = useState(false);
  const [isCompact, setIsCompact] = useState(true);
  const { teams } = useBridgeGame();

  const toggleVisibility = () => {
    setIsVisible(!isVisible);
  };

  const toggleSize = () => {
    setIsCompact(!isCompact);
  };

  const getTeamColor = (color: string) => {
    const colorMap: { [key: string]: string } = {
      'rojo': '#ef4444',
      'azul': '#3b82f6', 
      'verde': '#22c55e',
      'amarillo': '#eab308',
      'púrpura': '#a855f7',
      'naranja': '#f97316'
    };
    return colorMap[color.toLowerCase()] || '#6b7280';
  };

  // Sort teams by progress (descending)
  const sortedTeams = [...teams].sort((a, b) => {
    const progressA = (a.planksToIsland / a.distanceToIsland) * 100;
    const progressB = (b.planksToIsland / b.distanceToIsland) * 100;
    return progressB - progressA;
  });

  return (
    <div className="flex flex-col space-y-2">
      <div className="flex items-center space-x-1">
        <Button
          onClick={toggleVisibility}
          size="sm"
          className="border text-white hover:bg-white hover:text-black px-2 py-1 text-xs font-bold"
          style={{
            borderRadius: '0px',
            fontFamily: 'monospace',
            background: '#B8860B',
            border: '2px solid #8B7355',
            imageRendering: 'pixelated',
            boxShadow: '2px 2px 0px #654321'
          }}
        >
          {isVisible ? 'OCULTAR' : 'VER PROGRESO'}
        </Button>
        
        {isVisible && (
          <Button
            onClick={toggleSize}
            size="sm"
            className="bg-black/80 border border-gray-400 text-gray-400 hover:bg-gray-400 hover:text-black px-2 py-1 text-xs"
            style={{
              borderRadius: '4px',
              fontFamily: 'monospace'
            }}
          >
            {isCompact ? '⇱' : '⇲'}
          </Button>
        )}
      </div>
      
      {isVisible && (
        <div className={`bg-amber-900/90 border border-yellow-400 rounded ${isCompact ? 'text-xs' : 'text-sm'}`}
          style={{
            fontFamily: 'monospace',
            width: isCompact ? 'fit-content' : 'auto',
            minWidth: isCompact ? '180px' : '250px'
          }}
        >
          <div className="bg-yellow-900/50 px-2 py-1 border-b border-yellow-400">
            <span className="text-yellow-300 font-bold">🏆 POSICIONES ISLA 🏆</span>
          </div>
          
          <div className="overflow-auto" style={{ maxHeight: isCompact ? '120px' : '200px' }}>
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-600">
                  <th className="text-left px-2 py-1 text-yellow-300">#</th>
                  <th className="text-left px-1 py-1 text-yellow-300">Equipo</th>
                  <th className="text-center px-1 py-1 text-yellow-300">Actual</th>
                  <th className="text-center px-1 py-1 text-yellow-300">Meta</th>
                  {!isCompact && <th className="text-center px-1 py-1 text-yellow-300">%</th>}
                </tr>
              </thead>
              <tbody>
                {sortedTeams.map((team, index) => {
                  const progress = Math.round((team.planksToIsland / team.distanceToIsland) * 100);
                  const isWinning = progress === 100;
                  return (
                    <tr key={team.id} className={`${isWinning ? 'bg-green-900/30' : 'hover:bg-gray-800/50'} transition-colors`}>
                      <td className="px-2 py-1 text-white font-bold">{index + 1}</td>
                      <td className="px-1 py-1 flex items-center space-x-1">
                        <div 
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: getTeamColor(team.color) }}
                        />
                        <span className={`text-white font-bold ${isCompact ? 'text-xs' : 'text-sm'}`}>
                          {team.color.charAt(0).toUpperCase() + team.color.slice(1)}
                        </span>
                        {isWinning && <span className="text-yellow-400">👑</span>}
                      </td>
                      <td className="text-center px-1 py-1 text-white font-bold">{team.planksToIsland}</td>
                      <td className="text-center px-1 py-1 text-gray-300">{team.distanceToIsland}</td>
                      {!isCompact && (
                        <td className="text-center px-1 py-1">
                          <span className={`font-bold ${
                            progress >= 80 ? 'text-green-400' :
                            progress >= 50 ? 'text-yellow-400' :
                            'text-gray-400'
                          }`}>
                            {progress}%
                          </span>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// Compact Game Info Component
function CompactGameInfo({ currentPlayer, currentRound, getCurrentTeamColor }: any) {
  const [isVisible, setIsVisible] = useState(true);

  return (
    <div className="flex items-center space-x-1">
      <Button
        onClick={() => setIsVisible(!isVisible)}
        size="sm"
        className="bg-black/80 border border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black px-2 py-1 text-xs font-bold"
        style={{ borderRadius: '4px', fontFamily: 'monospace' }}
      >
        {isVisible ? '📊 ✕' : '📊 ◊'}
      </Button>
      
      {isVisible && currentPlayer && (
        <div className="bg-black/90 border border-cyan-400 rounded px-3 py-1 flex items-center space-x-2" style={{ fontFamily: 'monospace' }}>
          <span className="text-cyan-300 text-xs font-bold">R{currentRound}</span>
          <div className={`w-2 h-2 rounded-full bg-${getCurrentTeamColor()}-500`} />
          <span className="text-white text-xs font-bold">{currentPlayer.name}</span>
        </div>
      )}
    </div>
  );
}

// Compact Rules Component
function CompactRules() {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="flex flex-col space-y-1">
      <Button
        onClick={() => setIsVisible(!isVisible)}
        size="sm"
        className="bg-black/80 border border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-black px-2 py-1 text-xs font-bold"
        style={{ borderRadius: '4px', fontFamily: 'monospace' }}
      >
        {isVisible ? '📜 ✕' : '📜 ≡'}
      </Button>
      
      {isVisible && (
        <div className="bg-black/90 border border-purple-400 rounded text-xs" style={{ fontFamily: 'monospace', maxWidth: '200px' }}>
          <div className="bg-purple-900/50 px-2 py-1 border-b border-purple-400">
            <span className="text-purple-300 font-bold">EFECTOS</span>
          </div>
          <div className="p-2 space-y-1 text-gray-300">
            <div>🎯1: +1 tabla</div>
            <div>🔄2: Robar 1 tabla</div>
            <div>🤝3: +1 tú, +1 otro</div>
            <div>↔️4: Intercambiar</div>
            <div>❌5: -1 tabla</div>
            <div>🎁6: Dar 1 tabla</div>
          </div>
        </div>
      )}
    </div>
  );
}

// Compact Controls Component
function CompactControls() {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="flex flex-col space-y-1">
      <Button
        onClick={() => setIsVisible(!isVisible)}
        size="sm"
        className="bg-black/80 border border-green-400 text-green-400 hover:bg-green-400 hover:text-black px-2 py-1 text-xs font-bold"
        style={{ borderRadius: '4px', fontFamily: 'monospace' }}
      >
        {isVisible ? '⌨️ ✕' : '⌨️ ?'}
      </Button>
      
      {isVisible && (
        <div className="bg-black/90 border border-green-400 rounded text-xs" style={{ fontFamily: 'monospace' }}>
          <div className="bg-green-900/50 px-2 py-1 border-b border-green-400">
            <span className="text-green-300 font-bold">CONTROLES</span>
          </div>
          <div className="p-2 space-y-1 text-gray-300">
            <div>ESPACIO: Lanzar</div>
            <div>ENTER: Confirmar</div>
          </div>
        </div>
      )}
    </div>
  );
}

// Compact NPC Indicator
function CompactNPCIndicator({ isNPCTurn, npcAction }: any) {
  if (!isNPCTurn) return null;

  return (
    <div className="bg-purple-900/90 border border-purple-400 rounded px-3 py-1 flex items-center space-x-2 animate-pulse" style={{ fontFamily: 'monospace' }}>
      <span className="text-purple-400 text-sm">🤖</span>
      <div className="text-purple-200 text-xs font-bold">{npcAction}</div>
    </div>
  );
}

// Component for exit button with confirmation
function ExitGameButton({ onBackToMenu }: { onBackToMenu?: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          size="sm"
          className="bg-red-800/80 border border-red-400 text-red-400 hover:bg-red-400 hover:text-black px-2 py-1 text-xs font-bold flex items-center space-x-1"
          style={{
            borderRadius: '4px',
            fontFamily: 'monospace'
          }}
        >
          <span>🚪</span>
          <span>SALIR</span>
        </Button>
      </AlertDialogTrigger>
      
      <AlertDialogContent className="bg-black/95 border-2 border-red-400 text-white max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-red-400 flex items-center space-x-2">
            <span>⚠️</span>
            <span>Abandonar Partida</span>
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-300">
            ¿Estás seguro que quieres abandonar la partida?
            <br /><br />
            <div className="bg-red-900/30 border border-red-600 rounded p-3 text-red-300">
              <strong>⚠️ Advertencia:</strong>
              <br />El juego seguirá sin ti, pero al finalizar en vez de ganar puntos terminarás perdiendo por abandono.
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <AlertDialogFooter className="space-x-2">
          <AlertDialogCancel className="bg-gray-700 hover:bg-gray-600 text-white border-gray-600">
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction 
            onClick={onBackToMenu}
            className="bg-red-600 hover:bg-red-500 text-white font-bold"
          >
            Estoy Seguro, Abandonar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface GameUIProps {
  onBackToMenu?: () => void;
}

export default function GameUI({ onBackToMenu }: GameUIProps) {
  const { 
    teams, 
    players,
    currentPlayer, 
    gamePhase, 
    turnOrder,
    currentTurnIndex,
    currentRound,
    resetGame,
    winningTeam,
    lastLocalGameConfig,
    replayLastLocalGame,
    isNPCTurn,
    npcAction,
    isOnlineGame,
    authenticatedUser,
    onlineRoomId,
    restartProposal,
    proposeRestartGame,
    voteOnRestart,
    forceReturnToMenu
  } = useBridgeGame();

  const getCurrentTeamColor = () => {
    if (!currentPlayer) return 'blue';
    return currentPlayer.teamColor.toLowerCase();
  };

  const getTeamProgress = (teamId: string) => {
    const team = teams.find(t => t.id === teamId);
    return team ? team.planksToIsland : 0;
  };

  const getTeamDistance = () => {
    const team = teams.find(t => t.players.includes(currentPlayer?.id || ''));
    return team ? team.distanceToIsland : 8;
  };

  if (gamePhase === 'ended' && winningTeam) {
    const winningTeamData = teams.find(team => team.id === winningTeam);

    return (
      <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-50">
        <Card className="bg-black/90 border-4 border-yellow-400 text-center max-w-md">
          <CardHeader>
            <CardTitle className="text-4xl font-bold text-yellow-400 mb-4">
              🏆 ¡VICTORIA! 🏆
            </CardTitle>
            <div className="text-2xl text-white mb-2">
              ¡Equipo <span className={`font-bold text-${winningTeamData?.color.toLowerCase()}-400`}>
                {winningTeamData?.color}
              </span> Ganó!
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-cyan-300">
                ¡Construyó exitosamente un puente a la isla con {winningTeamData?.planksToIsland} tablas!
              </p>
              <div className="bg-cyan-900/30 rounded p-3 border border-cyan-600">
                <p className="text-cyan-200 font-bold mb-2">Jugadores Ganadores:</p>
                <div className="space-y-1">
                  {winningTeamData?.players.map(playerId => {
                    const player = players.find(p => p.id === playerId);
                    return player ? (
                      <div key={playerId} className="text-white text-sm">
                        🏆 {player.name}
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
              <div className="space-y-4 pt-4">
                {/* Online game ending options */}
                {isOnlineGame && (
                  <OnlineGameEndingUI 
                    isHost={authenticatedUser?.uniqueId === players[0]?.id || authenticatedUser?.uniqueId === players[0]?.serverId}
                    restartProposal={restartProposal}
                    onProposeRestart={proposeRestartGame}
                    onVoteRestart={voteOnRestart}
                    onForceMenu={forceReturnToMenu}
                    authenticatedUserId={authenticatedUser?.uniqueId || ''}
                  />
                )}
                
                {/* Local game options */}
                {!isOnlineGame && (
                  <>
                    {lastLocalGameConfig && (
                      <Button 
                        onClick={replayLastLocalGame}
                        className="w-full bg-cyan-600 hover:bg-cyan-500 text-black font-bold"
                      >
                        🎮 Jugar de Nuevo 🎮
                      </Button>
                    )}
                    {onBackToMenu && (
                      <Button 
                        onClick={onBackToMenu}
                        className="w-full bg-amber-600 hover:bg-amber-500 text-black font-bold"
                      >
                        📋 Volver al Menú 📋
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Compact Top UI Bar */}
      <div className="absolute top-4 left-4 right-4 z-50 flex justify-between items-start pointer-events-none">
        {/* Left side - NPC Indicator */}
        <div className="pointer-events-auto">
          <CompactNPCIndicator isNPCTurn={isNPCTurn} npcAction={npcAction} />
        </div>

        {/* Center - Game Info */}
        <div className="pointer-events-auto">
          <CompactGameInfo 
            currentPlayer={currentPlayer} 
            currentRound={currentRound} 
            getCurrentTeamColor={getCurrentTeamColor} 
          />
        </div>

        {/* Right side - Controls and Exit */}
        <div className="flex items-start space-x-2 pointer-events-auto">
          <LeaderboardTable />
          <ExitGameButton onBackToMenu={onBackToMenu} />
        </div>
      </div>

      {/* Draggable Dice History - More compact position */}
      <DraggableElement initialPosition={{ x: 20, y: 100 }} className="pointer-events-auto">
        <DiceHistory />
      </DraggableElement>

      {/* Draggable Dice Roller - More compact position */} 
      <DraggableElement initialPosition={{ x: 20, y: 400 }} className="pointer-events-auto">
        <DiceRoller />
      </DraggableElement>

      {/* Team Selection Modal */}
      <TeamSelector />

      {/* Compact Bottom Controls */}
      <div className="absolute bottom-4 left-4 pointer-events-auto">
        <CompactRules />
      </div>

      <div className="absolute bottom-4 right-4 pointer-events-auto">
        <CompactControls />
      </div>
    </div>
  );
}