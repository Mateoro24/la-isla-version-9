import { useState } from "react";
import { Button } from "./UI/button";
import { Card, CardContent, CardHeader, CardTitle } from "./UI/card";

interface HabboUser {
  uniqueId: string;
  name: string;
  figureString: string;
  motto: string;
}

interface MainMenuProps {
  user: HabboUser;
  onGameModeSelect: (mode: 'local' | 'online' | 'private' | 'spectator') => void;
  onShowRules: () => void;
  onShowCredits: () => void;
}

export default function MainMenu({ user, onGameModeSelect, onShowRules, onShowCredits }: MainMenuProps) {
  // Mock stats for now - later will come from database
  const playerStats = {
    gamesPlayed: 42,
    firstPlaces: 8,
    totalScore: 1337,
    level: 12
  };

  return (
    <div 
      className="w-full h-full relative overflow-hidden"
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
      {/* Pixel art ocean floor */}
      <div className="absolute bottom-0 w-full h-48" 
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
        {/* Coral and seaweed */}
        <div className="absolute bottom-0 left-1/4 w-8 h-16 bg-green-600" style={{ 
          clipPath: 'polygon(50% 0%, 0% 100%, 25% 100%, 40% 60%, 60% 60%, 75% 100%, 100% 100%)',
          imageRendering: 'pixelated' 
        }}></div>
        <div className="absolute bottom-0 right-1/3 w-6 h-20 bg-pink-500" style={{ 
          clipPath: 'polygon(50% 0%, 20% 100%, 80% 100%)',
          imageRendering: 'pixelated' 
        }}></div>
        <div className="absolute bottom-0 left-2/3 w-4 h-12 bg-green-500" style={{ imageRendering: 'pixelated' }}></div>
      </div>
      
      {/* Floating pixel islands */}
      <div className="absolute top-12 left-12" 
           style={{
             width: '96px',
             height: '64px',
             background: '#228B22',
             clipPath: 'polygon(20% 100%, 0% 70%, 10% 50%, 25% 30%, 75% 30%, 90% 50%, 100% 70%, 80% 100%)',
             imageRendering: 'pixelated'
           }}>
        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-4 h-8 bg-green-800" 
             style={{ imageRendering: 'pixelated' }}></div>
        <div className="absolute top-4 left-1/3 w-2 h-6 bg-green-700" style={{ imageRendering: 'pixelated' }}></div>
      </div>
      
      <div className="absolute top-16 right-16" 
           style={{
             width: '112px',
             height: '72px',
             background: '#32CD32',
             clipPath: 'polygon(15% 100%, 0% 60%, 15% 40%, 85% 40%, 100% 60%, 85% 100%)',
             imageRendering: 'pixelated'
           }}>
        <div className="absolute top-0 left-1/4 w-3 h-6 bg-green-700" style={{ imageRendering: 'pixelated' }}></div>
        <div className="absolute top-2 right-1/4 w-3 h-5 bg-green-700" style={{ imageRendering: 'pixelated' }}></div>
      </div>
      
      {/* Bubbles */}
      <div className="absolute top-1/4 left-1/6 w-4 h-4 bg-white rounded-full opacity-60 animate-bounce" 
           style={{ imageRendering: 'pixelated', animationDelay: '0s' }}></div>
      <div className="absolute top-1/3 right-1/4 w-3 h-3 bg-white rounded-full opacity-50 animate-bounce" 
           style={{ imageRendering: 'pixelated', animationDelay: '1s' }}></div>
      <div className="absolute top-1/2 left-1/3 w-2 h-2 bg-white rounded-full opacity-70 animate-bounce" 
           style={{ imageRendering: 'pixelated', animationDelay: '2s' }}></div>
      
      {/* Main content container */}
      <div className="flex h-full">
        {/* Left side - Player profile */}
        <div className="w-80 p-6 flex flex-col">
          <Card className="shadow-xl"
                style={{
                  background: '#F4E4BC',
                  border: '4px solid #8B4513',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  boxShadow: '8px 8px 0px #654321'
                }}>
            <CardHeader className="text-center pb-4">
              <div className="flex flex-col items-center space-y-3">
                <img 
                  src={`https://www.habbo.com/habbo-imaging/avatarimage?figure=${user.figureString}&gender=M&direction=2&head_direction=2&action=gesture=sml&size=l`}
                  alt={`Avatar de ${user.name}`}
                  className="bg-white p-2"
                  style={{ 
                    imageRendering: 'pixelated',
                    border: '3px solid #8B4513',
                    borderRadius: '0px'
                  }}
                />
                <h3 className="text-xl font-bold text-amber-900" style={{ fontFamily: 'monospace' }}>{user.name}</h3>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-amber-900 font-bold" style={{ fontFamily: 'monospace' }}>
                <div className="text-center p-2" 
                     style={{
                       background: '#FFE4B5',
                       border: '2px solid #DEB887',
                       borderRadius: '0px',
                       imageRendering: 'pixelated',
                       boxShadow: '2px 2px 0px #CD853F'
                     }}>
                  <div className="text-2xl font-bold">{playerStats.gamesPlayed}</div>
                  <div className="text-xs">PARTIDAS</div>
                </div>
                <div className="text-center p-2" 
                     style={{
                       background: '#FFD700',
                       border: '2px solid #FFA500',
                       borderRadius: '0px',
                       imageRendering: 'pixelated',
                       boxShadow: '2px 2px 0px #FF8C00'
                     }}>
                  <div className="text-2xl font-bold">{playerStats.firstPlaces}</div>
                  <div className="text-xs">1ER LUGAR</div>
                </div>
                <div className="text-center p-2" 
                     style={{
                       background: '#90EE90',
                       border: '2px solid #32CD32',
                       borderRadius: '0px',
                       imageRendering: 'pixelated',
                       boxShadow: '2px 2px 0px #228B22'
                     }}>
                  <div className="text-2xl font-bold">{playerStats.totalScore}</div>
                  <div className="text-xs">PUNTAJE</div>
                </div>
                <div className="text-center p-2" 
                     style={{
                       background: '#87CEFA',
                       border: '2px solid #4169E1',
                       borderRadius: '0px',
                       imageRendering: 'pixelated',
                       boxShadow: '2px 2px 0px #0000CD'
                     }}>
                  <div className="text-2xl font-bold">Nv.{playerStats.level}</div>
                  <div className="text-xs">NIVEL</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Center - Main menu */}
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="text-center space-y-8 w-full">
            {/* Game title - Large and centered */}
            <div className="relative mb-12">
              <img 
                src="/assets/titulo del juego.png"
                alt="LA ISLA - Título del juego"
                className="w-full max-w-2xl h-auto object-contain mx-auto drop-shadow-lg"
                style={{
                  filter: 'drop-shadow(12px 12px 0px #654321)',
                  imageRendering: 'pixelated',
                  transform: 'scale(1.2)'
                }}
              />
            </div>

            {/* Game mode buttons */}
            <div className="space-y-4">
              <Button 
                onClick={() => onGameModeSelect('local')}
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
                MODO LOCAL
              </Button>
              
              <Button 
                onClick={() => onGameModeSelect('online')}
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
                MODO EN LÍNEA
              </Button>
              
              <Button 
                onClick={() => onGameModeSelect('private')}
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
                PARTIDA PRIVADA
              </Button>
              
              <Button 
                onClick={() => onGameModeSelect('spectator')}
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
                MODO ESPECTADOR
              </Button>
            </div>
            
            {/* Secondary buttons */}
            <div className="flex space-x-4 justify-center">
              <Button 
                onClick={onShowRules}
                className="px-6 py-3 text-lg font-bold text-white"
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
                REGLAS
              </Button>
              
              <Button 
                onClick={onShowCredits}
                className="px-6 py-3 text-lg font-bold text-white"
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
                CRÉDITOS
              </Button>
            </div>
          </div>
        </div>

        {/* Right side - space for future content or decorative elements */}
        <div className="w-80 p-6 flex flex-col items-center justify-center">
          <div className="text-center text-amber-900 p-4"
               style={{
                 background: '#F4E4BC',
                 border: '3px solid #8B4513',
                 borderRadius: '0px',
                 imageRendering: 'pixelated',
                 boxShadow: '4px 4px 0px #654321',
                 fontFamily: 'monospace'
               }}>
            <p className="text-xs font-bold mb-2">LA ISLA PUEDE USAR LAS</p>
            <p className="text-xs font-bold mb-1">MARCAS COMERCIALES Y</p>
            <p className="text-xs font-bold mb-1">PROPIEDAD INTELECTUAL</p>
            <p className="text-xs font-bold mb-1">DE HABBO, LO CUAL ESTÁ</p>
            <p className="text-xs font-bold">PERMITIDO POR LA POLÍTICA</p>
            <p className="text-xs font-bold">DEL SITIO DE FANS DE HABBO</p>
          </div>
        </div>
      </div>
    </div>
  );
}