import React, { useState, useEffect } from 'react';

interface LoadingScreenProps {
  onLoadingComplete: () => void;
}

export default function LoadingScreen({ onLoadingComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [currentTip, setCurrentTip] = useState(0);

  const loadingTips = [
    "Preparando las sillas de playa Habbo...",
    "Colocando parasoles de verano...",
    "Inflando los flotadores de la piscina...",
    "Montando las sombrillas rayadas...",
    "Organizando los muebles de playa...",
    "Activando el modo verano Habbo..."
  ];

  useEffect(() => {
    const duration = 5000; // 5 seconds
    const interval = 50; // Update every 50ms
    const increment = 100 / (duration / interval);

    const timer = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + increment;
        if (newProgress >= 100) {
          clearInterval(timer);
          setTimeout(() => onLoadingComplete(), 200);
          return 100;
        }
        return newProgress;
      });
    }, interval);

    // Change tips every 800ms
    const tipTimer = setInterval(() => {
      setCurrentTip(prev => (prev + 1) % loadingTips.length);
    }, 800);

    return () => {
      clearInterval(timer);
      clearInterval(tipTimer);
    };
  }, [onLoadingComplete]);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{
        background: 'linear-gradient(180deg, #4A90E2 0%, #2E86AB 50%, #A23B72 100%)',
        imageRendering: 'pixelated'
      }}
    >
      {/* Habbo-style pixel background decorations */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Beach chairs - authentic Habbo style */}
        <div className="absolute top-16 left-16" style={{ imageRendering: 'pixelated' }}>
          <div className="w-12 h-16 relative">
            {/* Chair back */}
            <div className="w-12 h-8 bg-yellow-400 border-2 border-yellow-600" style={{ 
              background: 'repeating-linear-gradient(90deg, #FCD34D 0px, #FCD34D 2px, #F59E0B 2px, #F59E0B 4px)',
              clipPath: 'polygon(10% 0%, 90% 0%, 100% 80%, 0% 80%)'
            }}></div>
            {/* Chair seat */}
            <div className="w-12 h-6 bg-yellow-400 border-2 border-yellow-600 mt-1" style={{ 
              background: 'repeating-linear-gradient(90deg, #FCD34D 0px, #FCD34D 2px, #F59E0B 2px, #F59E0B 4px)'
            }}></div>
            {/* Chair legs */}
            <div className="w-2 h-4 bg-amber-800 border border-amber-900 absolute bottom-0 left-1"></div>
            <div className="w-2 h-4 bg-amber-800 border border-amber-900 absolute bottom-0 right-1"></div>
          </div>
        </div>
        
        {/* Parasol - Habbo summer collection style */}
        <div className="absolute top-20 right-20 animate-pulse" style={{ animationDelay: '1s', imageRendering: 'pixelated' }}>
          <div className="w-16 h-12 bg-pink-400 border-4 border-pink-600 rounded-full relative" style={{
            background: 'conic-gradient(#EC4899 0deg, #F9A8D4 45deg, #EC4899 90deg, #F9A8D4 135deg, #EC4899 180deg, #F9A8D4 225deg, #EC4899 270deg, #F9A8D4 315deg)'
          }}>
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-2 h-12 bg-amber-700 border-2 border-amber-900"></div>
          </div>
        </div>
        
        {/* Pool floats - authentic Habbo style */}
        <div className="absolute top-1/4 left-1/3 animate-bounce" style={{ animationDelay: '0.5s', imageRendering: 'pixelated' }}>
          <div className="w-10 h-10 border-4 border-cyan-600 rounded-full" style={{
            background: 'radial-gradient(circle at 30% 30%, #67E8F9, #0891B2)'
          }}>
            <div className="w-4 h-4 bg-white rounded-full m-1"></div>
          </div>
        </div>
        
        {/* Sand castles - Habbo pixel style */}
        <div className="absolute bottom-32 left-20 animate-pulse" style={{ animationDelay: '1.5s', imageRendering: 'pixelated' }}>
          <div className="relative">
            <div className="w-8 h-6 bg-yellow-600 border-2 border-yellow-800"></div>
            <div className="w-6 h-4 bg-yellow-500 border-2 border-yellow-700 mx-auto -mt-1"></div>
            <div className="w-4 h-3 bg-yellow-400 border-2 border-yellow-600 mx-auto -mt-1"></div>
            <div className="w-1 h-2 bg-red-500 mx-auto -mt-1"></div>
          </div>
        </div>
        
        {/* Surfboards - Habbo collection style */}
        <div className="absolute top-1/3 right-1/4 animate-pulse" style={{ animationDelay: '2s', imageRendering: 'pixelated' }}>
          <div className="w-3 h-16 bg-blue-500 border-2 border-blue-700 rounded-full transform rotate-45"></div>
          <div className="w-3 h-16 bg-green-500 border-2 border-green-700 rounded-full transform rotate-45 -mt-8 ml-2"></div>
          <div className="w-3 h-16 bg-orange-500 border-2 border-orange-700 rounded-full transform rotate-45 -mt-8 ml-2"></div>
        </div>
      </div>

      {/* Main loading card with authentic Habbo UI styling */}
      <div 
        className="relative z-10 text-center max-w-md w-full mx-4"
        style={{
          background: '#B8860B',
          border: '4px solid #8B7355',
          borderRadius: '0px',
          imageRendering: 'pixelated',
          boxShadow: '8px 8px 0px #654321'
        }}
      >
        {/* Habbo-style title bar */}
        <div 
          style={{
            background: 'linear-gradient(180deg, #DAA520 0%, #B8860B 100%)',
            border: '2px solid #8B7355',
            padding: '8px',
            borderRadius: '0px'
          }}
        >
          <div className="flex justify-center">
            <img 
              src="/assets/titulo del juego.png"
              alt="LA ISLA - Título del juego"
              className="max-h-12 object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>
        
        <div className="p-6">
          {/* Habbo beach character sprite area */}
          <div className="mb-4" style={{ imageRendering: 'pixelated' }}>
            <div className="w-16 h-20 mx-auto relative">
              {/* Habbo character body */}
              <div className="w-8 h-12 bg-yellow-400 border-2 border-yellow-600 mx-auto"></div>
              {/* Beach hat */}
              <div className="w-12 h-4 bg-pink-400 border-2 border-pink-600 mx-auto -mt-2 rounded-full"></div>
              {/* Sunglasses */}
              <div className="w-6 h-2 bg-black mx-auto mt-1"></div>
              {/* Beach shorts */}
              <div className="w-8 h-6 bg-blue-400 border-2 border-blue-600 mx-auto" style={{
                background: 'repeating-linear-gradient(90deg, #3B82F6 0px, #3B82F6 2px, #1D4ED8 2px, #1D4ED8 4px)'
              }}></div>
            </div>
          </div>
          
          {/* Habbo-style progress bar */}
          <div className="relative mb-4">
            <div 
              className="w-full h-6 border-2 border-gray-600"
              style={{ 
                background: '#F5F5DC',
                imageRendering: 'pixelated'
              }}
            >
              <div 
                className="h-full border-r-2 border-yellow-600 transition-all duration-300 ease-out" 
                style={{ 
                  width: `${progress}%`,
                  background: 'repeating-linear-gradient(90deg, #FFD700 0px, #FFD700 4px, #FFA500 4px, #FFA500 8px)',
                  imageRendering: 'pixelated'
                }}
              ></div>
            </div>
            <div className="text-white font-bold text-sm mt-2" style={{ 
              fontFamily: 'monospace',
              textShadow: '1px 1px 0px #000000'
            }}>
              CARGANDO... {Math.round(progress)}%
            </div>
          </div>
          
          {/* Loading tip with Habbo font styling */}
          <div 
            className="text-white font-medium text-sm"
            style={{ 
              fontFamily: 'monospace',
              textShadow: '1px 1px 0px #000000'
            }}
          >
            {loadingTips[currentTip]}
          </div>
          
          {/* Habbo-style decorative items */}
          <div className="flex justify-center space-x-2 mt-4" style={{ imageRendering: 'pixelated' }}>
            <div className="w-4 h-4 bg-red-500 border border-red-700 animate-pulse"></div>
            <div className="w-4 h-4 bg-blue-500 border border-blue-700 animate-pulse" style={{ animationDelay: '0.5s' }}></div>
            <div className="w-4 h-4 bg-green-500 border border-green-700 animate-pulse" style={{ animationDelay: '1s' }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}