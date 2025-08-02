import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import { Button } from "./button";
import { useBridgeGame, DiceHistoryEntry } from "../../lib/stores/useBridgeGame";

export default function DiceHistory() {
  const { diceHistory } = useBridgeGame();
  const [isVisible, setIsVisible] = useState(false);

  const getDiceIcon = (value: number) => {
    const icons = {
      1: "🎯",
      2: "🔄", 
      3: "🤝",
      4: "↔️",
      5: "❌",
      6: "🎁"
    };
    return icons[value as keyof typeof icons] || "🎲";
  };

  const getTeamColor = (color: string) => {
    switch (color.toLowerCase()) {
      case 'azul': return 'text-blue-400';
      case 'verde': return 'text-green-400';
      case 'rojo': return 'text-red-400';
      case 'amarillo': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  const formatTime = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="relative">
      {/* Toggle Button */}
      <Button
        onClick={() => setIsVisible(!isVisible)}
        className="bg-cyan-600 hover:bg-cyan-500 text-white p-2 rounded-full mb-2"
        size="sm"
      >
        {isVisible ? '👁️' : '👁️‍🗨️'}
      </Button>

      {/* History Panel */}
      {isVisible && (
        <Card className="bg-black/90 border-2 border-cyan-400 max-w-md max-h-96">
          <CardHeader className="pb-2">
            <CardTitle className="text-cyan-400 text-sm">📋 Historial de Dados</CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <div className="max-h-72 overflow-y-auto space-y-2">
              {diceHistory.length === 0 ? (
                <div className="text-gray-400 text-xs text-center py-4">
                  No hay lanzamientos aún
                </div>
              ) : (
                diceHistory.slice(0, 20).map((entry: DiceHistoryEntry) => (
                  <div 
                    key={entry.id} 
                    className="bg-gray-800/50 rounded p-2 border border-gray-600"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{getDiceIcon(entry.diceResult)}</span>
                        <span className="text-white font-bold text-xs">{entry.diceResult}</span>
                        <span className={`font-bold text-xs ${getTeamColor(entry.teamColor)}`}>
                          {entry.playerName}
                        </span>
                      </div>
                      <span className="text-gray-400 text-xs">
                        {formatTime(entry.timestamp)}
                      </span>
                    </div>
                    <div className="text-gray-300 text-xs">
                      {entry.effect}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}