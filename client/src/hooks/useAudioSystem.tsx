import { useState, useEffect, useRef } from 'react';

export type AudioTrack = {
  id: string;
  name: string;
  url: string;
  loop: boolean;
};

const TIKI_TRACKS: AudioTrack[] = [
  {
    id: 'beach_waves',
    name: 'Ondas del Océano',
    url: '/sounds/beach-waves.mp3',
    loop: true
  },
  {
    id: 'tropical_paradise',
    name: 'Paraíso Tropical',
    url: '/sounds/tropical-paradise.mp3', 
    loop: true
  },
  {
    id: 'tiki_drums',
    name: 'Tambores Tiki',
    url: '/sounds/tiki-drums.mp3',
    loop: true
  }
];

export const useAudioSystem = () => {
  const [isEnabled, setIsEnabled] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<AudioTrack | null>(null);
  const [volume, setVolume] = useState(0.3);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load settings from localStorage
  useEffect(() => {
    const savedEnabled = localStorage.getItem('tiki-music-enabled');
    const savedVolume = localStorage.getItem('tiki-music-volume');
    const savedTrack = localStorage.getItem('tiki-music-track');

    if (savedEnabled !== null) {
      setIsEnabled(savedEnabled === 'true');
    }
    if (savedVolume !== null) {
      setVolume(parseFloat(savedVolume));
    }
    if (savedTrack !== null) {
      const track = TIKI_TRACKS.find(t => t.id === savedTrack);
      if (track) {
        setCurrentTrack(track);
      }
    }
  }, []);

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem('tiki-music-enabled', isEnabled.toString());
    localStorage.setItem('tiki-music-volume', volume.toString());
    if (currentTrack) {
      localStorage.setItem('tiki-music-track', currentTrack.id);
    }
  }, [isEnabled, volume, currentTrack]);

  // Handle audio playback
  useEffect(() => {
    if (!currentTrack || !isEnabled) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      return;
    }

    setIsLoading(true);
    
    // Create new audio element
    const audio = new Audio();
    audio.src = currentTrack.url;
    audio.loop = currentTrack.loop;
    audio.volume = volume;
    
    // Handle loading
    audio.addEventListener('canplay', () => {
      setIsLoading(false);
      audio.play().catch(console.warn); // Handle autoplay restrictions
    });

    audio.addEventListener('error', () => {
      setIsLoading(false);
      console.warn(`Failed to load audio: ${currentTrack.url}`);
      // Try to play a fallback sound effect instead
      playTikiFallback();
    });

    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, [currentTrack, isEnabled, volume]);

  const playTikiFallback = () => {
    // Create simple beach sound using Web Audio API as fallback
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create white noise for ocean waves effect
      const bufferSize = audioContext.sampleRate * 2;
      const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.1; // Low volume white noise
      }
      
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      
      const gainNode = audioContext.createGain();
      gainNode.gain.value = volume * 0.3; // Even lower for fallback
      
      source.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      source.start();
      
      // Store for cleanup
      audioRef.current = source as any;
    } catch (error) {
      console.warn('Web Audio API not supported');
    }
  };

  const toggleMusic = () => {
    setIsEnabled(!isEnabled);
  };

  const changeTrack = (trackId: string) => {
    const track = TIKI_TRACKS.find(t => t.id === trackId);
    if (track) {
      setCurrentTrack(track);
    }
  };

  const setMusicVolume = (newVolume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, newVolume));
    setVolume(clampedVolume);
    
    if (audioRef.current && 'volume' in audioRef.current) {
      audioRef.current.volume = clampedVolume;
    }
  };

  return {
    isEnabled,
    currentTrack,
    volume,
    isLoading,
    availableTracks: TIKI_TRACKS,
    toggleMusic,
    changeTrack,
    setVolume: setMusicVolume
  };
};