import { IconAccessible, IconBolt, IconPalette, IconRipple } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { Toaster, toast } from "ezlet";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleCheck,
  CircleX,
  Copy,
  Info,
  Loader,
  Terminal,
} from "lucide-react";
import { useEffect, useState } from "react";

const INSTALL = "bun add ezlet";
const demo = { id: "home-preview", duration: Infinity, dismissible: false };
const examples = [
  {
    variant: "success",
    icon: CircleCheck,
    title: "Changes saved",
    description: "Your project is up to date.",
  },
  {
    variant: "error",
    icon: CircleX,
    title: "Upload failed",
    description: "Check your connection and try again.",
  },
  { variant: "info", icon: Info, title: "New comment", description: "Maya left feedback on your design." },
  { variant: "loading", icon: Loader, title: "Uploading files" },
] as const;

const features = [
  {
    icon: IconRipple,
    title: "Spring motion",
    desc: "A compact pill expands to reveal details, then folds back into place.",
  },
  { icon: IconBolt, title: "Zero config", desc: "Mount <Toaster /> and call toast(). Styles come built in." },
  {
    icon: IconPalette,
    title: "Fully themeable",
    desc: "Set colors, corners and shadows with CSS variables.",
  },
  {
    icon: IconAccessible,
    title: "Accessible",
    desc: "Live regions, keyboard dismissal and reduced motion support.",
  },
];

function Preview() {
  const [scene, setScene] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    toast.success(examples[0].title, demo);
    return () => {
      toast.remove(demo.id);
    };
  }, []);
  return (
    <section ref={setScene} className="landscape" aria-label="Interactive toast preview">
      <div className="live">
        <span /> Live preview
      </div>
      {scene && <Toaster portalTarget={scene} className="home-preview" theme="dark" />}
      <fieldset className="variants" aria-label="Try a toast">
        {examples.map(({ variant, icon: Icon, title, ...details }, i) => (
          <button
            type="button"
            key={variant}
            aria-pressed={active === i}
            onClick={() => {
              setActive(i);
              toast(title, { ...demo, ...details, variant });
            }}
          >
            <Icon size={16} aria-hidden="true" />
            {variant}
          </button>
        ))}
      </fieldset>
    </section>
  );
}

export function Home() {
  const [copy, setCopy] = useState("idle");
  useEffect(() => {
    if (copy === "idle") return;
    const timer = setTimeout(() => setCopy("idle"), 2200);
    return () => clearTimeout(timer);
  }, [copy]);
  return (
    <div className="landing">
      <div className="hero">
        <section>
          <h1>
            Toast in
            <br />
            <em>motion.</em>
          </h1>
          <p className="intro">
            React notifications inspired by the Dynamic Island. A compact pill that morphs into a card with a
            natural spring.
          </p>
          <div className="actions">
            <Link to="/docs" viewTransition>
              Get started <ArrowRight size={17} />
            </Link>
            <button
              type="button"
              aria-label="Copy install command"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(INSTALL);
                  setCopy("copied");
                } catch {
                  setCopy("failed");
                }
              }}
            >
              <Terminal size={16} />
              <code>{INSTALL}</code>
              {copy === "copied" ? <Check size={16} /> : <Copy size={15} />}
            </button>
            <span role="status">
              {copy === "failed"
                ? "Copy failed. Select the command to copy it manually."
                : copy === "copied"
                  ? "Copied!"
                  : ""}
            </span>
          </div>
        </section>
        <Preview />
      </div>
      <section className="features" aria-label="Features">
        {features.map(({ icon: Icon, title, desc }) => (
          <div key={title}>
            <Icon aria-hidden="true" size={25} stroke={1.65} />
            <h2>{title}</h2>
            <p>{desc}</p>
          </div>
        ))}
      </section>
      <footer>
        Open source under MIT
        <Link to="/play" viewTransition>
          Open playground <ArrowUpRight size={15} />
        </Link>
      </footer>
    </div>
  );
}
