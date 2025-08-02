import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useState } from "react";
import { KeyboardControls } from "@react-three/drei";
import "@fontsource/inter";
import Game from "./components/Game";
import LoadingScreen from "./components/LoadingScreen";
import { cn } from "./lib/utils";

// Define control keys for the game
const controls = [
  { name: "rollDice", keys: ["Space"] },
  { name: "confirmAction", keys: ["Enter"] },
  { name: "cancelAction", keys: ["Escape"] },
];

// Main App component
function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [showCanvas, setShowCanvas] = useState(false);

  const handleLoadingComplete = () => {
    setIsLoading(false);
    setShowCanvas(true);
  };

  if (isLoading) {
    return <LoadingScreen onLoadingComplete={handleLoadingComplete} />;
  }

  return (
    <div 
      className={cn(
        "w-full h-full relative overflow-hidden",
        "bg-gradient-to-b from-sky-300 via-cyan-400 to-blue-500", // Tropical sky colors
        "font-mono" // Keep the arcade font
      )}
      style={{ 
        width: '100vw', 
        height: '100vh', 
        position: 'relative', 
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #87CEEB 0%, #20B2AA 50%, #4682B4 100%)', // Tropical gradient
      }}
    >
      {/* Floating tropical elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 left-10 text-4xl animate-pulse opacity-30">🌴</div>
        <div className="absolute top-20 right-20 text-3xl animate-pulse opacity-20" style={{ animationDelay: '1s' }}>🌺</div>
        <div className="absolute bottom-20 left-20 text-4xl animate-pulse opacity-25" style={{ animationDelay: '2s' }}>🥥</div>
        <div className="absolute top-1/2 right-10 text-3xl animate-pulse opacity-30" style={{ animationDelay: '3s' }}>🐚</div>
      </div>
      
      {showCanvas && (
        <KeyboardControls map={controls}>
          <Game />
        </KeyboardControls>
      )}
    </div>
  );
}

export default App;
