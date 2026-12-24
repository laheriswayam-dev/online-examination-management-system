"use client";

import { Bookmark, CheckCircle2, Circle } from "lucide-react";

interface QuestionPaletteProps {
  totalQuestions: number;
  currentIndex: number;
  answers: Record<string, string | null>;
  flaggedQuestionIds: Set<string>;
  questionIds: string[];
  onSelectQuestion: (index: number) => void;
}

export default function QuestionPalette({
  totalQuestions,
  currentIndex,
  answers,
  flaggedQuestionIds,
  questionIds,
  onSelectQuestion,
}: QuestionPaletteProps) {
  let answeredCount = 0;
  let flaggedCount = 0;

  questionIds.forEach((qId) => {
    const val = answers[qId];
    if (val && val.trim() !== "" && val !== "[]") answeredCount++;
    if (flaggedQuestionIds.has(qId)) flaggedCount++;
  });

  return (
    <div className="bg-[#FFFFFF] border border-[#E8E3DA] rounded-lg p-5 shadow-[0_1px_3px_rgba(24,34,29,0.04)]">
      <div className="flex items-center justify-between border-b border-[#E8E3DA] pb-3 mb-4">
        <h3 className="font-serif text-base font-semibold text-[#18221D]">
          Question Palette
        </h3>
        <span className="text-xs text-[#75837B] font-mono">
          {answeredCount}/{totalQuestions} Answered
        </span>
      </div>

      {/* Grid of Question buttons */}
      <div className="grid grid-cols-5 gap-2 mb-5">
        {questionIds.map((qId, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered =
            Boolean(answers[qId]) &&
            answers[qId]!.trim() !== "" &&
            answers[qId] !== "[]";
          const isFlagged = flaggedQuestionIds.has(qId);

          return (
            <button
              key={qId}
              type="button"
              onClick={() => onSelectQuestion(idx)}
              className={`h-10 rounded font-mono text-sm font-medium transition-all relative flex items-center justify-center ${
                isCurrent
                  ? "bg-[#163828] text-[#FFFFFF] shadow-sm ring-2 ring-[#163828] ring-offset-2 ring-offset-[#FBF9F5]"
                  : isAnswered
                  ? "bg-[#1B663E]/10 border border-[#1B663E]/30 text-[#1B663E] hover:bg-[#1B663E]/20"
                  : isFlagged
                  ? "bg-[#B45309]/10 border border-[#B45309]/40 text-[#B45309]"
                  : "bg-[#F5F1EA] border border-[#E8E3DA] text-[#48544E] hover:bg-[#EFE9DE]"
              }`}
              title={`Question ${idx + 1}${isFlagged ? " (Flagged)" : ""}${isAnswered ? " (Answered)" : ""}`}
            >
              {idx + 1}
              {isFlagged && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#B45309] rounded-full border border-white" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="border-t border-[#E8E3DA] pt-4 space-y-2 text-xs text-[#75837B]">
        <div className="flex items-center justify-between">
          <span className="flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1B663E] mr-1.5" />
            Answered
          </span>
          <span className="font-mono">{answeredCount}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center">
            <Bookmark className="w-3.5 h-3.5 text-[#B45309] mr-1.5" />
            Flagged for Review
          </span>
          <span className="font-mono">{flaggedCount}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center">
            <Circle className="w-3.5 h-3.5 text-[#75837B] mr-1.5" />
            Unanswered
          </span>
          <span className="font-mono">{totalQuestions - answeredCount}</span>
        </div>
      </div>

      {/* Keyboard navigation hints */}
      <div className="mt-4 pt-3 border-t border-[#E8E3DA]/60 text-[11px] text-[#75837B]/80 font-mono space-y-1">
        <p>Shortcuts: Alt+N (Next), Alt+P (Prev)</p>
        <p>Alt+F (Flag), Alt+S (Review Submit)</p>
      </div>
    </div>
  );
}
