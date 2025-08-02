import React, { useEffect, useRef, useState } from "react";
import GameUI from "./UI/GameUI";
import { useBridgeGame } from "../lib/stores/useBridgeGame";

interface GameSceneProps {
  onBackToMenu?: () => void;
}

export default function GameScene({ onBackToMenu }: GameSceneProps) {
  const { 
    teams, 
    players, 
    planks, 
    island, 
    currentPlayer, 
    currentRound, 
    winningTeam, 
    gamePhase,
    isOnlineGame,
    pollGameState,
    authenticatedUser
  } = useBridgeGame();

  // Function to get avatar URL based on game mode
  const getAvatarUrl = (player: any) => {
    if (isOnlineGame && authenticatedUser && player.figureString) {
      // Online mode: use real Habbo avatar
      return `https://www.habbo.com/habbo-imaging/avatarimage?figure=${player.figureString}&direction=3&head_direction=3&size=s&action=wlk&gesture=nrm`;
    } else {
      // Guest mode: use predefined avatar for all players
      return 'https://www.habbo.com/habbo-imaging/avatarimage?figure=hd-180-1001.ch-210-1189.lg-270-1189&direction=3&head_direction=3&size=s&action=none&gesture=nrm';
    }
  };

  const pollingInterval = useRef<NodeJS.Timeout | null>(null);

  // Set up polling for online games
  useEffect(() => {
    if (isOnlineGame && gamePhase === 'playing') {
      // Start polling every 2 seconds
      pollingInterval.current = setInterval(() => {
        pollGameState();
      }, 2000);

      // Cleanup on unmount or when game ends
      return () => {
        if (pollingInterval.current) {
          clearInterval(pollingInterval.current);
        }
      };
    }
  }, [isOnlineGame, gamePhase, pollGameState]);

  const handleBackToMenu = () => {
    if (onBackToMenu) {
      onBackToMenu();
    }
  };

  // Calculate positions for rafts around the island (2D top-down view)
  const getTeamColor = (color: string) => {
    switch (color.toLowerCase()) {
      case 'azul': return '#3B82F6';
      case 'verde': return '#10B981';
      case 'rojo': return '#EF4444';
      case 'amarillo': return '#F59E0B';
      case 'púrpura': return '#A855F7';
      case 'naranja': return '#F97316';
      default: return '#6B7280';
    }
  };

  const getTeamColorFilter = (color: string) => {
    switch (color.toLowerCase()) {
      case 'azul': return 210;
      case 'verde': return 120;
      case 'rojo': return 0;
      case 'amarillo': return 60;
      case 'púrpura': return 270;
      case 'naranja': return 30;
      default: return 0;
    }
  };

  return (
    <div className="w-full h-full relative sea-mosaic-bg overflow-hidden">
      {/* Tropical Ocean Background with Mosaic Pattern */}
      <div className="absolute inset-0">
        <div className="w-full h-full relative">
          {/* Floating tropical elements */}
          <div className="absolute inset-0 opacity-40">
            {[...Array(12)].map((_, i) => (
              <div
                key={`hibiscus-${i}`}
                className="absolute text-2xl animate-bounce"
                style={{
                  left: `${Math.random() * 90 + 5}%`,
                  top: `${Math.random() * 90 + 5}%`,
                  animationDelay: `${Math.random() * 5}s`,
                  animationDuration: `${Math.random() * 3 + 2}s`
                }}
              >
                🌺
              </div>
            ))}
          </div>

          {/* Floating coconuts - positioned in corners to avoid game elements */}
          <div className="absolute inset-0 opacity-40">
            {[...Array(6)].map((_, i) => (
              <div
                key={`coconut-${i}`}
                className="absolute text-lg animate-pulse"
                style={{
                  left: i < 3 ? `${Math.random() * 15 + 5}%` : `${Math.random() * 15 + 80}%`,
                  top: i % 2 === 0 ? `${Math.random() * 20 + 5}%` : `${Math.random() * 20 + 75}%`,
                  animationDelay: `${Math.random() * 4}s`,
                  animationDuration: `${Math.random() * 2 + 2}s`
                }}
              >
                🥥
              </div>
            ))}
          </div>

          {/* Floating palm leaves - positioned in corners */}
          <div className="absolute inset-0 opacity-25">
            {[...Array(8)].map((_, i) => (
              <div
                key={`leaf-${i}`}
                className="absolute text-sm animate-bounce"
                style={{
                  left: i < 4 ? `${Math.random() * 20 + 2}%` : `${Math.random() * 20 + 78}%`,
                  top: i % 2 === 0 ? `${Math.random() * 25 + 2}%` : `${Math.random() * 25 + 73}%`,
                  animationDelay: `${Math.random() * 6}s`,
                  animationDuration: `${Math.random() * 4 + 3}s`
                }}
              >
                🌿
              </div>
            ))}
          </div>

          {/* Tropical water bubbles - reduced and positioned away from center */}
          <div className="absolute inset-0">
            {[...Array(8)].map((_, i) => (
              <div
                key={`bubble-${i}`}
                className="absolute w-2 h-2 bg-white rounded-full opacity-40 animate-bounce"
                style={{
                  left: i < 4 ? `${Math.random() * 25 + 5}%` : `${Math.random() * 25 + 70}%`,
                  top: i % 2 === 0 ? `${Math.random() * 30 + 5}%` : `${Math.random() * 30 + 65}%`,
                  animationDelay: `${Math.random() * 3}s`,
                  animationDuration: `${Math.random() * 2 + 1}s`
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Game Board */}
      <div className="absolute inset-0 flex items-center justify-center p-8">
        <div className="relative w-full max-w-4xl h-full max-h-3xl">

          {/* Central Island - Custom Illustration */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
            <img
              src="/assets/ISLA PEQUEÑA.png"
              alt="Isla Central"
              className="w-32 h-32 object-contain drop-shadow-lg"
              style={{
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))',
                transform: 'scale(1.5)'
              }}
            />
          </div>

          {/* Teams and Rafts */}
          {teams.map((team, teamIndex) => {
            const angle = (teamIndex / teams.length) * Math.PI * 2;
            const distance = 300;
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;

            return (
              <div key={team.id}>
                {/* Raft - Custom Illustration */}
                <div 
                  className="absolute z-10 transform -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `calc(50% + ${x}px)`,
                    top: `calc(50% + ${z}px)`
                  }}
                >
                  <div className="relative">
                    {/* Semi-transparent team color background */}
                    <div 
                      className="absolute inset-0 rounded-full opacity-40 blur-sm"
                      style={{
                        backgroundColor: getTeamColor(team.color),
                        width: '72px',
                        height: '72px',
                        left: '50%',
                        top: '50%',
                        transform: 'translate(-50%, -50%)',
                        zIndex: -1
                      }}
                    ></div>
                    
                    {/* Team color border around raft */}
                    <div 
                      className="absolute inset-0 rounded-full border-4 opacity-60"
                      style={{
                        borderColor: getTeamColor(team.color),
                        width: '68px',
                        height: '68px',
                        left: '50%',
                        top: '50%',
                        transform: 'translate(-50%, -50%)',
                        zIndex: 1
                      }}
                    ></div>
                    
                    <img
                      src="/assets/BALSA FINAL.png"
                      alt="Balsa"
                      className="w-32 h-32 object-contain drop-shadow-lg relative z-10"
                      style={{
                        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
                      }}
                    />
                    
                    {/* Team flag indicator above balsa */}
                    <div 
                      className="absolute -top-8 left-1/2 transform -translate-x-1/2 w-1 h-6"
                      style={{ backgroundColor: getTeamColor(team.color) }}
                    ></div>
                    <div 
                      className="absolute -top-12 left-1/2 transform -translate-x-1/2 w-6 h-4 rounded-sm text-xs text-white flex items-center justify-center font-bold shadow-md border-2 border-white"
                      style={{ backgroundColor: getTeamColor(team.color) }}
                    >
                      {team.color.substring(0,1)}
                    </div>
                  </div>
                </div>

                {/* Players on Raft */}
                {players
                  .filter(player => team.players.includes(player.id))
                  .map((player, playerIndex) => {
                    // Separar los avatares más para evitar que choquen
                    const playersInTeam = players.filter(p => team.players.includes(p.id)).length;
                    const spacing = 25; // Aumentar el espaciado
                    const offsetX = (playerIndex - (playersInTeam - 1) / 2) * spacing;
                    
                    return (
                      <div 
                        key={player.id}
                        className="absolute z-20 transform -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `calc(50% + ${x + offsetX}px)`,
                          top: `calc(50% + ${z - 30}px)` // Subir un poco para que estén encima de la balsa
                        }}
                      >
                        <div className="text-center">
                          <div className="relative">
                            {/* Habbo avatar */}
                            <img 
                              src={getAvatarUrl(player)}
                              alt={`Avatar de ${player.name}`}
                              className="w-16 h-16 object-contain border-2 border-opacity-75"
                              style={{ 
                                borderColor: getTeamColor(team.color),
                                imageRendering: 'pixelated'
                              }}
                              onError={(e) => {
                                // Fallback to guest avatar if image fails to load
                                const target = e.target as HTMLImageElement;
                                target.src = 'https://www.habbo.com/habbo-imaging/avatarimage?figure=hd-180-1001.ch-210-1189.lg-270-1189&direction=3&head_direction=3&size=s&action=none&gesture=nrm';
                              }}
                            />
                          </div>
                          <div 
                            className="text-xs font-bold px-1 py-0.5 rounded text-white mt-1"
                            style={{ backgroundColor: getTeamColor(team.color) }}
                          >
                            {player.code}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                {/* Team label - positioned to avoid overlap with raft */}
                <div 
                  className="absolute z-20"
                  style={{
                    left: `calc(50% + ${x + (x > 0 ? 70 : x < 0 ? -70 : 0)}px)`,
                    top: `calc(50% + ${z + (z > 0 ? 70 : z < 0 ? -70 : Math.abs(x) > 6 ? -70 : 70)}px)`,
                    transform: 'translate(-50%, -50%)'
                  }}
                >
                  <div 
                    className="px-3 py-2 rounded-lg text-white text-sm font-bold shadow-lg"
                    style={{
                      backgroundColor: getTeamColor(team.color),
                      textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
                      border: '2px solid rgba(255,255,255,0.3)'
                    }}
                  >
                    Equipo {team.color}
                  </div>
                </div>

                {/* Planks/Bridge using custom illustrations */}
                {[...Array(team.planksToIsland)].map((_, plankIndex) => {
                  // Define safe distances from raft and island (in pixels)
                  const raftRadius = 60; // Distancia mínima desde el centro de la balsa en px
                  const islandRadius = 50; // Distancia mínima desde el centro de la isla en px
                  
                  // Calculate direction from raft to island
                  const directionX = -x; // Direction towards center (island at 0,0)
                  const directionZ = -z;
                  const totalDistance = Math.sqrt(directionX * directionX + directionZ * directionZ);
                  
                  // Normalize direction
                  const normalizedX = directionX / totalDistance;
                  const normalizedZ = directionZ / totalDistance;
                  
                  // Calculate safe starting and ending positions
                  const startX = x + normalizedX * raftRadius;
                  const startZ = z + normalizedZ * raftRadius;
                  const endX = 0 - normalizedX * islandRadius;
                  const endZ = 0 - normalizedZ * islandRadius;
                  
                  // Position plank along the safe path
                  const progress = (plankIndex + 1 - 1) / (team.distanceToIsland - 1);
                  const plankX = startX + (endX - startX) * progress;
                  const plankZ = startZ + (endZ - startZ) * progress;
                  const rotationAngle = Math.atan2(plankZ, plankX);

                  return (
                    <div 
                      key={plankIndex}
                      className="absolute z-5 transform -translate-x-1/2 -translate-y-1/2"
                      style={{
                        left: `calc(50% + ${plankX}px)`,
                        top: `calc(50% + ${plankZ}px)`
                      }}
                    >
                      <img
                        src="/assets/TABLA HORIZONTAL.png"
                        alt="Tabla"
                        className="w-6 h-3 object-contain"
                        style={{
                          transform: `rotate(${rotationAngle}rad)`
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>



      {/* Game UI Overlay */}
      <GameUI onBackToMenu={onBackToMenu} />
    </div>
  );
}