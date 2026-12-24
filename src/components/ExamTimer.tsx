"use client";

import { useEffect, useState, useRef } from "react";
import { Clock, AlertTriangle } from "lucide-react";

interface ExamTimerProps {
  initialSeconds: number;
  onTimeout?: () => void;
}

export default function ExamTimer({ initialSeconds, onTimeout }: ExamTimerProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(initialSeconds);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    setSecondsRemaining(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (secondsRemaining <= 0) {
      if (onTimeoutRef.current) onTimeoutRef.current();
      return;
    }

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (onTimeoutRef.current) onTimeoutRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsRemaining]);

  const hours = Math.floor(secondsRemaining / 3600);
  const minutes = Math.floor((secondsRemaining % 3600) / 60);
  const seconds = secondsRemaining % 60;

  const formattedTime = [
    hours > 0 ? String(hours).padStart(2, "0") : null,
    String(minutes).padStart(2, "0"),
    String(seconds).padStart(2, "0"),
  ]
    .filter(Boolean)
    .join(":");

  const isLowTime = secondsRemaining < 300 && secondsRemaining > 0; // Less than 5 mins
  const isExpired = secondsRemaining === 0;

  return (
    <div
      className={`inline-flex items-center px-3.5 py-1.5 rounded-md border text-sm font-medium transition-colors ${
        isExpired
          ? "bg-[#8C1D2F]/10 border-[#8C1D2F]/30 text-[#8C1D2F]"
          : isLowTime
          ? "bg-[#B45309]/10 border-[#B45309]/30 text-[#B45309] animate-pulse"
          : "bg-[#F5F1EA] border-[#E8E3DA] text-[#18221D]"
      }`}
      aria-live="polite"
    >
      {isLowTime || isExpired ? (
        <AlertTriangle className="w-4 h-4 mr-2" />
      ) : (
        <Clock className="w-4 h-4 mr-2 text-[#75837B]" />
      )}
      <span className="text-xs uppercase tracking-wider text-[#75837B] mr-2">
        Remaining
      </span>
      <span className="font-mono text-base font-semibold tabular-nums tracking-wide">
        {formattedTime}
      </span>
    </div>
  );
}
