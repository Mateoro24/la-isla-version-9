import { useRef, useMemo, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Text } from "@react-three/drei";
import { Mesh } from "three";
import * as THREE from "three";

interface PlayerProps {
  position: [number, number, number];
  playerId: string;
  playerName: string;
  teamColor: string;
  spriteIndex: number;
  figureString?: string;
}

export default function Player({ position, playerId, playerName, teamColor, spriteIndex, figureString }: PlayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>("");

  // Create Habbo avatar URL using figureString or default
  useEffect(() => {
    const figure = figureString || "hr-828-1175.hd-180-1005.ch-875-1229.lg-270-1229.sh-305-1229.ha-1026-1";
    const url = `https://www.habbo.com/habbo-imaging/avatarimage?figure=${figure}&direction=3&head_direction=3&size=s&action=wlk&gesture=nrm`;
    setAvatarUrl(url);
  }, [figureString]);

  // Gentle bobbing animation
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2 + position[0]) * 0.1;
    }
  });

  const getTeamColor = () => {
    // Habbo summer collection colors
    switch (teamColor.toLowerCase()) {
      case 'azul': return '#3B82F6';
      case 'verde': return '#10B981';
      case 'rojo': return '#EF4444';
      case 'amarillo': return '#F59E0B';
      case 'púrpura': return '#A855F7';
      case 'naranja': return '#F97316';
      default: return '#6B7280';
    }
  };

  return (
    <group ref={groupRef} position={position}>
      {/* Real Habbo avatar using HTML overlay */}
      <Html 
        position={[0, 0.8, 0]}
        center
        distanceFactor={8}
        occlude
        style={{
          transform: 'translate3d(-50%, -50%, 0)',
          pointerEvents: 'none'
        }}
      >
        <div 
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center',
            filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.5))'
          }}
        >
          {/* Habbo avatar image */}
          <img 
            src={avatarUrl} 
            alt={`Avatar de ${playerName}`}
            style={{
              width: '32px',
              height: '32px',
              imageRendering: 'pixelated',
              filter: 'contrast(1.2) saturate(1.1)',
              border: `2px solid ${getTeamColor()}`,
              borderRadius: '4px',
              backgroundColor: 'rgba(255,255,255,0.9)'
            }}
            onError={(e) => {
              // Fallback to default Habbo avatar if image fails to load
              const target = e.target as HTMLImageElement;
              target.src = 'https://www.habbo.com/habbo-imaging/avatarimage?figure=hr-828-1175.hd-180-1005.ch-875-1229.lg-270-1229.sh-305-1229.ha-1026-1&direction=3&head_direction=3&size=s&action=wlk&gesture=nrm';
            }}
          />
          
          {/* Player name with team color background */}
          <div 
            style={{
              backgroundColor: getTeamColor(),
              color: 'white',
              padding: '2px 6px',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: 'bold',
              marginTop: '4px',
              textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
              fontFamily: 'monospace',
              minWidth: '40px',
              textAlign: 'center'
            }}
          >
            {playerName}
          </div>
        </div>
      </Html>

      {/* Invisible collision mesh for interaction */}
      <mesh position={[0, 0.5, 0]} visible={false}>
        <boxGeometry args={[1, 1, 1]} />
      </mesh>
    </group>
  );
}
