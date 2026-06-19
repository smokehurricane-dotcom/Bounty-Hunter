export interface FitResult {
  score: number;
  isRedFlagged: boolean;
  redReasons: string[];
  greenMatches: string[];
}

const GREEN_GROUPS: Record<string, string[]> = {
  "Bug Fix": ["fix", "bug", "debug", "crash", "error", "memory leak", "broken", "not working", "exception", "race condition"],
  "TypeScript/JS": ["typescript", "javascript", "ts", "js", "node", "nodejs", "express", "fastapi", "react", "vite", "next"],
  "Python": ["python", "py", "fastapi", "django", "flask", "pandas", "numpy"],
  "Scraping/Automation": ["scraper", "scraping", "selenium", "playwright", "crawler", "crawling", "extract data", "automation", "webhook", "cron", "puppeteer"],
  "AI/RAG": ["rag", "langchain", "langgraph", "embeddings", "embedding", "chatbot", "llm", "openai", "anthropic", "gpt", "claude", "chat with pdf", "vector", "pinecone"],
  "Data": ["pandas", "csv", "data pipeline", "etl", "api integration", "database", "sql", "postgres", "drizzle"],
  "Web3": ["web3", "wallet", "ethereum", "crypto", "discord bot", "nft", "solana"],
};

const RED_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: "No repo / vague task", pattern: /looking for (a |an |)developer|suche entwickler|find me a dev/i },
  { label: "Whole app/MVP scope", pattern: /build (my|the|a) (whole |entire |full |complete )?(app|startup|mvp|product|platform|saas)/i },
  { label: "Language: Rust / Go / C++", pattern: /\b(rust|golang|\bgo\b|c\+\+|cpp)\b/i },
  { label: "Language: Solidity-heavy", pattern: /\bsolidity\b/i },
  { label: "Language: Mobile (Swift/Kotlin)", pattern: /\b(swift|kotlin|ios|android|react native|flutter)\b/i },
  { label: "Language: Unity / ML from scratch", pattern: /\b(unity|train (ml|machine learning|ai) model from scratch)\b/i },
  { label: "Clone private repo (malware risk)", pattern: /(clone|run) (my |our )?(private|secret) repo/i },
  { label: "Volatile token payment", pattern: /paid? in (token|coin|crypto|nft)|only (token|coin) reward/i },
];

const SCOPE_SIGNALS: RegExp[] = [
  /\b1 (file|bug|function|method|endpoint|route)\b/i,
  /single (file|bug|function|method)/i,
  /one (file|bug|issue)\b/i,
  /\d+ lines?\b/i,
  /\bline \d+/i,
  /patch|hotfix|quick fix/i,
];

export function scoreBounty(bounty: {
  title: string;
  description: string;
  category: string;
  repoUrl?: string | null;
}): FitResult {
  const text = [bounty.title, bounty.description, bounty.category].join(" ").toLowerCase();

  const greenMatches: string[] = [];
  let score = 0;

  for (const [group, keywords] of Object.entries(GREEN_GROUPS)) {
    const matched = keywords.filter((kw) => text.includes(kw.toLowerCase()));
    if (matched.length > 0) {
      score += Math.min(matched.length, 3);
      greenMatches.push(group);
    }
  }

  if (bounty.repoUrl) {
    score += 2;
  }

  const hasScope = SCOPE_SIGNALS.some((re) => re.test(text));
  if (hasScope) score += 2;

  const redReasons: string[] = [];
  for (const { label, pattern } of RED_PATTERNS) {
    if (pattern.test(text)) {
      redReasons.push(label);
    }
  }

  if (!bounty.repoUrl) {
    redReasons.push("No repo / code linked");
  }

  const isRedFlagged = redReasons.length > 0;
  if (isRedFlagged) score = Math.max(score - 3, 0);

  return { score, isRedFlagged, redReasons, greenMatches };
}

export function scoreLabel(score: number): "hot" | "good" | "ok" | "low" {
  if (score >= 7) return "hot";
  if (score >= 4) return "good";
  if (score >= 2) return "ok";
  return "low";
}
