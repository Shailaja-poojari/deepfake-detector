import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  trendUp?: boolean;
  color?: "default" | "primary" | "success" | "warning" | "danger";
}

export function StatsCard({ title, value, icon, trend, trendUp, color = "default" }: StatsCardProps) {
  const colorStyles = {
    default: "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700",
    primary: "bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800",
    success: "bg-green-50 dark:bg-green-900/20 border-green-100 dark:border-green-800",
    warning: "bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800",
    danger: "bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800",
  };

  return (
    <div className={cn(
      "p-6 rounded-xl border shadow-sm transition-all duration-300 hover:shadow-md", 
      colorStyles[color]
    )}>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <h3 className="text-3xl font-bold mt-2 font-mono tracking-tight">{value}</h3>
          
          {trend && (
            <div className="flex items-center mt-2 gap-1.5">
              <span className={cn(
                "text-xs font-semibold px-1.5 py-0.5 rounded", 
                trendUp 
                  ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" 
                  : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
              )}>
                {trendUp ? "↑" : "↓"} {trend}
              </span>
              <span className="text-xs text-muted-foreground">vs last month</span>
            </div>
          )}
        </div>
        <div className={cn(
          "p-3 rounded-lg",
          color === "default" ? "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300" :
          color === "primary" ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300" :
          color === "success" ? "bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-300" :
          color === "warning" ? "bg-amber-100 dark:bg-amber-900 text-amber-600 dark:text-amber-300" :
          "bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300"
        )}>
          {icon}
        </div>
      </div>
    </div>
  );
}
