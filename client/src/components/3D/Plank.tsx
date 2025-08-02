import { useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { TextureLoader, Mesh } from "three";

interface PlankProps {
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  teamId: string;
}

export default function Plank({ position, rotation, color, teamId }: PlankProps) {
  const plankRef = useRef<Mesh>(null);
  
  // Load custom plank illustrations
  const horizontalTexture = useLoader(TextureLoader, "/assets/TABLA HORIZONTAL.png");
  const verticalTexture = useLoader(TextureLoader, "/assets/TABLA VERTICAL.png");
  
  // Determine if plank is vertical or horizontal based on rotation
  const isVertical = Math.abs(rotation[1]) > Math.PI / 4;
  const plankTexture = isVertical ? verticalTexture : horizontalTexture;

  // Slight floating animation
  useFrame((state) => {
    if (plankRef.current) {
      plankRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.8 + position[0]) * 0.05;
    }
  });

  return (
    <group>
      {/* Plank as flat sprite using your custom illustration */}
      <mesh 
        ref={plankRef}
        position={position}
        rotation={[rotation[0], rotation[1], rotation[2]]}
        castShadow
      >
        <planeGeometry args={[2.2, 0.6]} />
        <meshStandardMaterial 
          map={plankTexture}
          transparent={true}
          alphaTest={0.5}
          side={2}
        />
      </mesh>

      {/* Team color border/accent for identification */}
      <mesh 
        position={[position[0], position[1] + 0.01, position[2]]}
        rotation={[rotation[0], rotation[1], rotation[2]]}
      >
        <planeGeometry args={[2.4, 0.8]} />
        <meshStandardMaterial 
          color={color}
          transparent={true}
          opacity={0.3}
          side={2}
        />
      </mesh>
    </group>
  );
}
