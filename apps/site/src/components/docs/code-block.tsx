import { Check, CodeXml, Copy, Terminal } from "lucide-react";
import { type ComponentPropsWithoutRef, isValidElement, useEffect, useRef, useState } from "react";

export function CodeBlock({ children, className }: ComponentPropsWithoutRef<"pre">) {
  const pre = useRef<HTMLPreElement>(null);
  const [label, setLabel] = useState("Copy");
  const language = isValidElement<{ className?: string }>(children)
    ? children.props.className?.match(/language-([\w-]+)/)?.[1]
    : undefined;
  const Icon = language === "bash" ? Terminal : CodeXml;
  useEffect(() => {
    if (label === "Copy") return;
    const timer = setTimeout(() => setLabel("Copy"), 2000);
    return () => clearTimeout(timer);
  }, [label]);

  async function copy() {
    if (!pre.current) return;
    try {
      await navigator.clipboard.writeText(pre.current.textContent);
      setLabel("Copied");
    } catch {
      setLabel("Copy failed");
    }
  }

  return (
    <div className="snippet">
      <div className="snippet-bar">
        <Icon size={17} aria-hidden="true" />
        {language === "bash" ? "Terminal" : (language?.toUpperCase() ?? "Code")}
        <button type="button" onClick={copy} aria-live="polite">
          {label === "Copied" ? <Check size={15} /> : <Copy size={15} />}
          {label}
        </button>
      </div>
      <pre ref={pre} className={className}>
        {children}
      </pre>
    </div>
  );
}
