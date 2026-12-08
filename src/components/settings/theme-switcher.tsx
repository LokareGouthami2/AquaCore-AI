"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { setThemeAction } from "@/app/actions/set-theme";
import { THEMES, type Theme } from "@/lib/theme-types";
import { Check, Sun, Moon, Waves } from "lucide-react";

const OPTIONS: { value: Theme; label: string; description: string; icon: typeof Sun; swatch: string }[] = [
  { value: "light", label: "Light", description: "Default, high-contrast white surfaces.", icon: Sun, swatch: "linear-gradient(135deg, #ffffff 50%, #f3f4f6 50%)" },
  { value: "dark", label: "Dark", description: "Easier on the eyes in low light.", icon: Moon, swatch: "linear-gradient(135deg, #1c2530 50%, #10151c 50%)" },
  { value: "blue", label: "Blue", description: "A deeper ocean-blue accent on a cool ground.", icon: Waves, swatch: "linear-gradient(135deg, #dbe7f5 50%, #1d4d8f 50%)" },
];

export function ThemeSwitcher({ current }: { current: Theme }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(theme: Theme) {
    startTransition(async () => {
      await setThemeAction(theme);
      // theme is stamped server-side on <html> in the root layout, so refresh to re-render it
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Theme</CardTitle>
        <CardDescription>Applies immediately, on this device.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = current === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={pending}
                onClick={() => choose(opt.value)}
                className={cn(
                  "flex flex-col gap-2 rounded-xl border p-3 text-left transition-colors disabled:opacity-60",
                  active ? "border-primary ring-2 ring-ring" : "border-border hover:bg-muted/50",
                )}
              >
                <div className="h-12 w-full rounded-lg border border-border" style={{ background: opt.swatch }} />
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Icon className="size-3.5" />
                    {opt.label}
                  </span>
                  {active && <Check className="size-4 text-primary" />}
                </div>
                <p className="text-xs text-muted-foreground">{opt.description}</p>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export { THEMES };
