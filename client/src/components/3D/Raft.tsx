import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Mesh } from "three";
import * as THREE from "three";

interface RaftProps {
  position: [number, number, number];
  color: string;
  teamId: string;
}

export default function Raft({ position, color, teamId }: RaftProps) {
  const raftRef = useRef<Mesh>(null);
  
  // Load Habbo-style wood texture for authentic pixel look
  const woodTexture = useTexture("/textures/wood.jpg");

  // Gentle bobbing animation
  useFrame((state) => {
    if (raftRef.current) {
      raftRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime + position[0]) * 0.2;
    }
  });

  const getTeamColor = () => {
    // Habbo summer collection colors matching beach furniture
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

  return (
    <group position={position}>
      {/* Habbo-style raft platform with pixelated look */}
      <mesh ref={raftRef} position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.25, 0.6, 5.25]} />
        <meshStandardMaterial 
          map={woodTexture}
          color="#D97706"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>

      {/* Authentic Habbo summer collection beach furniture */}
      {/* Habbo beach parasol */}
      <mesh position={[1.2, 1.8, 1.2]} castShadow>
        <cylinderGeometry args={[0.8, 0.8, 0.1, 8]} />
        <meshStandardMaterial 
          color="#FF1493"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>
      {/* Parasol stripes */}
      <mesh position={[1.2, 1.81, 1.2]} castShadow>
        <cylinderGeometry args={[0.75, 0.75, 0.05, 8]} />
        <meshStandardMaterial 
          color="#FFD23F"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>
      {/* Parasol pole */}
      <mesh position={[1.2, 1.0, 1.2]} castShadow>
        <boxGeometry args={[0.08, 1.6, 0.08]} />
        <meshStandardMaterial 
          color="#8B4513"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>

      {/* Habbo beach chair with authentic stripes */}
      <mesh position={[-1.2, 0.5, -1.2]} castShadow>
        <boxGeometry args={[0.6, 0.8, 0.1]} />
        <meshStandardMaterial 
          color="#FF6B35"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>
      {/* Chair seat */}
      <mesh position={[-1.2, 0.15, -1.0]} castShadow>
        <boxGeometry args={[0.6, 0.1, 0.4]} />
        <meshStandardMaterial 
          color="#FF6B35"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>
      {/* Chair legs */}
      <mesh position={[-1.4, -0.1, -1.2]} castShadow>
        <boxGeometry args={[0.08, 0.4, 0.08]} />
        <meshStandardMaterial 
          color="#8B4513"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>
      <mesh position={[-1.0, -0.1, -1.2]} castShadow>
        <boxGeometry args={[0.08, 0.4, 0.08]} />
        <meshStandardMaterial 
          color="#8B4513"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>

      {/* Habbo pool float */}
      <mesh position={[0, -0.3, 1.2]} castShadow>
        <torusGeometry args={[0.3, 0.1, 8, 16]} />
        <meshStandardMaterial 
          color="#4A90E2"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>

      {/* Tiki-style team totem */}
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.25, 0.3, 2]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>

      {/* Totem face with team colors */}
      <mesh position={[0, 2, 0.25]}>
        <sphereGeometry args={[0.08]} />
        <meshStandardMaterial 
          color={getTeamColor()}
          emissive={getTeamColor()}
          emissiveIntensity={0.4}
        />
      </mesh>
      <mesh position={[-0.1, 1.8, 0.25]}>
        <sphereGeometry args={[0.04]} />
        <meshStandardMaterial color="#000000" />
      </mesh>
      <mesh position={[0.1, 1.8, 0.25]}>
        <sphereGeometry args={[0.04]} />
        <meshStandardMaterial color="#000000" />
      </mesh>

      {/* Team colored decorative sail */}
      <mesh position={[0, 2.8, 0]} rotation={[0, 0, 0]}>
        <planeGeometry args={[1.2, 1.5]} />
        <meshStandardMaterial 
          color={getTeamColor()}
          side={2}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Sail pole */}
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 3]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>

      {/* Tropical decorations around raft */}
      {[0, 1, 2, 3].map((i) => (
        <mesh 
          key={`decoration-${i}`}
          position={[
            Math.cos(i * Math.PI / 2) * 1.4,
            0.3,
            Math.sin(i * Math.PI / 2) * 1.4
          ]}
        >
          <sphereGeometry args={[0.08]} />
          <meshStandardMaterial 
            color="#FFD700"
            emissive="#FFD700"
            emissiveIntensity={0.3}
          />
        </mesh>
      ))}

      {/* Coconut supplies on raft */}
      <mesh position={[0.8, 0.35, 0.8]}>
        <sphereGeometry args={[0.15]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
      <mesh position={[-0.8, 0.35, -0.8]}>
        <sphereGeometry args={[0.15]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
    </group>
  );
}