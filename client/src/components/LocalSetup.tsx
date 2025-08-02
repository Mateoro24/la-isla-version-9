import React, { useState } from "react";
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

interface LocalSetupProps {
  user: HabboUser;
  onStartGame: (config: {
    numTeams: number;
    playersPerTeam: number;
    totalPlanks: number;
    playerNames: string[];
    playerTypes: ('player' | 'npc')[];
  }) => void;
  onBack: () => void;
}

export default function LocalSetup({ user, onStartGame, onBack }: LocalSetupProps) {
  const [numTeams, setNumTeams] = useState(3);
  const [playersPerTeam, setPlayersPerTeam] = useState(2);
  const [totalPlanks, setTotalPlanks] = useState(6);
  const [error, setError] = useState("");

  // Always set planks to 8 regardless of number of teams
  React.useEffect(() => {
    setTotalPlanks(8);
  }, [numTeams]);



  const handleStartGame = () => {
    // Validation
    if (numTeams < 3) {
      setError("Mínimo 3 equipos requeridos");
      return;
    }
    if (playersPerTeam < 2) {
      setError("Mínimo 2 jugadores por equipo requeridos");
      return;
    }
    if (totalPlanks < 5) {
      setError("Mínimo 5 tablas requeridas para ganar");
      return;
    }

    // Generar nombres y tipos automáticamente
    const totalPlayers = numTeams * playersPerTeam;
    const autoPlayerNames = Array(totalPlayers).fill("").map((_, index) => 
      index === 0 ? user.name : `NPC ${index + 1}`
    );
    const playerTypes = autoPlayerNames.map((_, index) => index === 0 ? 'player' : 'npc');

    setError("");
    onStartGame({
      numTeams,
      playersPerTeam,
      totalPlanks,
      playerNames: autoPlayerNames,
      playerTypes
    });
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
              🏝️ CONFIGURACIÓN LOCAL 🏝️
            </div>
          </div>
          <p className="text-amber-800 font-semibold" style={{ fontFamily: 'monospace' }}>
            CONFIGURA TU AVENTURA TROPICAL MULTIJUGADOR
          </p>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Game Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <div>
              <Label className="text-amber-800 font-bold" style={{ fontFamily: 'monospace' }}>
                NÚMERO DE EQUIPOS
              </Label>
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
                  fontFamily: 'monospace',
                  boxShadow: 'inset 2px 2px 0px #CCCCCC'
                }}
              />
              <p className="text-xs text-amber-700 mt-1" style={{ fontFamily: 'monospace' }}>
                MÍNIMO: 3 EQUIPOS
              </p>
            </div>

            <div>
              <Label className="text-amber-800 font-bold" style={{ fontFamily: 'monospace' }}>
                JUGADORES POR EQUIPO
              </Label>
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
                  fontFamily: 'monospace',
                  boxShadow: 'inset 2px 2px 0px #CCCCCC'
                }}
              />
              <p className="text-xs text-amber-700 mt-1" style={{ fontFamily: 'monospace' }}>
                MÍNIMO: 2 JUGADORES
              </p>
            </div>


          </div>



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

          {/* Action Buttons */}
          <div className="flex space-x-4 justify-center pt-4">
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
              ← VOLVER
            </Button>
            
            <Button 
              onClick={handleStartGame}
              className="px-8 py-3 text-lg font-bold text-white"
              style={{
                background: '#FF6600',
                border: '3px solid #CC4400',
                borderRadius: '0px',
                imageRendering: 'pixelated',
                fontFamily: 'monospace',
                textShadow: '1px 1px 0px #000000',
                boxShadow: '0px 4px 0px #CC4400',
                transition: 'transform 0.1s'
              }}
              onMouseDown={(e) => e.currentTarget.style.transform = 'translateY(2px)'}
              onMouseUp={(e) => e.currentTarget.style.transform = 'translateY(0px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0px)'}
            >
              🎮 INICIAR PARTIDA
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}