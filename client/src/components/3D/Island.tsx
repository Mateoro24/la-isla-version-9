import { useRef } from "react";
import { useTexture } from "@react-three/drei";
import { Mesh } from "three";

interface IslandProps {
  position: [number, number, number];
}

export default function Island({ position }: IslandProps) {
  const meshRef = useRef<Mesh>(null);
  
  // Load Habbo-style tropical textures
  const grassTexture = useTexture("/textures/grass.png");
  const sandTexture = useTexture("/textures/sand.jpg");

  return (
    <group position={position}>
      {/* Habbo-style island with pixelated green grass - scaled to match raft proportions */}
      <mesh ref={meshRef} position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.8, 2.5, 0.8, 8]} />
        <meshStandardMaterial 
          map={grassTexture}
          color="#10B981"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>

      {/* Habbo-style sandy beach base - scaled to match raft proportions */}
      <mesh position={[0, -0.4, 0]} receiveShadow>
        <cylinderGeometry args={[2.8, 2.8, 0.2, 8]} />
        <meshStandardMaterial 
          map={sandTexture}
          color="#FCD34D"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>

      {/* Habbo-style palm tree with pixelated trunk - scaled to match raft proportions */}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.2, 1.8, 0.2]} />
        <meshStandardMaterial 
          color="#D97706"
          roughness={1}
          metalness={0}
          flatShading={true}
        />
      </mesh>

      {/* Habbo-style palm fronds - pixelated - scaled to match raft proportions */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh 
          key={i}
          position={[
            Math.cos(i * Math.PI / 3) * 0.8,
            2.1,
            Math.sin(i * Math.PI / 3) * 0.8
          ]}
          rotation={[0, i * Math.PI / 3, -Math.PI / 5]}
        >
          <boxGeometry args={[1.5, 0.3, 0.08]} />
          <meshStandardMaterial 
            color="#059669"
            roughness={1}
            metalness={0}
            flatShading={true}
          />
        </mesh>
      ))}

      {/* Additional smaller palm trees - scaled to match raft proportions */}
      <mesh position={[1.2, 0.8, 0.8]}>
        <cylinderGeometry args={[0.05, 0.08, 1.2]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh 
          key={`small1-${i}`}
          position={[
            1.2 + Math.cos(i * Math.PI / 2) * 0.5,
            1.4,
            0.8 + Math.sin(i * Math.PI / 2) * 0.5
          ]}
          rotation={[0, i * Math.PI / 2, -Math.PI / 6]}
        >
          <planeGeometry args={[0.8, 0.15]} />
          <meshStandardMaterial 
            color="#228B22" 
            side={2}
            transparent
            opacity={0.8}
          />
        </mesh>
      ))}

      <mesh position={[-1.0, 0.6, -1.2]}>
        <cylinderGeometry args={[0.05, 0.08, 1.0]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh 
          key={`small2-${i}`}
          position={[
            -1.0 + Math.cos(i * Math.PI / 2) * 0.2,
            1.1,
            -1.2 + Math.sin(i * Math.PI / 2) * 0.2
          ]}
          rotation={[0, i * Math.PI / 2, -Math.PI / 6]}
        >
          <planeGeometry args={[0.3, 0.06]} />
          <meshStandardMaterial 
            color="#228B22" 
            side={2}
            transparent
            opacity={0.8}
          />
        </mesh>
      ))}

      {/* Tiki totem pole in center - scaled to match raft proportions */}
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.5]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
      
      {/* Tiki face features - scaled to match raft proportions */}
      <mesh position={[0, 0.9, 0.1]}>
        <sphereGeometry args={[0.015]} />
        <meshStandardMaterial color="#FF4444" emissive="#FF4444" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[-0.03, 0.85, 0.1]}>
        <sphereGeometry args={[0.01]} />
        <meshStandardMaterial color="#000000" />
      </mesh>
      <mesh position={[0.03, 0.85, 0.1]}>
        <sphereGeometry args={[0.01]} />
        <meshStandardMaterial color="#000000" />
      </mesh>

      {/* Tropical flowers around the island - scaled to match raft proportions */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <mesh 
          key={`flower-${i}`}
          position={[
            Math.cos(i * Math.PI / 4) * 1.0,
            0.03,
            Math.sin(i * Math.PI / 4) * 1.0
          ]}
        >
          <sphereGeometry args={[0.03]} />
          <meshStandardMaterial 
            color={i % 2 === 0 ? "#FF69B4" : "#FFD700"}
            emissive={i % 2 === 0 ? "#FF69B4" : "#FFD700"}
            emissiveIntensity={0.2}
          />
        </mesh>
      ))}

      {/* Victory beacon - glowing golden tiki mask - scaled to match raft proportions */}
      <mesh position={[0, 1.4, 0]}>
        <sphereGeometry args={[0.1]} />
        <meshStandardMaterial 
          color="#FFD700"
          emissive="#FFD700"
          emissiveIntensity={0.8}
        />
      </mesh>
    </group>
  );
}
