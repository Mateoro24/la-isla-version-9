import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh } from "three";

export default function Ocean() {
  const meshRef = useRef<Mesh>(null);
  
  // Animate the ocean
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <group>
      {/* Habbo-style pixelated ocean surface */}
      <mesh 
        ref={meshRef}
        position={[0, -1, 0]} 
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[100, 100, 16, 16]} />
        <meshStandardMaterial 
          color="#4A90E2"
          transparent
          opacity={0.85}
          roughness={0.3}
          metalness={0}
          flatShading={true}
        />
      </mesh>

      {/* Habbo deeper ocean areas */}
      <mesh 
        position={[0, -1.1, 0]} 
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[120, 120, 8, 8]} />
        <meshStandardMaterial 
          color="#2E86AB"
          transparent
          opacity={0.95}
          flatShading={true}
        />
      </mesh>

      {/* Habbo beach floating elements */}
      {[...Array(12)].map((_, i) => (
        <group key={`habbo-float-${i}`}>
          {/* Habbo-style beach balls */}
          <mesh 
            position={[
              (Math.random() - 0.5) * 80,
              -0.8,
              (Math.random() - 0.5) * 80
            ]}
          >
            <boxGeometry args={[0.3, 0.3, 0.3]} />
            <meshStandardMaterial 
              color={i % 2 === 0 ? "#EF4444" : "#3B82F6"}
              roughness={1}
              metalness={0}
              flatShading={true}
            />
          </mesh>

          {/* Habbo-style pool floats */}
          <mesh 
            position={[
              (Math.random() - 0.5) * 60,
              -0.7,
              (Math.random() - 0.5) * 60
            ]}
          >
            <torusGeometry args={[0.4, 0.1, 8, 16]} />
            <meshStandardMaterial 
              color={i % 3 === 0 ? "#F59E0B" : i % 3 === 1 ? "#10B981" : "#A855F7"}
              roughness={1}
              metalness={0}
              flatShading={true}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
