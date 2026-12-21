import { GameProvider, useGame } from "../communication-rounds/GameContext";
import { DeviceCheckRound } from "../communication-rounds/DeviceCheckRound";
import { ReadingAloudRound } from "../communication-rounds/ReadingAloudRound";
import { RepeatRound } from "../communication-rounds/RepeatRound";
import { FillBlankRound } from "../communication-rounds/FillBlankRound";
import { ErrorCorrectionRound } from "../communication-rounds/ErrorCorrectionRound";
import { SpeakingTopicRound } from "../communication-rounds/SpeakingTopicRound";
import { WrittenRound } from "../communication-rounds/WrittenRound";
import { SummaryRound } from "../communication-rounds/SummaryRound";
import PageWrapper from "@/components/PageWrapper";
import SEO from "@/components/SEO";
import Header from "@/components/Header";

const CAPGEMINI_PATH = "/game/communication-capgemini";

// Capgemini's spoken English (Versant / SVAR style) round as candidates report
// it: read aloud, listen and repeat, complete the sentence, fix the error,
// speak on a topic, then a short business-writing task. It reuses the
// Accenture round components and their question sections.
const ROUND_COMPONENTS = [
  DeviceCheckRound, // 0: Microphone test
  ReadingAloudRound, // 1: Section A. Read aloud
  RepeatRound, // 2: Section B. Listen & repeat
  FillBlankRound, // 3: Section C. Sentence completion
  ErrorCorrectionRound, // 4: Section D. Error correction
  SpeakingTopicRound, // 5: Section E. Extempore
  WrittenRound, // 6: Business email
  SummaryRound, // 7: Final analysis
];

function RoundRouterCapgemini() {
  const { currentRoundIndex } = useGame();
  const CurrentRound = ROUND_COMPONENTS[currentRoundIndex] ?? DeviceCheckRound;
  return <CurrentRound />;
}

export function CommunicationRoundsCapgemini() {
  return (
    <GameProvider totalRounds={ROUND_COMPONENTS.length} resultPath={CAPGEMINI_PATH}>
      <PageWrapper>
        <SEO title="Communication Assessment. Capgemini" />
        <Header />
        <RoundRouterCapgemini />
      </PageWrapper>
    </GameProvider>
  );
}
