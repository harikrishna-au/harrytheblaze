import React, { createContext, useContext, useState, ReactNode } from "react";
import { SectionType } from "@/communication/data/types";

interface GameHistoryItem {
  question: string;
  answer: string;
  score: number;
  section: string;
}

interface GameContextType {
  // Game state
  gameHistory: GameHistoryItem[];
  currentRoundIndex: number;
  totalScore: number;

  // Actions
  addToHistory: (item: GameHistoryItem) => void;
  nextRound: () => void;
  previousRound: () => void;
  resetGame: () => void;
  setCurrentRound: (index: number) => void;

  // Pattern config: how many rounds this pattern has, and the activity key
  // its result is recorded under. Defaults keep the Accenture round as before.
  totalRounds: number;
  resultPath: string;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

const ROUNDS: SectionType[] = [
  "DEVICE_CHECK",
  "A", // Listening
  "B", // Conversation
  "C", // Reading
  "D", // Repeat
  "E", // Fill Blank
  "F", // Error Correction
  "G", // Monologue
  "WRITTEN",
  "SUMMARY",
];

export function GameProvider({
  children,
  totalRounds = ROUNDS.length,
  resultPath = "/game/communication",
}: {
  children: ReactNode;
  totalRounds?: number;
  resultPath?: string;
}) {
  const [gameHistory, setGameHistory] = useState<GameHistoryItem[]>([]);
  const [currentRoundIndex, setCurrentRoundIndex] = useState(0);
  const [totalScore, setTotalScore] = useState(0);

  const addToHistory = (item: GameHistoryItem) => {
    setGameHistory((prev) => [...prev, item]);
    setTotalScore((prev) => prev + item.score);
  };

  const nextRound = () => {
    if (currentRoundIndex < totalRounds - 1) {
      setCurrentRoundIndex((prev) => prev + 1);
    }
  };

  const previousRound = () => {
    if (currentRoundIndex > 0) {
      setCurrentRoundIndex((prev) => prev - 1);
    }
  };

  const resetGame = () => {
    setGameHistory([]);
    setCurrentRoundIndex(0);
    setTotalScore(0);
  };

  const setCurrentRound = (index: number) => {
    if (index >= 0 && index < totalRounds) {
      setCurrentRoundIndex(index);
    }
  };

  return (
    <GameContext.Provider
      value={{
        gameHistory,
        currentRoundIndex,
        totalScore,
        addToHistory,
        nextRound,
        previousRound,
        resetGame,
        setCurrentRound,
        totalRounds,
        resultPath,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGame must be used within GameProvider");
  }
  return context;
}

export { ROUNDS };
export type { GameHistoryItem };
