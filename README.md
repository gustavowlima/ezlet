# Ezlet

Dynamic Island-style toast library for React, powered by Bun and Motion.

## Usage

```tsx
import { Toaster, toast } from "ezlet";

export function App() {
  return (
    <>
      <button onClick={() => toast.success("Saved")}>Show toast</button>
      <Toaster position="top-center" theme="system" />
    </>
  );
}
```

Base styles are injected automatically. If a strict CSP blocks inline styles, import the stylesheet
instead with `import "ezlet/styles.css"`.

Customize with `--ezlet-*` CSS variables or the `classNames` slots.

Promise lifecycle keeps the same toast id, so the island morphs from loading to final state:

```ts
await toast.promise(saveProfile(), {
  messages: {
    loading: "Saving profile",
    success: "Profile saved",
    error: "Save failed",
  },
});
```

Custom content keeps the default shell, timing, stacking, and dismiss behavior:

```tsx
toast.custom((item) => (
  <div>
    <strong>Upload #{item.id}</strong>
    <span>Rendered with toast.custom.</span>
  </div>
));
```

## Development

```bash
bun install
bun test
bun run typecheck
bun run lint
bun run build
```

Run the website and playground (`apps/site`):

```bash
bun run dev
```
