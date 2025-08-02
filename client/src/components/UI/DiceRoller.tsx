import { useState, useEffect } from "react";
import { useKeyboardControls } from "@react-three/drei";
import { useBridgeGame } from "../../lib/stores/useBridgeGame";
import { useAudio } from "../../lib/stores/useAudio";
import { Card, CardContent } from "./card";
import { Button } from "./button";

export default function DiceRoller() {
  const { rollDice, currentPlayer, gamePhase, isNPCTurn, npcAction, isOnlineGame, authenticatedUser, pendingDiceEffect } = useBridgeGame();
  const { playHit } = useAudio();
  const [isRolling, setIsRolling] = useState(false);
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [rollAnimation, setRollAnimation] = useState(0);
  const [autoRollTimer, setAutoRollTimer] = useState<number>(0);
  const [autoRollActive, setAutoRollActive] = useState(false);

  // Keyboard controls
  const [subscribeKeys, getKeys] = useKeyboardControls();

  useEffect(() => {
    const unsubscribe = subscribeKeys(
      (state) => state.rollDice,
      (pressed) => {
        if (pressed && gamePhase === 'playing' && currentPlayer && !isRolling && !currentPlayer.isNPC && !isNPCTurn) {
          handleRollDice();
        }
      }
    );

    return unsubscribe;
  }, [gamePhase, currentPlayer, isRolling, isNPCTurn]);

  // Clear dice state when team selection is completed
  useEffect(() => {
    if (!pendingDiceEffect && diceValue !== null) {
      const timer = setTimeout(() => {
        setDiceValue(null);
        setRollAnimation(0);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [pendingDiceEffect, diceValue]);

  // Auto-roll timer for current player
  useEffect(() => {
    if (gamePhase === 'playing' && currentPlayer && !isRolling && !pendingDiceEffect && !isNPCTurn) {
      // Only start timer for human players in their turn
      const isMyTurn = !isOnlineGame || 
        (authenticatedUser && (
          currentPlayer.id === authenticatedUser.uniqueId || 
          currentPlayer.name === authenticatedUser.name ||
          (currentPlayer as any).serverId === authenticatedUser.uniqueId ||
          (currentPlayer as any).localId === authenticatedUser.uniqueId
        ));

      if (isMyTurn && !currentPlayer.isNPC) {
        setAutoRollActive(true);
        setAutoRollTimer(20);

        const countdown = setInterval(() => {
          setAutoRollTimer(prev => {
            if (prev <= 1) {
              clearInterval(countdown);
              setAutoRollActive(false);
              handleRollDice(); // Auto-roll when timer reaches 0
              return 0;
            }
            return prev - 1;
          });
        }, 1000);

        return () => {
          clearInterval(countdown);
          setAutoRollActive(false);
          setAutoRollTimer(0);
        };
      }
    } else {
      setAutoRollActive(false);
      setAutoRollTimer(0);
    }
  }, [gamePhase, currentPlayer, isRolling, pendingDiceEffect, isNPCTurn, isOnlineGame, authenticatedUser]);

  const handleRollDice = async () => {
    if (isRolling || gamePhase !== 'playing' || !currentPlayer || isNPCTurn || pendingDiceEffect) return;
    
    // Clear auto-roll timer when manually rolling
    setAutoRollActive(false);
    setAutoRollTimer(0);
    
    // Only allow real players to roll dice manually
    if (currentPlayer.isNPC) return;

    // In online games, only allow the authenticated user to roll when it's their turn
    if (isOnlineGame && authenticatedUser) {
      const isMyTurn = currentPlayer.id === authenticatedUser.uniqueId || 
                      currentPlayer.name === authenticatedUser.name ||
                      (currentPlayer as any).serverId === authenticatedUser.uniqueId ||
                      (currentPlayer as any).localId === authenticatedUser.uniqueId;
      if (!isMyTurn) {
        console.log('Not your turn in online game', { 
          currentPlayerId: currentPlayer.id, 
          currentPlayerName: currentPlayer.name,
          currentPlayerServerId: (currentPlayer as any).serverId,
          currentPlayerLocalId: (currentPlayer as any).localId,
          authenticatedUserId: authenticatedUser.uniqueId,
          authenticatedUserName: authenticatedUser.name
        });
        return;
      }
    }

    setIsRolling(true);
    setDiceValue(null);
    
    // Play sound effect
    playHit();

    // Animate dice rolling
    let animationCount = 0;
    const rollInterval = setInterval(() => {
      setRollAnimation(Math.floor(Math.random() * 6) + 1);
      animationCount++;
      
      if (animationCount >= 15) {
        clearInterval(rollInterval);
        
        // Get final dice result
        const result = Math.floor(Math.random() * 6) + 1;
        setDiceValue(result);
        setRollAnimation(result);
        
        // Apply dice effect after showing result
        setTimeout(() => {
          rollDice(result);
          // Reset after a delay to show next turn (unless waiting for team selection)
          setTimeout(() => {
            const state = useBridgeGame.getState();
            if (!state.pendingDiceEffect) {
              setDiceValue(null);
              setRollAnimation(0);
              setIsRolling(false);
            } else {
              setIsRolling(false);
              // Keep dice value visible when waiting for team selection
            }
          }, 2000);
        }, 1000);
      }
    }, 150);
  };

  const getDiceDisplay = (value: number) => {
    if (value === 0) return '🎲';
    
    // Create visual dice with dots
    const dots = [
      '', '•', '••', '•••', '••••', '•••••', '••••••'
    ];
    
    return (
      <div className="w-12 h-12 bg-white border-2 border-gray-300 rounded-lg flex items-center justify-center text-black font-bold text-lg shadow-lg">
        {value}
      </div>
    );
  };

  const getDiceEffect = (value: number) => {
    const effects = {
      1: "🎯 Añadir 1 tabla a tu equipo",
      2: "🔄 Robar 1 tabla de otro equipo (selecciona equipo)",
      3: "🤝 Añadir 1 tabla a tu equipo + 1 tabla a otro equipo (selecciona equipo)",
      4: "↔️ Intercambiar todas las tablas con otro equipo (selecciona equipo)",
      5: "❌ Perder 1 tabla de tu equipo",
      6: "🎁 Dar 1 tabla nueva a otro equipo (selecciona equipo)"
    };
    return effects[value as keyof typeof effects] || "";
  };

  if (gamePhase !== 'playing' || !currentPlayer) {
    return null;
  }

  // Check if it's the authenticated user's turn in online games
  const isMyTurn = isOnlineGame && authenticatedUser 
    ? currentPlayer.id === authenticatedUser.uniqueId || 
      currentPlayer.name === authenticatedUser.name ||
      (currentPlayer as any).serverId === authenticatedUser.uniqueId ||
      (currentPlayer as any).localId === authenticatedUser.uniqueId
    : !currentPlayer.isNPC; // In offline games, only show for non-NPC players

  // Show NPC turn information
  if (isNPCTurn && currentPlayer.isNPC) {
    return (
      <Card className="bg-black/90 border-4 border-purple-400 min-w-[300px]">
        <CardContent className="p-6 text-center">
          <div className="mb-4">
            <div className="text-purple-400 font-bold text-lg mb-2">
              🤖 Turno del NPC 🤖
            </div>
            <div className="text-white text-sm mb-2">
              {npcAction}
            </div>
            <div className="text-purple-300 text-xs">
              {currentPlayer.name} ({currentPlayer.teamColor})
            </div>
          </div>
          
          <div className="mb-6">
            <div className="mb-2 flex justify-center animate-pulse">
              {npcAction.includes('preparando') && '🎯'}
              {npcAction.includes('lanzando') && <div className="animate-bounce">🎲</div>}
              {npcAction.includes('obtuvo') && '✨'}
              {!npcAction.includes('preparando') && !npcAction.includes('lanzando') && !npcAction.includes('obtuvo') && '🤖'}
            </div>
          </div>

          <div className="w-full p-3 bg-purple-900/30 border border-purple-600 rounded text-purple-300 text-sm">
            {npcAction.includes('preparando') && 'Preparando lanzamiento...'}
            {npcAction.includes('lanzando') && 'Lanzando dado...'}
            {npcAction.includes('obtuvo') && 'Aplicando resultado...'}
            {!npcAction.includes('preparando') && !npcAction.includes('lanzando') && !npcAction.includes('obtuvo') && 'Procesando turno...'}
          </div>
        </CardContent>
      </Card>
    );
  }

  // If it's not the player's turn, show waiting message instead of dice roller
  if (!isMyTurn) {
    return (
      <Card className="bg-black/90 border-4 border-orange-400 min-w-[300px]">
        <CardContent className="p-6 text-center">
          <div className="mb-4">
            <div className="text-orange-400 font-bold text-lg mb-2">
              ⏳ Esperando Turno ⏳
            </div>
            <div className="text-white text-sm">
              Es el turno de {currentPlayer.name}
            </div>
            <div className="text-orange-300 text-xs mt-1">
              ({currentPlayer.teamColor})
            </div>
          </div>
          
          <div className="mb-6">
            <div className="mb-2 flex justify-center">
              <div className="w-12 h-12 bg-orange-600/20 border-2 border-orange-400 rounded-lg flex items-center justify-center text-orange-400 font-bold text-lg shadow-lg animate-pulse">
                ⏳
              </div>
            </div>
          </div>

          <div className="w-full p-3 bg-orange-900/30 border border-orange-600 rounded text-orange-300 text-sm">
            Espera tu turno para lanzar el dado
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-black/90 border-4 border-cyan-400 min-w-[300px]">
      <CardContent className="p-6 text-center">
        <div className="mb-4">
          <div className="text-cyan-400 font-bold text-lg mb-2">
            🎲 Lanzar el Dado 🎲
          </div>
          <div className="text-white text-sm">
            Tu turno
          </div>
          <div className="text-cyan-300 text-xs mt-1">
            ({currentPlayer.teamColor})
          </div>
          {/* Auto-roll countdown timer */}
          {autoRollActive && autoRollTimer > 0 && (
            <div className="text-red-400 text-sm font-bold animate-pulse mt-2 bg-red-900/20 rounded p-2 border border-red-600">
              ⏰ Lanzamiento automático en: {autoRollTimer}s
            </div>
          )}
        </div>

        <div className="mb-6">
          <div 
            className={`mb-2 transition-all duration-100 flex justify-center ${
              isRolling ? 'animate-bounce' : ''
            }`}
          >
            {rollAnimation > 0 ? getDiceDisplay(rollAnimation) : getDiceDisplay(1)}
          </div>
          
          {diceValue && !isRolling && (
            <div className="text-cyan-300 text-sm bg-cyan-900/30 rounded p-2 border border-cyan-600">
              {getDiceEffect(diceValue)}
            </div>
          )}
        </div>

        <Button
          onClick={handleRollDice}
          disabled={isRolling}
          className={`w-full font-bold text-lg py-3 transition-all ${
            isRolling
              ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
              : 'bg-cyan-600 hover:bg-cyan-500 text-black border-2 border-cyan-400'
          }`}
        >
          {isRolling ? 'Lanzando...' : 'LANZAR DADO (ESPACIO)'}
        </Button>

        {diceValue && !isRolling && (
          <div className="mt-3 text-cyan-400 text-sm animate-pulse">
            Aplicando efecto...
          </div>
        )}
      </CardContent>
    </Card>
  );
}
