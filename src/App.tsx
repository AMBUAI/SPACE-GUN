import { useCallback, useEffect, useState } from 'react';
import { CharacterCreator } from './components/CharacterCreator';
import { CinematicMontage } from './components/CinematicMontage';
import { GameCanvas } from './components/GameCanvas';
import { ISROTrainingArena } from './components/ISROTrainingArena';
import { ISROTrainingMontage } from './components/ISROTrainingMontage';
import { MainDashboard } from './components/dashboard/MainDashboard';
import {
  loadGameSettings,
  loadPlayerIdentity,
  loadTrainingCompleted,
  saveGameSettings,
  savePlayerIdentity,
  saveTrainingCompleted,
} from './services/identityStorage';
import { soundEngine } from './services/soundEffects';
import { GameScreen, GameSettings, PlayerIdentity } from './types/game';

export default function App() {
  const [identity, setIdentity] = useState<PlayerIdentity | null>(() => loadPlayerIdentity());
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [trainingCompleted, setTrainingCompleted] = useState<boolean>(() =>
    loadTrainingCompleted()
  );
  const [screen, setScreen] = useState<GameScreen>('DASHBOARD');
  const [runKey, setRunKey] = useState<number>(1);

  useEffect(() => {
    soundEngine.configure(settings);
  }, [settings]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    saveGameSettings(next);
    setSettings(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      saveGameSettings(next);
      return next;
    });
  }, []);

  const handlePlayFromDashboard = useCallback(() => {
    soundEngine.ensureAmbience();
    setRunKey((k) => k + 1);
    if (!identity) {
      setScreen('REGISTRATION');
    } else if (!trainingCompleted) {
      setScreen('INTRO_MONTAGE');
    } else {
      setScreen('PLAYING');
    }
  }, [identity, trainingCompleted]);

  const handleIdentityComplete = useCallback(
    (savedIdentity: PlayerIdentity, playIntro: boolean) => {
      savePlayerIdentity(savedIdentity);
      setIdentity(savedIdentity);
      setRunKey((k) => k + 1);
      if (playIntro) {
        setScreen('INTRO_MONTAGE');
      } else {
        saveTrainingCompleted(true);
        setTrainingCompleted(true);
        setScreen('PLAYING');
      }
    },
    []
  );

  const handleStartTrainingTutorial = useCallback(() => {
    setScreen('TRAINING_TUTORIAL');
  }, []);

  const handleTrainingComplete = useCallback(() => {
    saveTrainingCompleted(true);
    setTrainingCompleted(true);
    setScreen('DEPARTURE_MONTAGE');
  }, []);

  const handleDepartureComplete = useCallback(() => {
    setRunKey((k) => k + 1);
    setScreen('PLAYING');
  }, []);

  const handleSkipIntroToGameplay = useCallback(() => {
    saveTrainingCompleted(true);
    setTrainingCompleted(true);
    setRunKey((k) => k + 1);
    setScreen('PLAYING');
  }, []);

  const handleDeathToDashboard = useCallback(() => {
    setScreen('DASHBOARD');
  }, []);

  const handleReturnToDashboard = useCallback(() => {
    setScreen('DASHBOARD');
  }, []);

  const handleEditIdentity = useCallback(() => {
    setScreen('REGISTRATION');
  }, []);

  const handleReplayIntro = useCallback(() => {
    setScreen('INTRO_MONTAGE');
  }, []);

  if (screen === 'DASHBOARD') {
    return (
      <MainDashboard
        settings={settings}
        onPlay={handlePlayFromDashboard}
        onUpdateSettings={handleUpdateSettings}
      />
    );
  }

  if (screen === 'REGISTRATION' || !identity) {
    return (
      <CharacterCreator
        existingIdentity={identity}
        onComplete={handleIdentityComplete}
        onBack={() => setScreen('DASHBOARD')}
      />
    );
  }

  if (screen === 'INTRO_MONTAGE') {
    return (
      <ISROTrainingMontage
        identity={identity}
        onStartTraining={handleStartTrainingTutorial}
        onSkipToGameplay={handleSkipIntroToGameplay}
      />
    );
  }

  if (screen === 'TRAINING_TUTORIAL') {
    return (
      <ISROTrainingArena
        identity={identity}
        settings={settings}
        onToggleSound={handleToggleSound}
        onComplete={handleTrainingComplete}
      />
    );
  }

  if (screen === 'DEPARTURE_MONTAGE') {
    return (
      <CinematicMontage
        kind="TRAINING_DEPARTURE"
        identity={identity}
        onComplete={handleDepartureComplete}
      />
    );
  }

  return (
    <GameCanvas
      key={runKey}
      identity={identity}
      settings={settings}
      onToggleSound={handleToggleSound}
      onEditIdentity={handleEditIdentity}
      onReplayIntro={handleReplayIntro}
      onDeathToDashboard={handleDeathToDashboard}
      onReturnToDashboard={handleReturnToDashboard}
    />
  );
}
