import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  CaptureFormInput,
  ChatMessage,
  DiagnosticSession,
  UserSettings,
  VerificationRecord,
} from '../types/circuit';
import {
  createDemoSessionFromCapture,
  INITIAL_DEMO_SESSIONS,
  replyAsDrCircuitDemo,
} from '../data/mockDiagnosticService';
import { confirmRepairStep, inspectArduinoFirmware } from '../utils/diagnostics';

const SESSIONS_STORAGE_KEY = 'doctor-circuit-sessions-v1';
const SETTINGS_STORAGE_KEY = 'doctor-circuit-settings-v1';

const DEFAULT_SETTINGS: UserSettings = {
  assistantSpeechEnabled: true,
  voiceRate: 1.0,
  voiceInputLanguage: 'en-US',
  theme: 'light',
  defaultHardware: ['arduino-uno', 'breadboard', 'ldr-sensor', 'resistor'],
  reducedMotion: false,
  largeText: false,
  hasCompletedOnboarding: false,
};

interface AppContextValue {
  sessions: DiagnosticSession[];
  settings: UserSettings;
  getSessionById: (id: string) => DiagnosticSession | undefined;
  createSession: (input: CaptureFormInput) => DiagnosticSession;
  updateSessionFirmware: (sessionId: string, code: string) => void;
  confirmStep: (sessionId: string, stepIndex: number) => { completedAll: boolean };
  setCurrentRepairStep: (sessionId: string, stepIndex: number) => void;
  resetRepairProgress: (sessionId: string) => void;
  sendChatMessage: (sessionId: string, userText: string) => void;
  clearChat: (sessionId: string) => void;
  saveVerification: (sessionId: string, record: VerificationRecord) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  completeOnboarding: () => void;
  deleteSession: (sessionId: string) => void;
  speakText: (text: string) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialSessions(): DiagnosticSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return INITIAL_DEMO_SESSIONS;
    const parsed = JSON.parse(raw) as DiagnosticSession[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return INITIAL_DEMO_SESSIONS;
  } catch {
    return INITIAL_DEMO_SESSIONS;
  }
}

function loadInitialSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [sessions, setSessions] = useState<DiagnosticSession[]>(loadInitialSessions);
  const [settings, setSettings] = useState<UserSettings>(loadInitialSettings);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota issues for large uploaded data URLs
    }
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }, [settings]);

  // Apply theme & accessibility classes to document root
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.classList.toggle('dc-large-text', settings.largeText);
    root.classList.toggle('dc-reduced-motion', settings.reducedMotion);
  }, [settings.theme, settings.largeText, settings.reducedMotion]);

  const getSessionById = (id: string) => sessions.find((s) => s.id === id);

  const createSession = (input: CaptureFormInput): DiagnosticSession => {
    const newSession = createDemoSessionFromCapture(input);
    setSessions((prev) => [newSession, ...prev]);
    return newSession;
  };

  const updateSessionFirmware = (sessionId: string, code: string) => {
    const fwSummary = inspectArduinoFirmware(code);
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              firmwareCode: code,
              firmwareObservations: fwSummary.observations,
              updatedAt: new Date().toISOString(),
            }
          : s,
      ),
    );
  };

  const confirmStep = (sessionId: string, stepIndex: number) => {
    let completedAll = false;
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const result = confirmRepairStep(s.repairSteps, stepIndex);
        completedAll = result.completedAll;
        return {
          ...s,
          repairSteps: result.steps,
          currentRepairStepIndex: result.nextIndex,
          status: result.completedAll ? s.status : 'in_repair',
          updatedAt: new Date().toISOString(),
        };
      }),
    );
    return { completedAll };
  };

  const setCurrentRepairStep = (sessionId: string, stepIndex: number) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              currentRepairStepIndex: Math.max(0, Math.min(stepIndex, s.repairSteps.length - 1)),
            }
          : s,
      ),
    );
  };

  const resetRepairProgress = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              repairSteps: s.repairSteps.map((step) => ({
                ...step,
                completed: false,
                confirmedAt: undefined,
              })),
              currentRepairStepIndex: 0,
              updatedAt: new Date().toISOString(),
            }
          : s,
      ),
    );
  };

  const sendChatMessage = (sessionId: string, userText: string) => {
    const trimmed = userText.trim();
    if (!trimmed) return;
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const replyMsg = replyAsDrCircuitDemo(trimmed, target);

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              chatMessages: [...s.chatMessages, userMsg, replyMsg],
              updatedAt: new Date().toISOString(),
            }
          : s,
      ),
    );
  };

  const clearChat = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              chatMessages: [
                {
                  id: `msg-reset-${Date.now()}`,
                  sender: 'dr-circuit',
                  text: 'Conversation cleared. Ask about any numbered finding, wiring row, or firmware pin whenever you are ready.',
                  timestamp: new Date().toISOString(),
                  pose: 'idle',
                  isDemoResponse: true,
                },
              ],
            }
          : s,
      ),
    );
  };

  const saveVerification = (sessionId: string, record: VerificationRecord) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              verification: record,
              status:
                record.status === 'measurement_confirmed'
                  ? 'measurement_confirmed'
                  : record.status === 'visually_corrected'
                    ? 'visually_corrected'
                    : 'needs_review',
              updatedAt: new Date().toISOString(),
            }
          : s,
      ),
    );
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const completeOnboarding = () => {
    setSettings((prev) => ({ ...prev, hasCompletedOnboarding: true }));
  };

  const deleteSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakText = (text: string) => {
    if (!settings.assistantSpeechEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.voiceRate;
    utterance.lang = settings.voiceInputLanguage;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <AppContext.Provider
      value={{
        sessions,
        settings,
        getSessionById,
        createSession,
        updateSessionFirmware,
        confirmStep,
        setCurrentRepairStep,
        resetRepairProgress,
        sendChatMessage,
        clearChat,
        saveVerification,
        updateSettings,
        completeOnboarding,
        deleteSession,
        speakText,
        stopSpeaking,
        isSpeaking,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
