import { Badge } from "@/components/ui/badge";
import type { Direction } from "@/lib/analysis/view-model";

export function DirectionBadge({ direction }: { direction: Direction }) {
  return direction === "opposite" ? (
    <Badge variant="outline">반대편 수혜</Badge>
  ) : (
    <Badge variant="secondary">직접 수혜</Badge>
  );
}
