import { useState } from "react";
import AuthScreen from "./AuthScreen";
import MainMenu from "./MainMenu";
import LocalSetup from "./LocalSetup";
import OnlineSetup from "./OnlineSetup";
import GameSetup from "./GameSetup";
import GameScene from "./GameScene";
import { useBridgeGame } from "../lib/stores/useBridgeGame";

interface HabboUser {
  uniqueId: string;
  name: string;
  figureString: string;
  motto: string;
}

export default function Game() {
  const { gamePhase, setAuthenticatedUser, authenticatedUser, initializeGame, initializeOnlineGame, resetToMenu } = useBridgeGame();
  const [currentView, setCurrentView] = useState<'auth' | 'menu' | 'local-setup' | 'online-setup' | 'game'>('auth');

  const handleAuthSuccess = (user: HabboUser, mode: 'online' | 'offline') => {
    setAuthenticatedUser(user, mode);
    setCurrentView('menu');
  };

  const handleGameModeSelect = (mode: 'local' | 'online' | 'private' | 'spectator') => {
    console.log('Selected game mode:', mode);
    if (mode === 'local') {
      setCurrentView('local-setup');
    } else if (mode === 'online') {
      setCurrentView('online-setup');
    } else {
      // For private and spectator modes, show a placeholder for now
      setCurrentView('game');
    }
  };

  const handleStartLocalGame = (config: {
    numTeams: number;
    playersPerTeam: number;
    totalPlanks: number;
    playerNames: string[];
    playerTypes: ('player' | 'npc')[];
  }) => {
    console.log('Starting local game with config:', config);
    // Initialize the game with local configuration
    initializeGame(config.playersPerTeam, config.numTeams, config.playerNames, config.playerTypes);
    setCurrentView('game');
  };

  const handleStartOnlineGame = (config: {
    numTeams: number;
    playersPerTeam: number;
    totalPlanks: number;
    isHost: boolean;
    playerNames?: string[];
    playerTypes?: ('player' | 'npc')[];
    roomId?: string;
    gameState?: any;
  }) => {
    console.log('Starting online game with config:', config);
    
    if (config.gameState && config.playerNames && config.playerTypes && config.roomId) {
      // Initialize online multiplayer game with server state
      initializeOnlineGame(
        config.playersPerTeam, 
        config.numTeams, 
        config.playerNames, 
        config.playerTypes,
        config.roomId,
        config.gameState
      );
    } else {
      // Fallback to local game
      initializeGame(config.playersPerTeam, config.numTeams, config.playerNames || []);
    }
    
    setCurrentView('game');
  };

  const handleBackToMenu = () => {
    // Reset game state but maintain authentication
    resetToMenu();
    setCurrentView('menu');
  };

  const handleShowRules = () => {
    console.log('Show rules clicked');
    // TODO: Implement rules modal or screen
  };

  const handleShowCredits = () => {
    console.log('Show credits clicked');
    // TODO: Implement credits modal or screen
  };

  return (
    <div className="w-full h-full relative">
      {currentView === 'auth' && <AuthScreen onAuthSuccess={handleAuthSuccess} />}
      {currentView === 'menu' && authenticatedUser && (
        <MainMenu 
          user={authenticatedUser}
          onGameModeSelect={handleGameModeSelect}
          onShowRules={handleShowRules}
          onShowCredits={handleShowCredits}
        />
      )}
      {currentView === 'local-setup' && authenticatedUser && (
        <LocalSetup 
          user={authenticatedUser}
          onStartGame={handleStartLocalGame}
          onBack={() => setCurrentView('menu')}
        />
      )}
      {currentView === 'online-setup' && authenticatedUser && (
        <OnlineSetup 
          user={authenticatedUser}
          onStartGame={handleStartOnlineGame}
          onBack={() => setCurrentView('menu')}
        />
      )}
      {currentView === 'game' && (
        <>
          {gamePhase === 'setup' && <GameSetup />}
          {(gamePhase === 'playing' || gamePhase === 'ended') && <GameScene onBackToMenu={handleBackToMenu} />}
        </>
      )}
    </div>
  );
}