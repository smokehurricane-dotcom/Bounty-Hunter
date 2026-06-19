import { useState } from "react";
import { Github, Copy, Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface RepoLinkProps {
  url: string;
  variant?: "inline" | "icon";
}

export function RepoLink({ url, variant = "inline" }: RepoLinkProps) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const open = () => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        {variant === "icon" ? (
          <Button
            size="sm"
            variant="outline"
            className="rounded-sm border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground h-10 w-10 p-0"
            title="View Code"
          >
            <Github className="h-4 w-4" />
          </Button>
        ) : (
          <button className="flex items-center gap-2 text-primary font-bold hover:underline font-mono text-sm ml-auto">
            <Github className="h-4 w-4" />
            View Code
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        className="w-auto max-w-sm p-3 rounded-sm border-2 border-border shadow-[6px_6px_0_0_hsl(0,0%,15%)] bg-card"
        align="end"
      >
        <p className="font-mono text-[10px] uppercase text-muted-foreground mb-2">Code Reference</p>
        <p className="font-mono text-xs break-all text-foreground mb-3 leading-relaxed">{url}</p>
        <div className="flex gap-2">
          <Button
            size="sm"
            className="flex-1 rounded-sm font-bold text-xs h-8"
            onClick={copy}
          >
            {copied ? (
              <><Check className="h-3.5 w-3.5 mr-1.5" /> Copied</>
            ) : (
              <><Copy className="h-3.5 w-3.5 mr-1.5" /> Copy URL</>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-sm border-2 font-bold text-xs h-8"
            onClick={open}
          >
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Open
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
