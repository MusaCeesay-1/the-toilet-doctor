export function requestUrl(
  base: string,
  area: string,
  details: string,
  timing = "",
) {
  const url = new URL(base);
  if (!area.trim() && !details.trim() && !timing) return url.href;
  const intro =
    url.searchParams.get("text") || "Hello, I need help with plumbing.";
  url.searchParams.set(
    "text",
    [
      intro,
      area.trim() && "Area: " + area.trim(),
      details.trim(),
      timing && "Preferred timing: " + timing,
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return url.href;
}
