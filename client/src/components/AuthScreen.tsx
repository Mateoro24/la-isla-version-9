import { useState, useEffect } from "react";
import { Button } from "./UI/button";
import { Card, CardContent, CardHeader, CardTitle } from "./UI/card";
import { Input } from "./UI/input";
import { Label } from "./UI/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./UI/select";
import { Alert, AlertDescription } from "./UI/alert";

interface HabboUser {
  uniqueId: string;
  name: string;
  figureString: string;
  motto: string;
}

interface AuthScreenProps {
  onAuthSuccess: (user: HabboUser, mode: 'online' | 'offline') => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  // Development mode disabled
  const isDevelopment = false;

  const [username, setUsername] = useState(isDevelopment ? "Desarrollador" : "");
  const [showVerification, setShowVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [userToVerify, setUserToVerify] = useState<HabboUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [guestMode, setGuestMode] = useState(isDevelopment);

  // Development auto-login disabled

  const generateVerificationCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const fetchHabboUser = async (username: string): Promise<HabboUser | null> => {
    try {
      const response = await fetch(`https://origins.habbo.es/api/public/users?name=${username}`);
      if (!response.ok) throw new Error('Usuario no encontrado');
      const data = await response.json();
      return data;
    } catch (error) {
      throw new Error('Error al buscar usuario en Habbo Origins');
    }
  };

  const handleLogin = async () => {
    if (!username.trim()) {
      setError("Por favor ingresa tu nombre de usuario");
      return;
    }

    setLoading(true);
    setError("");

    if (guestMode) {
      // Guest mode - no verification needed
      const guestUser: HabboUser = {
        uniqueId: `guest_${Date.now()}`,
        name: username,
        figureString: "lg-3023-1335.hd-180-1.ch-3030-64.hr-828-45.ca-1813-64.sh-295-64",
        motto: "Jugador invitado"
      };

      setTimeout(() => {
        onAuthSuccess(guestUser, 'offline');
        setLoading(false);
      }, 1000);
      return;
    }

    // Habbo Origins verification mode
    try {
      const user = await fetchHabboUser(username);
      if (!user) {
        throw new Error('Usuario no encontrado en Habbo Origins');
      }

      const code = generateVerificationCode();
      setVerificationCode(code);
      setUserToVerify(user);
      setShowVerification(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async () => {
    if (!userToVerify) return;

    setLoading(true);
    setError("");

    try {
      const updatedUser = await fetchHabboUser(userToVerify.name);
      if (!updatedUser) {
        throw new Error('Error al verificar usuario');
      }

      if (updatedUser.motto.includes(verificationCode)) {
        onAuthSuccess(updatedUser, 'online');
      } else {
        setError(`Código de verificación no encontrado en tu motto. Asegúrate de que tu motto contenga: ${verificationCode}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error en la verificación');
    } finally {
      setLoading(false);
    }
  };

  if (showVerification) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-black/80 border-2 border-cyan-400 text-cyan-100">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-cyan-400 mb-2">
              🔐 VERIFICACIÓN
            </CardTitle>
            <div className="flex flex-col items-center space-y-4">
              <img 
                src={`https://www.habbo.com/habbo-imaging/avatarimage?figure=${userToVerify?.figureString}&gender=M&direction=2&head_direction=2&action=gesture=nrm&headonly=1&size=l`}
                alt={`Avatar de ${userToVerify?.name}`}
                className="border-2 border-cyan-400 rounded"
              />
              <p className="text-cyan-300">Usuario: {userToVerify?.name}</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="bg-cyan-900/30 border-cyan-600">
              <AlertDescription className="text-cyan-200">
                <strong>Paso 1:</strong> Cambia tu motto en Habbo Origins a:
                <div className="mt-2 p-2 bg-black/50 rounded font-mono text-cyan-400">
                  {verificationCode}
                </div>
              </AlertDescription>
            </Alert>

            <Alert className="bg-cyan-900/30 border-cyan-600">
              <AlertDescription className="text-cyan-200">
                <strong>Paso 2:</strong> Haz clic en "Verificar" cuando hayas actualizado tu motto.
              </AlertDescription>
            </Alert>

            {error && (
              <Alert className="bg-red-900/30 border-red-600">
                <AlertDescription className="text-red-200">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex space-x-2">
              <Button 
                onClick={handleVerification} 
                disabled={loading}
                className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-black font-bold"
              >
                {loading ? "Verificando..." : "🔍 Verificar"}
              </Button>
              <Button 
                onClick={() => setShowVerification(false)}
                variant="outline"
                className="border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black"
              >
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div 
      className="w-full h-full flex items-center justify-center p-4 relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #4A90E2 0%, #2E86AB 50%, #A23B72 100%)',
        backgroundImage: `
          repeating-linear-gradient(
            0deg,
            transparent 0px,
            transparent 16px,
            rgba(255,255,255,0.1) 16px,
            rgba(255,255,255,0.1) 32px
          ),
          repeating-linear-gradient(
            90deg,
            transparent 0px,
            transparent 16px,
            rgba(255,255,255,0.05) 16px,
            rgba(255,255,255,0.05) 32px
          )
        `,
        imageRendering: 'pixelated'
      }}
    >
      {/* Pixel art ocean waves */}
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
        {/* Wave pattern */}
        <div className="absolute top-0 w-full h-8"
             style={{
               background: `
                 repeating-linear-gradient(
                   90deg,
                   #FFFFFF 0px, #FFFFFF 4px,
                   transparent 4px, transparent 8px,
                   #FFFFFF 8px, #FFFFFF 12px,
                   transparent 12px, transparent 16px
                 )
               `,
               opacity: 0.3,
               imageRendering: 'pixelated'
             }}>
        </div>
      </div>

      {/* Pixel art floating islands */}
      <div className="absolute top-16 left-16" 
           style={{
             width: '80px',
             height: '48px',
             background: '#228B22',
             clipPath: 'polygon(20% 100%, 0% 60%, 10% 40%, 30% 20%, 70% 20%, 90% 40%, 100% 60%, 80% 100%)',
             imageRendering: 'pixelated'
           }}>
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-4 h-6 bg-green-800" 
             style={{ imageRendering: 'pixelated' }}></div>
      </div>

      <div className="absolute top-24 right-24" 
           style={{
             width: '96px',
             height: '56px',
             background: '#32CD32',
             clipPath: 'polygon(15% 100%, 0% 50%, 15% 30%, 85% 30%, 100% 50%, 85% 100%)',
             imageRendering: 'pixelated'
           }}>
        <div className="absolute top-0 left-1/3 w-3 h-5 bg-green-700" style={{ imageRendering: 'pixelated' }}></div>
        <div className="absolute top-0 right-1/3 w-3 h-4 bg-green-700" style={{ imageRendering: 'pixelated' }}></div>
      </div>

      <Card className="w-full max-w-md text-amber-900 shadow-2xl relative z-10"
            style={{
              background: '#F4E4BC',
              border: '4px solid #8B4513',
              borderRadius: '0px',
              imageRendering: 'pixelated',
              boxShadow: '8px 8px 0px #654321'
            }}>
        <CardHeader className="text-center">
          <div className="relative mb-6 text-center">
            <img 
              src="/assets/titulo del juego.png"
              alt="LA ISLA - Título del juego"
              className="max-h-20 object-contain mx-auto"
              style={{ imageRendering: 'pixelated' }}
            />
            {isDevelopment && (
              <div className="absolute top-0 right-0 bg-red-600 text-white px-2 py-1 text-xs font-bold rounded">
                [DEV]
              </div>
            )}
          </div>
          <p className="text-xl text-amber-800 mb-2 font-semibold">
            {guestMode ? (isDevelopment ? "Modo Desarrollo" : "Jugar como Invitado") : "Conecta con tu cuenta de Habbo Origins"}
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Mode selection */}
          <div className="flex space-x-2 mb-4">
            <Button
              onClick={() => setGuestMode(false)}
              className={`flex-1 py-2 text-sm font-bold ${!guestMode ? 'text-white' : 'text-amber-900'}`}
              style={{
                background: !guestMode ? '#8B4513' : '#F4E4BC',
                border: '2px solid #8B4513',
                borderRadius: '0px',
                imageRendering: 'pixelated',
                fontFamily: 'monospace',
                textShadow: !guestMode ? '1px 1px 0px #000000' : 'none',
                boxShadow: !guestMode ? '0px 3px 0px #654321' : 'inset 0px 2px 0px #CCCCCC'
              }}
            >
              HABBO ORIGINS
            </Button>
            <Button
              onClick={() => setGuestMode(true)}
              className={`flex-1 py-2 text-sm font-bold ${guestMode ? 'text-white' : 'text-amber-900'}`}
              style={{
                background: guestMode ? '#8B4513' : '#F4E4BC',
                border: '2px solid #8B4513',
                borderRadius: '0px',
                imageRendering: 'pixelated',
                fontFamily: 'monospace',
                textShadow: guestMode ? '1px 1px 0px #000000' : 'none',
                boxShadow: guestMode ? '0px 3px 0px #654321' : 'inset 0px 2px 0px #CCCCCC'
              }}
            >
              INVITADO
            </Button>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="username" className="text-amber-800 text-lg font-semibold" style={{ fontFamily: 'monospace' }}>
                {guestMode ? "NOMBRE DE USUARIO" : "USUARIO DE HABBO ORIGINS"}
              </Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="text-amber-900 h-12 text-lg font-bold"
                style={{
                  background: '#FFFFFF',
                  border: '3px solid #8B4513',
                  borderRadius: '0px',
                  imageRendering: 'pixelated',
                  fontFamily: 'monospace',
                  boxShadow: 'inset 2px 2px 0px #CCCCCC'
                }}
                placeholder={guestMode ? "Escribe tu nombre" : "Tu usuario de Habbo Origins"}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
              />
              {guestMode && (
                <p className="text-xs text-amber-700 mt-2" style={{ fontFamily: 'monospace' }}>
                  MODO INVITADO: NO SE REQUIERE VERIFICACIÓN
                </p>
              )}
            </div>
          </div>

          {error && (
            <Alert className="bg-red-100 border-red-600 border-2">
              <AlertDescription className="text-red-800 font-semibold">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <Button 
            onClick={handleLogin} 
            disabled={loading}
            className="w-full py-3 text-lg font-bold text-white"
            style={{
              background: loading ? '#666666' : '#FF6600',
              border: '3px solid #CC4400',
              borderRadius: '0px',
              imageRendering: 'pixelated',
              fontFamily: 'monospace',
              textShadow: '1px 1px 0px #000000',
              boxShadow: loading ? 'none' : '0px 4px 0px #CC4400',
              transform: loading ? 'translateY(2px)' : 'none'
            }}
          >
            {loading ? "CARGANDO..." : guestMode ? "🎮 JUGAR COMO INVITADO" : "🔐 INICIAR SESIÓN"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}