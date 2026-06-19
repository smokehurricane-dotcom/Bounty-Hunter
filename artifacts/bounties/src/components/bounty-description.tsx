interface BountyDescriptionProps {
  text: string;
}

export function BountyDescription({ text }: BountyDescriptionProps) {
  const segments: { type: "prose" | "code"; content: string }[] = [];

  const lines = text.split("\n");
  let current: { type: "prose" | "code"; lines: string[] } | null = null;

  for (const line of lines) {
    const isCodeLine = line.startsWith("  ") || line.startsWith("\t");
    const type: "prose" | "code" = isCodeLine ? "code" : "prose";

    if (!current || current.type !== type) {
      if (current) {
        segments.push({ type: current.type, content: current.lines.join("\n").trim() });
      }
      current = { type, lines: [line] };
    } else {
      current.lines.push(line);
    }
  }
  if (current) {
    segments.push({ type: current.type, content: current.lines.join("\n").trim() });
  }

  return (
    <div className="space-y-4">
      {segments.map((seg, i) =>
        seg.type === "code" ? (
          <pre
            key={i}
            className="bg-zinc-900 border border-zinc-700 rounded-sm p-4 text-sm font-mono text-green-300 overflow-x-auto whitespace-pre leading-relaxed"
          >
            {seg.content}
          </pre>
        ) : (
          <p key={i} className="text-lg leading-relaxed text-foreground/90 whitespace-pre-wrap">
            {seg.content}
          </p>
        )
      )}
    </div>
  );
}
