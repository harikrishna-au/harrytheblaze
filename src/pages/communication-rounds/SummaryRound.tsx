import { AiReport } from "@/study/AiReport";
import React, { useState, useEffect } from "react";
import { RoundLayout } from "./components/RoundLayout";
import { Button } from "@/components/ui/button";
import { useGame } from "./GameContext";
import { useNavigate } from "react-router-dom";
import { CommunicationBackendService } from "@/communication/service/CommunicationService";
import { useRecordOnFinish } from "@/hooks/useActivityResults";

const service = new CommunicationBackendService();

// The round's own scores are all zero except the written section, so the AI
// dimension scores are the only meaningful outcome. Their scale is set by the
// backend, so it is kept as a plain figure rather than a percentage.
function aiAverage(analysis: any): number | null {
  const scores = [
    analysis?.fluency_score,
    analysis?.grammar_score,
    analysis?.vocabulary_score,
    analysis?.pronunciation_score,
  ].filter((s): s is number => typeof s === "number");
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

export function SummaryRound() {
  const { gameHistory, resetGame, resultPath } = useGame();
  const navigate = useNavigate();
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(true);

  useEffect(() => {
    analyzeGame();
  }, []);

  // Recorded once the analysis settles either way, so a failed analysis still
  // counts as an attempt instead of vanishing.
  useRecordOnFinish(resultPath, !isAnalyzing && gameHistory.length > 0, () => ({
    score: aiAverage(analysisResult),
    total: aiAverage(analysisResult) === null ? null : 100,
    label: "avg score",
  }));

  const analyzeGame = async () => {
    try {
      const result = await service.analyzeGame(gameHistory);
      setAnalysisResult(result);
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReturnToDashboard = () => {
    resetGame();
    navigate("/today");
  };

  if (isAnalyzing) {
    return (
      <RoundLayout
        title="Analyzing Performance"
        description="Please wait while we analyze your responses"
        showNavigation={false}
      >
        <div className="flex flex-col items-center justify-center py-12 space-y-4">
          <p className="text-neutral-600">
            Analyzing your vocabulary, grammar, and fluency with AI...
          </p>
        </div>
      </RoundLayout>
    );
  }

  if (!analysisResult) {
    return (
      <RoundLayout
        title="Assessment Complete"
        description="Unable to generate analysis"
        showNavigation={false}
      >
        <div className="text-center space-y-4">
          <p className="text-red-500">Could not generate detailed analysis.</p>
          <Button onClick={handleReturnToDashboard} className="bg-neutral-900">
            Back to Home
          </Button>
        </div>
      </RoundLayout>
    );
  }

  const parts = [
    { label: "Fluency", score: analysisResult.fluency_score },
    { label: "Grammar", score: analysisResult.grammar_score },
    { label: "Vocabulary", score: analysisResult.vocabulary_score },
    { label: "Pronunciation", score: analysisResult.pronunciation_score },
  ].filter((p) => typeof p.score === "number");

  return (
    <AiReport
      title="Communication round"
      score={aiAverage(analysisResult)}
      max={100}
      summary={analysisResult.overall_feedback}
      parts={parts}
      strengths={analysisResult.strengths}
      improvements={analysisResult.improvements}
      details={analysisResult.section_feedback?.map((x: { section: string; feedback: string }) => ({
        title: x.section,
        text: x.feedback,
      }))}
      again="Take the round again"
      onAgain={resetGame}
    />
  );
}
