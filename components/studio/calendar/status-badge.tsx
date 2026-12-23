import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { statusLabel } from "./utils";

const TONE: Record<string, string> = {
  confirmed: "bg-secondary text-secondary-foreground",
  "checked-in": "bg-primary/15 text-primary",
  "in-service": "bg-primary text-primary-foreground",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/10 text-destructive",
  "no-show": "bg-destructive/10 text-destructive",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant="secondary" className={cn(TONE[status], className)}>
      {statusLabel(status)}
    </Badge>
  );
}
