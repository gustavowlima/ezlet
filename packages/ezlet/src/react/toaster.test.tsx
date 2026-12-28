import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { createToastStore, resetToastCounterForTests, toastStore } from "../core/store";
import { clearToastTimersForTests, toast } from "../core/toast";
import { Toaster } from "./toaster";

describe("Toaster", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    clearToastTimersForTests();
    toastStore.clear();
    resetToastCounterForTests();
    document.body.innerHTML = "";
  });

  afterEach(() => {
    cleanup();
    clearToastTimersForTests();
    toastStore.clear();
    jest.useRealTimers();
  });

  test("renders visible toasts through a document.body portal", () => {
    render(<Toaster />);

    act(() => {
      toast.success("Saved", { description: "Everything is synced" });
    });
    act(() => {
      jest.advanceTimersByTime(350);
    });

    expect(screen.getByText("Saved")).toBeTruthy();
    expect(screen.getByText("Everything is synced")).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(document.body.querySelector(".ezlet-toaster")).toBeTruthy();
    expect(document.body.querySelector("[data-ezlet-toaster]")).toBeTruthy();
    expect(document.body.querySelector("[data-ezlet-viewport]")).toBeTruthy();
    expect(document.body.querySelector("[data-ezlet-toast]")).toBeTruthy();
  });

  test("uses alert role for errors", () => {
    render(<Toaster />);

    act(() => {
      toast.error("Failed");
    });

    expect(screen.getByRole("alert").textContent).toContain("Failed");
  });

  test("dismisses a toast from the dismiss button", () => {
    render(<Toaster />);

    act(() => {
      toast("Dismiss me");
    });

    act(() => {
      fireEvent.focus(screen.getByRole("status"));
    });

    fireEvent.click(screen.getByRole("button", { name: "Dismiss toast" }));

    expect(toastStore.getSnapshot()[0]?.status).toBe("dismissed");

    act(() => {
      jest.advanceTimersByTime(220);
    });

    expect(toastStore.getSnapshot()).toEqual([]);
    expect(screen.queryByText("Dismiss me")).toBeNull();
  });

  test("limits visible toasts and collapses stacked content", () => {
    render(<Toaster visibleToasts={2} />);

    act(() => {
      toast("One");
      toast("Two");
      toast("Three");
    });

    expect(screen.getByText("Three")).toBeTruthy();
    expect(screen.queryByText("Two")).toBeNull();
    expect(screen.queryByText("One")).toBeNull();
    expect(document.body.querySelectorAll(".ezlet-stack-item")).toHaveLength(2);
    expect(document.body.querySelector("[data-stack-index='0'][data-front='true']")).toBeTruthy();
  });

  test("shows stacked content when expanded", () => {
    render(<Toaster expand visibleToasts={2} />);

    act(() => {
      toast("One");
      toast("Two");
      toast("Three");
    });

    expect(screen.getByText("Three")).toBeTruthy();
    expect(screen.getByText("Two")).toBeTruthy();
    expect(screen.queryByText("One")).toBeNull();
  });

  test("pauses timers on hover and resumes on leave", () => {
    render(<Toaster />);

    act(() => {
      toast("Hover", { duration: 1000 });
    });

    const toaster = document.body.querySelector(".ezlet-toaster");
    expect(toaster).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(400);
      fireEvent.mouseEnter(toaster as Element);
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByText("Hover")).toBeTruthy();

    act(() => {
      fireEvent.mouseLeave(toaster as Element);
      jest.advanceTimersByTime(600);
    });

    expect(toastStore.getSnapshot()[0]?.status).toBe("dismissed");

    act(() => {
      jest.advanceTimersByTime(220);
    });

    expect(screen.queryByText("Hover")).toBeNull();
  });

  test("renders custom toast content", () => {
    render(<Toaster />);

    act(() => {
      toast.custom((item) => <strong>Custom {item.id}</strong>);
    });

    expect(screen.getByText(/Custom/)).toBeTruthy();
  });

  test("renders updated ReactNode descriptions without changing variant", () => {
    render(<Toaster />);

    let id: string | number | undefined;
    act(() => {
      id = toast.loading("Uploading", { description: "Preparing file" });
    });
    act(() => {
      jest.advanceTimersByTime(350);
    });

    expect(screen.getByText("Preparing file")).toBeTruthy();

    act(() => {
      if (id !== undefined) {
        toast.update(id, {
          title: "Uploading",
          description: <div data-testid="progress-bar">45%</div>,
        });
      }
    });

    expect(screen.getByTestId("progress-bar").textContent).toBe("45%");
  });

  test("supports renderToast override", () => {
    render(<Toaster renderToast={(item) => <div role="status">Override {item.title}</div>} />);

    act(() => {
      toast.success("Saved");
    });

    expect(screen.getByText("Override Saved")).toBeTruthy();
  });

  test("supports icon overrides", () => {
    render(<Toaster icons={{ success: <span data-testid="success-icon">ok</span> }} />);

    act(() => {
      toast.success("Saved");
    });

    expect(screen.getByTestId("success-icon")).toBeTruthy();
  });

  test("dismisses focused toast with Escape", () => {
    render(<Toaster />);

    act(() => {
      toast("Keyboard");
    });

    const toastElement = screen.getByRole("status");
    act(() => {
      toastElement.focus();
    });
    fireEvent.keyDown(toastElement, { key: "Escape" });

    expect(toastStore.getSnapshot()[0]?.status).toBe("dismissed");

    act(() => {
      jest.advanceTimersByTime(220);
    });

    expect(screen.queryByText("Keyboard")).toBeNull();
  });

  const toaster = () => document.body.querySelector(".ezlet-toaster") as HTMLElement;
  const statuses = () => toastStore.getSnapshot().map((item) => item.status);
  const advance = (ms: number) => act(() => void jest.advanceTimersByTime(ms));

  test("applies duration before sibling effects and leaves other stores independent", () => {
    function Notify() {
      useEffect(() => {
        toast("Early");
      }, []);
      return null;
    }
    render(
      <>
        <Notify />
        <Toaster duration={9000} />
      </>,
    );
    expect(toastStore.getSnapshot()[0]?.duration).toBe(9000);
    const store = createToastStore();
    expect(store.add({ title: "Local" }).duration).toBe(4000);
    const { id } = store.add({ variant: "loading", duration: Infinity });
    expect(store.update({ id, variant: "success" })?.duration).toBe(4000);
  });

  test("holds timers when mounted in a hidden tab", () => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    try {
      render(<Toaster />);
      act(() => void toast("Background", { duration: 500 }));
      advance(1000);
      expect(statuses()).toEqual(["visible"]);
    } finally {
      Reflect.deleteProperty(document, "visibilityState");
    }
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    advance(500);
    expect(statuses()).toEqual(["dismissed"]);
  });

  test("reveals a zero count inside the chosen portal", () => {
    const target = document.createElement("section");
    document.body.append(target);
    render(<Toaster portalTarget={target} />);
    act(() => void toast("Remaining", { description: 0 }));
    advance(400);
    expect(target.querySelector(".ezlet-description")?.textContent).toBe("0");
  });

  test("applies the Toaster duration to toasts without their own", () => {
    render(<Toaster duration={500} />);
    act(() => void toast("Default"));
    act(() => void toast("Own", { duration: 5000 }));

    advance(800);

    expect(toastStore.getSnapshot().map((item) => item.title)).toEqual(["Own"]);
  });

  test("does not stay expanded after the hovered last toast is dismissed", () => {
    render(<Toaster />);
    act(() => void toast("First"));
    fireEvent.mouseEnter(toaster());
    fireEvent.click(screen.getByRole("button", { name: "Dismiss toast" }));
    advance(1000);

    act(() => void toast("Second", { duration: 1000 }));

    expect(toaster().dataset.expanded).toBe("false");
    advance(1000);
    expect(statuses()).toEqual(["dismissed"]);
  });

  test("holds toasts that arrive while the list is hovered", () => {
    render(<Toaster />);
    act(() => void toast("First", { duration: 1000 }));
    fireEvent.mouseEnter(toaster());
    act(() => void toast("Second", { duration: 1000 }));

    advance(5000);
    expect(statuses()).toEqual(["visible", "visible"]);

    fireEvent.mouseLeave(toaster());
    advance(1000);
    expect(statuses()).toEqual(["dismissed", "dismissed"]);
  });

  test("keyboard focus holds the timer until it leaves", () => {
    render(<Toaster />);
    act(() => void toast("Focus", { duration: 1000 }));
    act(() => screen.getByRole("status").focus());
    advance(5000);
    expect(statuses()).toEqual(["visible"]);

    act(() => screen.getByRole("status").blur());
    advance(1000);
    expect(statuses()).toEqual(["dismissed"]);
  });

  test("only expands when there is something to reveal, and keeps actions reachable", () => {
    render(<Toaster />);
    act(() => void toast("Plain"));
    advance(400);
    expect(screen.getByRole("status").dataset.expanded).toBe("false");

    act(() => void toast.remove());
    act(() => {
      toast("Deleted", { duration: 0, action: { label: "Undo", onClick() {} } });
    });
    advance(10_000);
    expect(screen.getByRole("button", { name: "Undo" })).toBeTruthy();
  });

  test("a persistent toast folds after peeking and reopens on update", () => {
    render(<Toaster />);
    let id: string | number = 0;
    act(() => {
      id = toast.loading("Saving", { description: "Uploading" });
    });
    advance(400);
    expect(screen.getByRole("status").dataset.expanded).toBe("true");
    advance(3000);
    expect(screen.getByRole("status").dataset.expanded).toBe("false");

    act(() => void toast.update(id, { variant: "success", description: "Ready" }));
    expect(screen.getByRole("status").dataset.expanded).toBe("true");
  });

  test("applies classNames.toast to a single element", () => {
    render(<Toaster classNames={{ toast: "my-toast" }} />);
    act(() => void toast("One"));
    expect(document.body.querySelectorAll(".my-toast")).toHaveLength(1);
  });

  test("unmounting while the tab is hidden does not freeze later toasts", () => {
    const { unmount } = render(<Toaster />);
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    Reflect.deleteProperty(document, "visibilityState");
    unmount();

    toast("Later", { duration: 500 });
    jest.advanceTimersByTime(500);
    expect(statuses()).toEqual(["dismissed"]);
  });
});
