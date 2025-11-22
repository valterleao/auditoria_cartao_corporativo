import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: {
    value: number;
    trend: "up" | "down";
  };
  icon?: ReactNode;
  variant?: "default" | "alert" | "success" | "warning";
}

export function MetricCard({ title, value, change, icon, variant = "default" }: MetricCardProps) {
  const variantStyles = {
    default: "border-border",
    alert: "border-l-4 border-l-destructive",
    success: "border-l-4 border-l-success",
    warning: "border-l-4 border-l-warning",
  };

  return (
    <Card className={cn("transition-shadow hover:shadow-md", variantStyles[variant])}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="mt-2 text-3xl font-bold font-display text-foreground">{value}</p>
            {change && (
              <div className="mt-2 flex items-center gap-1">
                {change.trend === "up" ? (
                  <TrendingUp className="h-4 w-4 text-success" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-destructive" />
                )}
                <span
                  className={cn(
                    "text-sm font-medium",
                    change.trend === "up" ? "text-success" : "text-destructive"
                  )}
                >
                  {Math.abs(change.value)}%
                </span>
              </div>
            )}
          </div>
          {icon && (
            <div className="rounded-lg bg-muted p-3 text-muted-foreground">
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
