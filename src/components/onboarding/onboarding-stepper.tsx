import { Check } from "lucide-react";

import { onboardingSteps } from "@/components/onboarding/onboarding-steps";
import { cn } from "@/lib/utils";

export function OnboardingStepper({
  currentStep,
  completedSteps
}: {
  currentStep: number;
  completedSteps: number[];
}) {
  return (
    <ol className="grid gap-2 lg:grid-cols-7">
      {onboardingSteps.map((step) => {
        const completed = completedSteps.includes(step.number);
        const active = currentStep === step.number;
        return (
          <li
            key={step.number}
            className={cn(
              "rounded-2xl border p-3 text-sm",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground"
            )}
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs",
                  active ? "border-primary-foreground" : "border-border"
                )}
              >
                {completed ? <Check className="h-3.5 w-3.5" /> : step.number}
              </span>
              <span className="font-medium leading-5">{step.title}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
