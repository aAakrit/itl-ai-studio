/* eslint-disable prettier/prettier */
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSalesmen } from "@/hooks/useAdminBilling";

const NONE = "none";

/**
 * Which salesman (a user marked as staff) a subscription or cash payment is credited to —
 * the same list the pricing page's checkout offers.
 */
export function SalesmanSelect({
  value,
  onChange,
  label = "Salesman",
}: {
  value: number | null;
  onChange: (id: number | null) => void;
  label?: string;
}) {
  const { data } = useSalesmen(true);
  const list = data ?? [];
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Select value={value ? String(value) : NONE} onValueChange={(v) => onChange(v === NONE ? null : Number(v))}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>No salesman</SelectItem>
          {list.map((s) => (
            <SelectItem key={s.id} value={String(s.id)}>
              {s.name}
            </SelectItem>
          ))}
          {/* a salesman who is no longer in the list (e.g. later changed) still shows by id */}
          {value && !list.some((s) => s.id === value) && <SelectItem value={String(value)}>Salesman #{value}</SelectItem>}
        </SelectContent>
      </Select>
    </div>
  );
}
