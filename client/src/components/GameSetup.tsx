import { useState } from "react";
import { useBridgeGame } from "../lib/stores/useBridgeGame";
import { Button } from "./UI/button";
import { Card, CardContent, CardHeader, CardTitle } from "./UI/card";
import { Input } from "./UI/input";
import { Label } from "./UI/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./UI/select";

export default function GameSetup() {
  const { initializeGame, authenticatedUser, gameMode } = useBridgeGame();
  const [playersPerTeam, setPlayersPerTeam] = useState<number>(2);
  const [numTeams, setNumTeams] = useState<number>(2);
  const [playerNames, setPlayerNames] = useState<string[]>(
    Array(playersPerTeam * numTeams).fill('').map((_, i) => `Jugador ${i + 1}`)
  );

  const handlePlayerNameChange = (index: number, name: string) => {
    const newNames = [...playerNames];
    newNames[index] = name || `Jugador ${index + 1}`;
    setPlayerNames(newNames);
  };

  const handlePlayersPerTeamChange = (value: string) => {
    const count = parseInt(value);
    setPlayersPerTeam(count);
    const totalPlayers = count * numTeams;
    setPlayerNames(Array(totalPlayers).fill('').map((_, i) => `Jugador ${i + 1}`));
  };

  const handleNumTeamsChange = (value: string) => {
    const count = parseInt(value);
    setNumTeams(count);
    const totalPlayers = playersPerTeam * count;
    setPlayerNames(Array(totalPlayers).fill('').map((_, i) => `Jugador ${i + 1}`));
  };

  const startGame = () => {
    initializeGame(playersPerTeam, numTeams, playerNames);
  };

  const getDistanceToIsland = () => {
    switch (playersPerTeam) {
      case 2: return 8;
      case 3: return 10;
      case 4: return 12;
      case 5: return 15;
      default: return 8;
    }
  };

  return (
    <div className="w-full h-full flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-black/80 border-2 border-cyan-400 text-cyan-100">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-bold text-cyan-400 mb-2">
            🌊 CONSTRUCTORES DE PUENTES 🌊
          </CardTitle>
          <p className="text-lg text-cyan-300">
            ¡Construye puentes para llegar a la isla central!
          </p>
          {authenticatedUser && (
            <div className="flex flex-col items-center space-y-2 mt-4 p-3 bg-cyan-900/30 rounded border border-cyan-600">
              <img 
                src={`https://www.habbo.com/habbo-imaging/avatarimage?figure=${authenticatedUser.figureString}&gender=M&direction=2&head_direction=2&action=gesture=nrm&headonly=1&size=l`}
                alt={`Avatar de ${authenticatedUser.name}`}
                className="border-2 border-cyan-400 rounded"
              />
              <p className="text-cyan-200">
                Bienvenido, <span className="font-bold text-cyan-400">{authenticatedUser.name}</span>
              </p>
              <p className="text-xs text-cyan-300">
                Modo: {gameMode === 'online' ? '🌐 Online' : '🎮 Offline'}
              </p>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="playersPerTeam" className="text-cyan-300">
                Jugadores por Equipo (2-5)
              </Label>
              <Select value={playersPerTeam.toString()} onValueChange={handlePlayersPerTeamChange}>
                <SelectTrigger className="bg-black/50 border-cyan-400 text-cyan-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-black border-cyan-400 text-white">
                  <SelectItem value="2" className="text-white">2 Jugadores</SelectItem>
                  <SelectItem value="3" className="text-white">3 Jugadores</SelectItem>
                  <SelectItem value="4" className="text-white">4 Jugadores</SelectItem>
                  <SelectItem value="5" className="text-white">5 Jugadores</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="numTeams" className="text-cyan-300">
                Número de Equipos (2-4)
              </Label>
              <Select value={numTeams.toString()} onValueChange={handleNumTeamsChange}>
                <SelectTrigger className="bg-black/50 border-cyan-400 text-cyan-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-black border-cyan-400 text-white">
                  <SelectItem value="2" className="text-white">2 Equipos</SelectItem>
                  <SelectItem value="3" className="text-white">3 Equipos</SelectItem>
                  <SelectItem value="4" className="text-white">4 Equipos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="text-center p-3 bg-cyan-900/30 rounded border border-cyan-600">
            <p className="text-cyan-200">
              Distancia a la Isla: <span className="font-bold text-cyan-400">{getDistanceToIsland()} tablas</span>
            </p>
          </div>

          <div className="space-y-4">
            <Label className="text-cyan-300 text-lg">Nombres de Jugadores:</Label>
            <div className="grid grid-cols-2 gap-3">
              {playerNames.map((name, index) => {
                const teamIndex = Math.floor(index / playersPerTeam);
                const teamColors = ['Azul', 'Verde', 'Rojo', 'Amarillo'];
                const teamColor = teamColors[teamIndex];
                
                return (
                  <div key={index} className="flex items-center space-x-2">
                    <div className={`w-4 h-4 rounded-full ${
                      teamColor === 'Azul' ? 'bg-blue-500' :
                      teamColor === 'Verde' ? 'bg-green-500' :
                      teamColor === 'Rojo' ? 'bg-red-500' :
                      'bg-yellow-500'
                    }`} />
                    <Input
                      value={name}
                      onChange={(e) => handlePlayerNameChange(index, e.target.value)}
                      className="bg-black/50 border-cyan-400 text-cyan-100"
                      placeholder={`Jugador ${index + 1}`}
                    />
                    <span className="text-xs text-cyan-400 min-w-[40px]">
                      {teamColor}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <Button 
            onClick={startGame} 
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-black font-bold py-3 text-lg border-2 border-cyan-400"
          >
            🎮 COMENZAR JUEGO 🎮
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
