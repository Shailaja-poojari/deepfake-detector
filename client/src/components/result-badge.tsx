import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle } from "lucide-react";

interface ResultBadgeProps {
  result: "Deepfake" | "Authentic";
  confidence: number;
  size?: "sm" | "md" | "lg";
}

export function ResultBadge({ result, confidence, size = "md" }: ResultBadgeProps) {
  const isFake = result === "Deepfake";
  
  const sizeClasses = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1.5 text-sm",
    lg: "px-4 py-2 text-base",
  };

  return (
    <div className={cn(
      "inline-flex items-center gap-2 rounded-full font-semibold border",
      isFake 
        ? "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800"
        : "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800",
      sizeClasses[size]
    )}>
      {isFake ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
      <span>{result}</span>
      <span className="opacity-75 font-mono">({Math.round(confidence)}%)</span>
    </div>
  );
}
