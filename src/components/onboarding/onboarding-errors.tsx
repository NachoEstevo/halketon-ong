export function OnboardingNotice({
  title,
  body,
  tone = "info"
}: {
  title: string;
  body: string;
  tone?: "info" | "warning" | "success";
}) {
  const className =
    tone === "success"
      ? "border-success/30 bg-success/10 text-foreground"
      : tone === "warning"
        ? "border-warning/30 bg-warning/10 text-foreground"
        : "border-border bg-card text-foreground";

  return (
    <div className={`rounded-2xl border p-4 text-sm ${className}`}>
      <h2 className="font-medium">{title}</h2>
      <p className="mt-2 leading-6 text-muted-foreground">{body}</p>
    </div>
  );
}
