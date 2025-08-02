import React, { useState, useEffect } from "react";
import { Button } from "./UI/button";
import { Card, CardContent, CardHeader, CardTitle } from "./UI/card";
import { Input } from "./UI/input";
import { Label } from "./UI/label";
import { Alert, AlertDescription } from "./UI/alert";

interface HabboUser {
  uniqueId: string;
  name: string;
  figureString: string;
  motto: string;
}

interface GameRoom {
  id: string;
  hostName: string;
  numTeams: number;
  playersPerTeam: number;
  totalPlanks: number;
  currentPlayers: number;
  maxPlayers: number;
  createdAt: string;
}

interface RoomDetails {
  id: string;
  hostName: string;
  numTeams: number;
  playersPerTeam: number;
  totalPlanks: number;
  players: Array<{
    id: string;
    name: string;
    isHost: boolean;
  }>;
  currentPlayers: number;
  maxPlayers: number;
  status: string;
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
      timestamp: string;
    }>;
    winningTeam?: string;
  };
}

interface OnlineSetupProps {
  user: HabboUser;
  onStartGame: (config: {
    numTeams: number;
    playersPerTeam: number;
    totalPlanks: number;
    isHost: boolean;
    playerNames?: string[];
    playerTypes?: ('player' | 'npc')[];
    roomId?: string;
    gameState?: any;
  }) => void;
  onBack: () => void;
}

export default function OnlineSetup({ user, onStartGame, onBack }: OnlineSetupProps) {
  const [mode, setMode] = useState<'select' | 'host' | 'join' | 'room-browser'>('select');
  const [numTeams, setNumTeams] = useState(3);
  const [playersPerTeam, setPlayersPerTeam] = useState(2);
  const [totalPlanks, setTotalPlanks] = useState(6);
  const [searching, setSearching] = useState(false);
  const [playersInRoom, setPlayersInRoom] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [availableRooms, setAvailableRooms] = useState<GameRoom[]>([]);
  const [currentRoomDetails, setCurrentRoomDetails] = useState<RoomDetails | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAvailableRooms = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/rooms/list');
      const data = await response.json();
      
      if (response.ok) {
        setAvailableRooms(data.rooms);
        if (data.rooms.length === 0) {
          setError("No hay partidas disponibles. Sé el primero en crear una.");
        } else {
          setError("");
        }
      } else {
        setError("Error al cargar las partidas disponibles.");
      }
    } catch (error) {
      console.error('Error fetching rooms:', error);
      setError("Error de conexión al servidor.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchGame = () => {
    setMode('room-browser');
    fetchAvailableRooms();
  };

  const handleJoinRoom = async (roomId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/rooms/${roomId}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          playerId: user.uniqueId,
          playerName: user.name
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setCurrentRoomId(roomId);
        await fetchRoomDetails(roomId);
        setMode('join');
        setError("");
      } else {
        setError(data.error || "Error al unirse a la partida.");
      }
    } catch (error) {
      console.error('Error joining room:', error);
      setError("Error de conexión al servidor.");
    } finally {
      setLoading(false);
    }
  };

  const fetchRoomDetails = async (roomId: string) => {
    try {
      const response = await fetch(`/api/rooms/${roomId}`);
      const data = await response.json();
      
      if (response.ok) {
        console.log('Room details updated:', data);
        setCurrentRoomDetails(data);
        setPlayersInRoom(data.players.map((p: any) => p.name));
        
        // If game has started, immediately transition
        if (data.status === 'playing' && data.gameState) {
          console.log('Game started detected in fetchRoomDetails, transitioning...');
          const playerNames = data.players.map((p: any) => p.name);
          const playerTypes = data.players.map(() => 'player'); // All players are real in online mode
          
          setTimeout(() => {
            onStartGame({
              numTeams: data.numTeams,
              playersPerTeam: data.playersPerTeam,
              totalPlanks: data.totalPlanks,
              isHost: data.players.find((p: any) => p.isHost)?.id === user.uniqueId,
              playerNames,
              playerTypes,
              roomId,
              gameState: data.gameState
            });
          }, 100);
        }
      }
    } catch (error) {
      console.error('Error fetching room details:', error);
    }
  };

  const handleHostGame = async () => {
    // Validation
    if (numTeams < 3) {
      setError("Mínimo 3 equipos requeridos");
      return;
    }
    if (playersPerTeam < 2) {
      setError("Mínimo 2 jugadores por equipo requeridos");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hostId: user.uniqueId,
          hostName: user.name,
          numTeams,
          playersPerTeam
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setCurrentRoomId(data.room.id);
        setTotalPlanks(data.room.totalPlanks);
        setError("");
        setMode('host');
        setPlayersInRoom([user.name]);
        // Start polling for room updates
        startRoomPolling(data.room.id);
      } else {
        setError(data.error || "Error al crear la partida.");
      }
    } catch (error) {
      console.error('Error creating room:', error);
      setError("Error de conexión al servidor.");
    } finally {
      setLoading(false);
    }
  };

  // Polling for room updates when hosting or in a room
  const startRoomPolling = (roomId: string) => {
    // Clear any existing interval
    if ((window as any).roomPollingInterval) {
      clearInterval((window as any).roomPollingInterval);
    }

    const interval = setInterval(async () => {
      if (mode === 'host' || mode === 'join') {
        await fetchRoomDetails(roomId);
        
        // Get the latest room details from state
        const latestRoom = currentRoomDetails;
        if (latestRoom && latestRoom.status === 'playing' && latestRoom.gameState) {
          clearInterval(interval);
          delete (window as any).roomPollingInterval;
          console.log('Game started detected, transitioning to game...', latestRoom);
          
          // Start the game for this player
          const playerNames = latestRoom.players.map(p => p.name);
          const playerTypes = latestRoom.players.map(() => 'player' as const); // All players are real in online mode
          
          onStartGame({
            numTeams: latestRoom.numTeams,
            playersPerTeam: latestRoom.playersPerTeam,
            totalPlanks: latestRoom.totalPlanks,
            isHost: latestRoom.players.find(p => p.isHost)?.id === user.uniqueId,
            playerNames,
            playerTypes,
            roomId,
            gameState: latestRoom.gameState
          });
        }
      } else {
        clearInterval(interval);
        delete (window as any).roomPollingInterval;
      }
    }, 2000); // Poll every 2 seconds

    // Store interval reference for cleanup
    (window as any).roomPollingInterval = interval;

    // Cleanup on unmount
    return () => {
      clearInterval(interval);
      delete (window as any).roomPollingInterval;
    };
  };

  useEffect(() => {
    if (currentRoomId && (mode === 'host' || mode === 'join')) {
      const cleanup = startRoomPolling(currentRoomId);
      return cleanup;
    }
  }, [currentRoomId, mode, currentRoomDetails]);

  // Cleanup polling on component unmount
  useEffect(() => {
    return () => {
      if ((window as any).roomPollingInterval) {
        clearInterval((window as any).roomPollingInterval);
        delete (window as any).roomPollingInterval;
      }
    };
  }, []);

  const handleStartHostedGame = async () => {
    if (!currentRoomId) {
      setError("Error: No se encontró la sala.");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`/api/rooms/${currentRoomId}/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hostId: user.uniqueId
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setError("");
        // Need to get the latest room details with player information
        const roomResponse = await fetch(`/api/rooms/${currentRoomId}`);
        const roomData = await roomResponse.json();
        
        if (roomResponse.ok && roomData.gameState) {
          const playerNames = roomData.players.map((p: any) => p.name);
          const playerTypes = roomData.players.map(() => 'player' as const);
          
          onStartGame({
            numTeams,
            playersPerTeam,
            totalPlanks,
            isHost: true,
            playerNames,
            playerTypes,
            roomId: currentRoomId,
            gameState: roomData.gameState
          });
        } else {
          setError("Error al obtener el estado del juego.");
        }
      } else {
        setError(data.error || "Error al iniciar la partida.");
      }
    } catch (error) {
      console.error('Error starting game:', error);
      setError("Error de conexión al servidor.");
    } finally {
      setLoading(false);
    }
  };

  const renderRoomBrowser = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold text-amber-800" style={{ fontFamily: 'monospace' }}>
          PARTIDAS DISPONIBLES
        </h3>
        <Button 
          onClick={fetchAvailableRooms}
          disabled={loading}
          className="px-4 py-2 text-sm font-bold text-white"
          style={{
            background: loading ? '#666666' : '#228B22',
            border: '2px solid #006400',
            borderRadius: '0px',
            imageRendering: 'pixelated',
            fontFamily: 'monospace',
            textShadow: '1px 1px 0px #000000',
            boxShadow: loading ? 'none' : '0px 3px 0px #006400',
            transform: loading ? 'translateY(1px)' : 'none'
          }}
        >
          {loading ? "🔄 ACTUALIZANDO..." : "🔄 ACTUALIZAR"}
        </Button>
      </div>

      {availableRooms.length === 0 ? (
        <Card className="bg-gray-100 border-2 border-gray-400">
          <CardContent className="p-6 text-center">
            <p className="text-gray-600 font-bold mb-4" style={{ fontFamily: 'monospace' }}>
              {loading ? "BUSCANDO PARTIDAS..." : "NO HAY PARTIDAS DISPONIBLES"}
            </p>
            <p className="text-sm text-gray-500" style={{ fontFamily: 'monospace' }}>
              Sé el primero en crear una nueva partida
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {availableRooms.map((room) => (
            <Card key={room.id} className="bg-white border-2 border-amber-600">
              <CardContent className="p-4">
                <div className="flex justify-between items-center">
                  <div className="flex-1">
                    <h4 className="font-bold text-amber-800 text-lg" style={{ fontFamily: 'monospace' }}>
                      SALA DE {room.hostName}
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 text-sm" style={{ fontFamily: 'monospace' }}>
                      <div className="text-amber-700">
                        <strong>CÓDIGO:</strong> {room.id}
                      </div>
                      <div className="text-amber-700">
                        <strong>EQUIPOS:</strong> {room.numTeams}
                      </div>
                      <div className="text-amber-700">
                        <strong>JUGADORES:</strong> {room.currentPlayers}/{room.maxPlayers}
                      </div>
                    </div>
                  </div>
                  <Button 
                    onClick={() => handleJoinRoom(room.id)}
                    disabled={loading || room.currentPlayers >= room.maxPlayers}
                    className="ml-4 px-4 py-2 text-sm font-bold text-white"
                    style={{
                      background: (loading || room.currentPlayers >= room.maxPlayers) ? '#666666' : '#FF6600',
                      border: '2px solid #CC4400',
                      borderRadius: '0px',
                      imageRendering: 'pixelated',
                      fontFamily: 'monospace',
                      textShadow: '1px 1px 0px #000000',
                      boxShadow: (loading || room.currentPlayers >= room.maxPlayers) ? 'none' : '0px 3px 0px #CC4400',
                      transform: (loading || room.currentPlayers >= room.maxPlayers) ? 'translateY(1px)' : 'none'
                    }}
                  >
                    {room.currentPlayers >= room.maxPlayers ? "COMPLETA" : "UNIRSE"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex justify-center space-x-4">
        <Button 
          onClick={() => setMode('select')}
          className="px-6 py-3 text-lg font-bold text-white"
          style={{
            background: '#CD853F',
            border: '3px solid #A0522D',
            borderRadius: '0px',
            imageRendering: 'pixelated',
            fontFamily: 'monospace',
            textShadow: '1px 1px 0px #000000',
            boxShadow: '0px 4px 0px #A0522D'
          }}
        >
          ← VOLVER
        </Button>
        
        <Button 
          onClick={() => setMode('host')}
          className="px-6 py-3 text-lg font-bold text-white"
          style={{
            background: '#8B4513',
            border: '3px solid #654321',
            borderRadius: '0px',
            imageRendering: 'pixelated',
            fontFamily: 'monospace',
            textShadow: '1px 1px 0px #000000',
            boxShadow: '0px 4px 0px #654321'
          }}
        >
          🏠 CREAR PARTIDA
        </Button>
      </div>
    </div>
  );

  const renderJoinedRoom = () => {
    if (!currentRoomDetails) return null;

    return (
      <div className="space-y-6">
        <div className="text-center">
          <h3 className="text-2xl font-bold text-amber-800 mb-2" style={{ fontFamily: 'monospace' }}>
            SALA DE {currentRoomDetails.hostName}
          </h3>
          <p className="text-amber-700 font-bold" style={{ fontFamily: 'monospace' }}>
            CÓDIGO: {currentRoomDetails.id}
          </p>
        </div>

        {/* Game Configuration Display */}
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="bg-white border-2 border-amber-600 p-3 rounded-none">
            <div className="text-amber-800 font-bold text-lg" style={{ fontFamily: 'monospace' }}>
              {currentRoomDetails.numTeams}
            </div>
            <div className="text-amber-700 text-sm" style={{ fontFamily: 'monospace' }}>
              EQUIPOS
            </div>
          </div>
          <div className="bg-white border-2 border-amber-600 p-3 rounded-none">
            <div className="text-amber-800 font-bold text-lg" style={{ fontFamily: 'monospace' }}>
              {currentRoomDetails.playersPerTeam}
            </div>
            <div className="text-amber-700 text-sm" style={{ fontFamily: 'monospace' }}>
              POR EQUIPO
            </div>
          </div>
        </div>

        {/* Players in room */}
        <div>
          <h4 className="text-lg font-bold text-amber-800 mb-3" style={{ fontFamily: 'monospace' }}>
            JUGADORES ({currentRoomDetails.currentPlayers}/{currentRoomDetails.maxPlayers})
          </h4>
          <div 
            className="p-4 min-h-32"
            style={{
              background: '#FFFFFF',
              border: '3px solid #8B4513',
              borderRadius: '0px',
              imageRendering: 'pixelated'
            }}
          >
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {currentRoomDetails.players.map((player) => (
                <div 
                  key={player.id}
                  className="p-2 text-center font-bold"
                  style={{
                    background: player.isHost ? '#FFD700' : '#F4E4BC',
                    border: `2px solid ${player.isHost ? '#FF8C00' : '#8B4513'}`,
                    borderRadius: '0px',
                    fontFamily: 'monospace',
                    color: '#8B4513'
                  }}
                >
                  {player.name} {player.isHost && "(HOST)"}
                </div>
              ))}
              {/* Show empty slots */}
              {Array.from({ length: currentRoomDetails.maxPlayers - currentRoomDetails.currentPlayers }, (_, index) => (
                <div 
                  key={`empty-${index}`}
                  className="p-2 text-center font-bold text-amber-600"
                  style={{
                    background: '#EEEEEE',
                    border: '2px dashed #CCCCCC',
                    borderRadius: '0px',
                    fontFamily: 'monospace'
                  }}
                >
                  ESPERANDO...
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="text-center">
          <p className="text-amber-700 text-sm mb-4" style={{ fontFamily: 'monospace' }}>
            {currentRoomDetails.currentPlayers < currentRoomDetails.maxPlayers 
              ? `ESPERANDO ${currentRoomDetails.maxPlayers - currentRoomDetails.currentPlayers} JUGADOR(ES) MÁS...`
              : "¡SALA COMPLETA! EL HOST PUEDE INICIAR LA PARTIDA."
            }
          </p>
        </div>

        <div className="flex justify-center">
          <Button 
            onClick={() => {
              setMode('room-browser');
              fetchAvailableRooms();
            }}
            className="px-6 py-3 text-lg font-bold text-white"
            style={{
              background: '#CD853F',
              border: '3px solid #A0522D',
              borderRadius: '0px',
              imageRendering: 'pixelated',
              fontFamily: 'monospace',
              textShadow: '1px 1px 0px #000000',
              boxShadow: '0px 4px 0px #A0522D'
            }}
          >
            ← SALIR DE LA SALA
          </Button>
        </div>
      </div>
    );
  };

  const renderModeSelection = () => (
    <div className="space-y-6">
      <div className="text-center space-y-4">
        <Button 
          onClick={handleSearchGame}
          disabled={searching}
          className="w-80 h-14 text-xl font-bold text-white relative"
          style={{
            background: searching ? '#666666' : '#228B22',
            border: '4px solid #006400',
            borderRadius: '0px',
            imageRendering: 'pixelated',
            fontFamily: 'monospace',
            textShadow: '2px 2px 0px #000000',
            boxShadow: searching ? 'none' : '0px 6px 0px #006400',
            transform: searching ? 'translateY(3px)' : 'none',
            transition: 'transform 0.1s'
          }}
          onMouseDown={(e) => !searching && (e.currentTarget.style.transform = 'translateY(3px)')}
          onMouseUp={(e) => !searching && (e.currentTarget.style.transform = 'translateY(0px)')}
          onMouseLeave={(e) => !searching && (e.currentTarget.style.transform = 'translateY(0px)')}
        >
          {searching ? "🔍 BUSCANDO..." : "🔍 BUSCAR PARTIDA"}
        </Button>
        
        <Button 
          onClick={() => setMode('host')}
          className="w-80 h-14 text-xl font-bold text-white relative"
          style={{
            background: '#8B4513',
            border: '4px solid #654321',
            borderRadius: '0px',
            imageRendering: 'pixelated',
            fontFamily: 'monospace',
            textShadow: '2px 2px 0px #000000',
            boxShadow: '0px 6px 0px #654321',
            transition: 'transform 0.1s'
          }}
          onMouseDown={(e) => e.currentTarget.style.transform = 'translateY(3px)'}
          onMouseUp={(e) => e.currentTarget.style.transform = 'translateY(0px)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0px)'}
        >
          🏠 SER ANFITRIÓN
        </Button>
      </div>

      <div className="text-center text-amber-800" style={{ fontFamily: 'monospace' }}>
        <p className="text-sm font-bold">JUGANDO COMO: {user.name}</p>
        <p className="text-xs mt-2">
          BUSCAR PARTIDA: Se une a una sala existente<br/>
          SER ANFITRIÓN: Crea una nueva sala de juego
        </p>
      </div>
    </div>
  );

  const renderHostSetup = () => {
    const requiredPlayers = numTeams * playersPerTeam;
    const canStartGame = currentRoomDetails ? currentRoomDetails.currentPlayers >= currentRoomDetails.maxPlayers : false;

    return (
      <div className="space-y-6">
        <div className="text-center">
          <h3 className="text-2xl font-bold text-amber-800 mb-2" style={{ fontFamily: 'monospace' }}>
            CONFIGURANDO SALA
          </h3>
          {currentRoomId && (
            <p className="text-amber-700 font-bold" style={{ fontFamily: 'monospace' }}>
              CÓDIGO DE SALA: {currentRoomId}
            </p>
          )}
        </div>

        {/* Configuration Display (Read-only when room is created) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-amber-800 font-bold" style={{ fontFamily: 'monospace' }}>
              NÚMERO DE EQUIPOS
            </Label>
            {currentRoomId ? (
              <div 
                className="h-12 text-lg font-bold flex items-center justify-center text-amber-900"
                style={{
                  background: '#F0F0F0',
                  border: '3px solid #8B4513',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace'
                }}
              >
                {numTeams}
              </div>
            ) : (
              <Input
                type="number"
                min="3"
                max="6"
                value={numTeams}
                onChange={(e) => setNumTeams(parseInt(e.target.value) || 3)}
                className="text-amber-900 h-12 text-lg font-bold"
                style={{
                  background: '#FFFFFF',
                  border: '3px solid #8B4513',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace'
                }}
              />
            )}
          </div>

          <div>
            <Label className="text-amber-800 font-bold" style={{ fontFamily: 'monospace' }}>
              JUGADORES POR EQUIPO
            </Label>
            {currentRoomId ? (
              <div 
                className="h-12 text-lg font-bold flex items-center justify-center text-amber-900"
                style={{
                  background: '#F0F0F0',
                  border: '3px solid #8B4513',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace'
                }}
              >
                {playersPerTeam}
              </div>
            ) : (
              <Input
                type="number"
                min="2"
                max="4"
                value={playersPerTeam}
                onChange={(e) => setPlayersPerTeam(parseInt(e.target.value) || 2)}
                className="text-amber-900 h-12 text-lg font-bold"
                style={{
                  background: '#FFFFFF',
                  border: '3px solid #8B4513',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace'
                }}
              />
            )}
          </div>


        </div>

        {/* Players in room */}
        <div>
          <h4 className="text-lg font-bold text-amber-800 mb-3" style={{ fontFamily: 'monospace' }}>
            JUGADORES EN SALA ({currentRoomDetails ? currentRoomDetails.currentPlayers : 1}/{requiredPlayers})
          </h4>
          <div 
            className="p-4 min-h-32"
            style={{
              background: '#FFFFFF',
              border: '3px solid #8B4513',
              borderRadius: '0px',
              imageRendering: 'pixelated'
            }}
          >
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {currentRoomDetails ? currentRoomDetails.players.map((player) => (
                <div 
                  key={player.id}
                  className="p-2 text-center font-bold"
                  style={{
                    background: player.isHost ? '#FFD700' : '#F4E4BC',
                    border: `2px solid ${player.isHost ? '#FF8C00' : '#8B4513'}`,
                    borderRadius: '0px',
                    fontFamily: 'monospace',
                    color: '#8B4513'
                  }}
                >
                  {player.name} {player.isHost && "(HOST)"}
                </div>
              )) : (
                <div 
                  className="p-2 text-center font-bold"
                  style={{
                    background: '#FFD700',
                    border: '2px solid #FF8C00',
                    borderRadius: '0px',
                    fontFamily: 'monospace',
                    color: '#8B4513'
                  }}
                >
                  {user.name} (HOST)
                </div>
              )}
              {/* Show empty slots */}
              {Array.from({ 
                length: requiredPlayers - (currentRoomDetails ? currentRoomDetails.currentPlayers : 1) 
              }, (_, index) => (
                <div 
                  key={`empty-${index}`}
                  className="p-2 text-center font-bold text-amber-600"
                  style={{
                    background: '#EEEEEE',
                    border: '2px dashed #CCCCCC',
                    borderRadius: '0px',
                    fontFamily: 'monospace'
                  }}
                >
                  ESPERANDO...
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="text-center">
          <p className="text-amber-700 text-sm mb-4" style={{ fontFamily: 'monospace' }}>
            {canStartGame 
              ? "¡SALA COMPLETA! PUEDES INICIAR LA PARTIDA."
              : `ESPERANDO ${requiredPlayers - (currentRoomDetails ? currentRoomDetails.currentPlayers : 1)} JUGADOR(ES) MÁS...`
            }
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-4 justify-center">
          {!currentRoomId ? (
            <>
              <Button 
                onClick={() => setMode('select')}
                disabled={loading}
                className="px-6 py-3 text-lg font-bold text-white"
                style={{
                  background: '#CD853F',
                  border: '3px solid #A0522D',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace',
                  textShadow: '1px 1px 0px #000000',
                  boxShadow: '0px 4px 0px #A0522D'
                }}
              >
                ← CANCELAR
              </Button>
              
              <Button 
                onClick={handleHostGame}
                disabled={loading}
                className="px-6 py-3 text-lg font-bold text-white"
                style={{
                  background: loading ? '#666666' : '#8B4513',
                  border: '3px solid #654321',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace',
                  textShadow: '1px 1px 0px #000000',
                  boxShadow: loading ? 'none' : '0px 4px 0px #654321',
                  transform: loading ? 'translateY(2px)' : 'none'
                }}
              >
                {loading ? "CREANDO..." : "🏠 CREAR SALA"}
              </Button>
            </>
          ) : (
            <>
              <Button 
                onClick={() => {
                  setMode('select');
                  setCurrentRoomId(null);
                  setCurrentRoomDetails(null);
                }}
                className="px-6 py-3 text-lg font-bold text-white"
                style={{
                  background: '#CD853F',
                  border: '3px solid #A0522D',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace',
                  textShadow: '1px 1px 0px #000000',
                  boxShadow: '0px 4px 0px #A0522D'
                }}
              >
                ← CERRAR SALA
              </Button>
              
              <Button 
                onClick={handleStartHostedGame}
                disabled={!canStartGame || loading}
                className="px-6 py-3 text-lg font-bold text-white"
                style={{
                  background: (!canStartGame || loading) ? '#666666' : '#FF6600',
                  border: '3px solid #CC4400',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace',
                  textShadow: '1px 1px 0px #000000',
                  boxShadow: (!canStartGame || loading) ? 'none' : '0px 4px 0px #CC4400',
                  transform: (!canStartGame || loading) ? 'translateY(2px)' : 'none'
                }}
              >
                {loading ? "INICIANDO..." : "🎮 INICIAR PARTIDA"}
              </Button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div 
      className="w-full h-full relative overflow-hidden flex items-center justify-center p-4"
      style={{
        background: '#0066CC',
        backgroundImage: `
          repeating-linear-gradient(
            0deg,
            #0066CC 0px,
            #0066CC 8px,
            #0077DD 8px,
            #0077DD 16px
          ),
          repeating-linear-gradient(
            90deg,
            transparent 0px,
            transparent 7px,
            rgba(255,255,255,0.05) 7px,
            rgba(255,255,255,0.05) 8px
          )
        `,
        imageRendering: 'pixelated'
      }}
    >
      {/* Ocean background elements */}
      <div className="absolute bottom-0 w-full h-32" 
           style={{
             background: `
               repeating-linear-gradient(
                 90deg,
                 #0044AA 0px, #0044AA 16px,
                 #0055BB 16px, #0055BB 32px,
                 #0066CC 32px, #0066CC 48px,
                 #0055BB 48px, #0055BB 64px
               )
             `,
             imageRendering: 'pixelated'
           }}>
      </div>

      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto relative z-10"
            style={{
              background: '#F4E4BC',
              border: '4px solid #8B4513',
              borderRadius: '0px',
              imageRendering: 'pixelated',
              boxShadow: '8px 8px 0px #654321'
            }}>
        <CardHeader className="text-center">
          <div className="relative mb-4 text-center">
            <img 
              src="/assets/titulo del juego.png"
              alt="LA ISLA - Título del juego"
              className="max-h-16 object-contain mx-auto mb-2"
              style={{ imageRendering: 'pixelated' }}
            />
            <div 
              className="px-6 py-2 text-xl font-bold text-white"
              style={{
                background: '#8B4513',
                border: '3px solid #654321',
                borderRadius: '0px',
                imageRendering: 'pixelated',
                textShadow: '2px 2px 0px #000000',
                boxShadow: '3px 3px 0px #654321',
                fontFamily: 'monospace'
              }}
            >
              🌐 MODO EN LÍNEA 🌐
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {error && (
            <Alert style={{
              background: '#FFE4E1',
              border: '2px solid #FF6B6B',
              borderRadius: '0px',
              imageRendering: 'pixelated'
            }}>
              <AlertDescription className="text-red-800 font-bold" style={{ fontFamily: 'monospace' }}>
                {error}
              </AlertDescription>
            </Alert>
          )}

          {mode === 'select' && renderModeSelection()}
          {mode === 'host' && renderHostSetup()}
          {mode === 'room-browser' && renderRoomBrowser()}
          {mode === 'join' && renderJoinedRoom()}

          {/* Back button (always visible) */}
          <div className="flex justify-center pt-4">
            <Button 
              onClick={onBack}
              className="px-8 py-3 text-lg font-bold text-white"
              style={{
                background: '#CD853F',
                border: '3px solid #A0522D',
                borderRadius: '0px',
                imageRendering: 'pixelated',
                fontFamily: 'monospace',
                textShadow: '1px 1px 0px #000000',
                boxShadow: '0px 4px 0px #A0522D',
                transition: 'transform 0.1s'
              }}
              onMouseDown={(e) => e.currentTarget.style.transform = 'translateY(2px)'}
              onMouseUp={(e) => e.currentTarget.style.transform = 'translateY(0px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0px)'}
            >
              ← VOLVER AL MENÚ
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}