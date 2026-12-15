/* eslint-disable prettier/prettier */
import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSalesmen } from "@/hooks/useAdminBilling";
import { cn } from "@/lib/utils";

export interface SalesmanChoice {
  salesmanId: number | null;
  /** "Direct sale (no salesman)" was chosen explicitly. */
  direct: boolean;
}

/** A salesman is mandatory: either a named one, or an explicit "direct sale". */
export const hasSalesmanChoice = (c: SalesmanChoice) => c.salesmanId != null || c.direct;

export const SALESMAN_REQUIRED_MESSAGE = "Select a salesman, or choose “Direct sale (no salesman)”.";

/**
 * Searchable salesman field for subscriptions (create and edit). Type part of a name to filter.
 * Required — nothing is pre-selected for a subscription that has none, so it can't be skipped by accident.
 */
export function SalesmanPicker({
  value,
  onChange,
  showError = false,
  label = "Salesman",
}: {
  value: SalesmanChoice;
  onChange: (next: SalesmanChoice) => void;
  /** Turn on once the admin tried to save without choosing. */
  showError?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const { data } = useSalesmen(true);
  const list = data ?? [];

  const chosen = hasSalesmanChoice(value);
  const selectedName = value.direct
    ? "Direct sale (no salesman)"
    : value.salesmanId != null
      ? (list.find((s) => s.id === value.salesmanId)?.name ?? `Salesman #${value.salesmanId}`)
      : null;

  const pick = (next: SalesmanChoice) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <div className="space-y-1.5">
      <Label>
        {label} <span className="text-destructive">*</span>
      </Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={showError && !chosen}
            className={cn(
              "w-full justify-between font-normal",
              !selectedName && "text-muted-foreground",
              showError && !chosen && "border-destructive",
            )}
          >
            <span className="truncate">{selectedName ?? "Search or select a salesman"}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search salesman by name…" />
            <CommandList className="max-h-60">
              <CommandEmpty>No salesman found.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="direct sale no salesman"
                  onSelect={() => pick({ salesmanId: null, direct: true })}
                >
                  <Check className={cn("mr-2 h-4 w-4", value.direct ? "opacity-100" : "opacity-0")} />
                  Direct sale (no salesman)
                </CommandItem>
                {list.map((s) => (
                  <CommandItem
                    key={s.id}
                    value={`${s.name} ${s.id}`}
                    onSelect={() => pick({ salesmanId: s.id, direct: false })}
                  >
                    <Check
                      className={cn("mr-2 h-4 w-4", value.salesmanId === s.id ? "opacity-100" : "opacity-0")}
                    />
                    {s.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {showError && !chosen && <p className="text-xs text-destructive">{SALESMAN_REQUIRED_MESSAGE}</p>}
    </div>
  );
}
