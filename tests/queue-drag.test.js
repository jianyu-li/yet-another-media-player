import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

const g = /** @type {any} */ (globalThis);
if (!g.window) {
  g.window = globalThis;
}

const { QueueDragMixin, getFixedContainingBlockOffset } = await import("../src/yamp-queue-drag.js");

/**
 * Parses inline `cssText` declarations into a lowercase property map.
 * @param {string} cssText
 * @returns {Record<string, string>}
 */
function parseStyleDeclarations(cssText) {
  /** @type {Record<string, string>} */
  const map = {};
  for (const part of String(cssText || "").split(";")) {
    const colonIdx = part.indexOf(":");
    if (colonIdx === -1) continue;
    const key = part.slice(0, colonIdx).trim().toLowerCase();
    const value = part.slice(colonIdx + 1).trim();
    if (key) {
      map[key] = value;
    }
  }
  return map;
}

/**
 * Creates a lightweight mock DOM element with inline `style` tracking.
 * @param {string} [tagName]
 */
function createMockElement(tagName = "div") {
  /** @type {Record<string, any>} */
  const styleTarget = { cssText: "" };
  /** @type {any[]} */
  const children = [];
  /** @type {Set<string>} */
  const classNames = new Set();

  const el = /** @type {any} */ ({
    tagName: tagName.toUpperCase(),
    className: "",
    innerHTML: "",
    dataset: {},
    parentNode: null,
    parentElement: null,
    children,
    classList: {
      add(/** @type {string} */ cls) {
        classNames.add(cls);
      },
      contains(/** @type {string} */ cls) {
        return classNames.has(cls);
      },
    },
    style: new Proxy(styleTarget, {
      set(target, prop, value) {
        if (prop === "cssText") {
          target.cssText = String(value);
          Object.assign(target, parseStyleDeclarations(target.cssText));
          return true;
        }
        return Reflect.set(target, prop, value);
      },
    }),
    appendChild(/** @type {any} */ child) {
      child.parentNode = el;
      child.parentElement = el;
      children.push(child);
      return child;
    },
    remove() {
      if (el.parentNode && Array.isArray(el.parentNode.children)) {
        const idx = el.parentNode.children.indexOf(el);
        if (idx !== -1) el.parentNode.children.splice(idx, 1);
      }
      el.parentNode = null;
      el.parentElement = null;
    },
    querySelector() {
      return createMockElement("div");
    },
    cloneNode() {
      const clone = createMockElement(tagName);
      clone.innerHTML = el.innerHTML;
      return clone;
    },
    getBoundingClientRect() {
      return { top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0 };
    },
  });
  return el;
}

describe("QueueDragMixin and fixed containing block offset", () => {
  /** @type {any} */
  let origDocument;
  /** @type {any} */
  let origGetComputedStyle;
  /** @type {any} */
  let origRequestAnimationFrame;
  /** @type {any} */
  let origCancelAnimationFrame;
  /** @type {Map<string, Set<Function>>} */
  let windowListeners;
  /** @type {any} */
  let origAddEventListener;
  /** @type {any} */
  let origRemoveEventListener;

  beforeEach(() => {
    origDocument = g.document;
    origGetComputedStyle = g.window.getComputedStyle;
    origRequestAnimationFrame = g.requestAnimationFrame;
    origCancelAnimationFrame = g.cancelAnimationFrame;
    origAddEventListener = g.window.addEventListener;
    origRemoveEventListener = g.window.removeEventListener;

    windowListeners = new Map();
    g.window.addEventListener = (/** @type {string} */ type, /** @type {Function} */ fn) => {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type)?.add(fn);
    };
    g.window.removeEventListener = (/** @type {string} */ type, /** @type {Function} */ fn) => {
      windowListeners.get(type)?.delete(fn);
    };
    g.window.getComputedStyle = () => ({ overflowY: "visible" });
    g.requestAnimationFrame = () => 1;
    g.cancelAnimationFrame = () => {};
  });

  afterEach(() => {
    g.document = origDocument;
    g.window.getComputedStyle = origGetComputedStyle;
    g.requestAnimationFrame = origRequestAnimationFrame;
    g.cancelAnimationFrame = origCancelAnimationFrame;
    g.window.addEventListener = origAddEventListener;
    g.window.removeEventListener = origRemoveEventListener;
  });

  /**
   * Emits a mock event to registered window listeners.
   * @param {string} type
   * @param {Record<string, any>} evt
   */
  function dispatchWindowListener(type, evt) {
    const fns = Array.from(windowListeners.get(type) || []);
    for (const fn of fns) {
      fn({
        stopPropagation() {},
        preventDefault() {},
        ...evt,
      });
    }
  }

  describe("getFixedContainingBlockOffset", () => {
    it("returns { x: 0, y: 0 } when root is null or undefined", () => {
      assert.deepEqual(getFixedContainingBlockOffset(null), { x: 0, y: 0 });
      assert.deepEqual(getFixedContainingBlockOffset(undefined), { x: 0, y: 0 });
    });

    it("returns { x: 0, y: 0 } when fixed probe rect is at viewport origin", () => {
      g.document = {
        createElement: (/** @type {string} */ tag) => createMockElement(tag),
      };
      const root = createMockElement("div");
      assert.deepEqual(getFixedContainingBlockOffset(root), { x: 0, y: 0 });
      assert.equal(root.children.length, 0);
    });

    it("returns containing-block offset and always removes the probe even on error", () => {
      let shouldThrow = false;
      g.document = {
        querySelector: () => null,
        createElement: (/** @type {string} */ tag) => {
          const el = createMockElement(tag);
          el.getBoundingClientRect = () => {
            if (shouldThrow) {
              throw new Error("rect failed");
            }
            return { left: 20, top: 70, right: 20, bottom: 70, width: 0, height: 0 };
          };
          return el;
        },
      };

      const root = createMockElement("div");
      assert.deepEqual(getFixedContainingBlockOffset(root), { x: 20, y: 70 });
      assert.equal(root.children.length, 0);

      shouldThrow = true;
      assert.throws(() => getFixedContainingBlockOffset(root), /rect failed/);
      assert.equal(root.children.length, 0);
    });
  });

  describe("_onQueueDragStart dropzone & floating clone positioning", () => {
    /**
     * Builds a mock QueueDragMixin host instance and runs a pointer drag sequence.
     * @param {{
     *   fixedOffset: { x: number; y: number };
     *   hostRect: { top: number; left: number; width: number; height: number };
     *   itemRect: { top: number; left: number; width: number; height: number };
     *   isDualPaneSecondary: boolean;
     * }} params
     */
    function startMockDrag({ fixedOffset, hostRect, itemRect, isDualPaneSecondary }) {
      const appendedElements = /** @type {any[]} */ ([]);
      g.document = {
        querySelector: () => null,
        createElement: (/** @type {string} */ tag) => {
          const el = createMockElement(tag);
          el.getBoundingClientRect = () => {
            if (el.className === "queue-play-next-dropzone") {
              const top = parseFloat(el.style.top || "0") + fixedOffset.y;
              const left = parseFloat(el.style.left || "0") + fixedOffset.x;
              const width = parseFloat(el.style.width || "0");
              const height = parseFloat(el.style.height || "0");
              return { top, left, width, height, bottom: top + height, right: left + width };
            }
            return {
              left: fixedOffset.x,
              top: fixedOffset.y,
              right: fixedOffset.x,
              bottom: fixedOffset.y,
              width: 0,
              height: 0,
            };
          };
          return el;
        },
      };

      const itemEl = createMockElement("div");
      itemEl.getBoundingClientRect = () => itemRect;

      const wrapper = /** @type {any} */ ({
        dataset: { queueIdx: "1" },
        firstElementChild: itemEl,
        style: {},
        getBoundingClientRect: () => itemRect,
      });
      itemEl.parentElement = wrapper;

      const dragHandle = /** @type {any} */ ({
        closest: (/** @type {string} */ sel) => {
          if (sel === ".queue-drag-handle") return dragHandle;
          if (sel === ".queue-drag-wrapper") return wrapper;
          return null;
        },
      });

      const sortableContainer = /** @type {any} */ ({
        classList: { contains: () => false },
        style: { setProperty() {} },
        parentElement: null,
        querySelectorAll: (/** @type {string} */ sel) => {
          if (sel === ".queue-drag-wrapper") return [wrapper];
          if (sel === ".queue-drag-wrapper > *:first-child") return [itemEl];
          return [];
        },
      });

      const renderRoot = /** @type {any} */ ({
        querySelector: (/** @type {string} */ sel) =>
          sel === ".queue-sortable-container" ? sortableContainer : null,
        appendChild: (/** @type {any} */ node) => {
          node.parentNode = renderRoot;
          appendedElements.push(node);
          return node;
        },
      });

      class BaseHost {
        constructor() {
          this.config = { queue_controls_style: "drag_handle" };
          this._isDualPaneSecondary = isDualPaneSecondary;
          this.renderRoot = renderRoot;
        }
        getBoundingClientRect() {
          return hostRect;
        }
        requestUpdate() {}
        _onQueueItemMoved() {}
      }

      const DragHost = QueueDragMixin(BaseHost);
      const host = /** @type {any} */ (new DragHost());

      const startX = itemRect.left + itemRect.width - 20;
      const startY = itemRect.top + 20;
      host._onQueueDragStart(
        /** @type {any} */ ({
          target: dragHandle,
          clientX: startX,
          clientY: startY,
          pointerType: "mouse",
          stopPropagation() {},
          preventDefault() {},
        })
      );

      // Exceed 5px mouse movement threshold to enter active drag
      dispatchWindowListener("pointermove", { clientX: startX, clientY: startY - 12 });

      const dropZoneEl = appendedElements.find(
        (el) => el.parentNode === renderRoot && el.className === "queue-play-next-dropzone"
      );
      const floatingClone = appendedElements.find(
        (el) => el.parentNode === renderRoot && el.classList.contains("queue-drag-clone")
      );

      const finishDrag = () => {
        dispatchWindowListener("pointerup", {});
        if (host._dragClickCaptureTimeout) {
          clearTimeout(host._dragClickCaptureTimeout);
          host._dragClickCaptureTimeout = null;
        }
        if (host._dragClickCaptureFn) {
          g.window.removeEventListener("click", host._dragClickCaptureFn, true);
          host._dragClickCaptureFn = null;
        }
      };

      return { host, dropZoneEl, floatingClone, startX, startY, finishDrag };
    }

    it("subtracts containing-block offset for dropzone and floating clone in side-by-side dual pane", () => {
      const { dropZoneEl, floatingClone, startX, startY, finishDrag } = startMockDrag({
        fixedOffset: { x: 20, y: 70 },
        hostRect: { top: 70, left: 520, width: 500, height: 500 },
        itemRect: { top: 260, left: 534, width: 472, height: 56 },
        isDualPaneSecondary: true,
      });

      assert.ok(dropZoneEl);
      assert.equal(dropZoneEl.style.top, "0px");
      assert.equal(dropZoneEl.style.left, "500px");
      assert.equal(dropZoneEl.style.width, "500px");
      assert.equal(dropZoneEl.style["border-radius"], "0");
      assert.equal(
        dropZoneEl.style["border-start-end-radius"],
        "var(--ha-card-border-radius, var(--border-radius, 16px))"
      );

      assert.ok(floatingClone);
      assert.equal(floatingClone.style.left, "514px");
      assert.equal(floatingClone.style.top, "190px");

      // Move pointer further and verify fixed offset compensation remains applied
      dispatchWindowListener("pointermove", { clientX: startX - 10, clientY: startY - 150 });
      assert.equal(floatingClone.style.left, "504px");
      assert.equal(floatingClone.style.top, "40px");

      finishDrag();
    });

    it("uses square dropzone corners when dual pane secondary is stacked vertically below primary", () => {
      const { dropZoneEl, finishDrag } = startMockDrag({
        fixedOffset: { x: 20, y: 70 },
        hostRect: { top: 470, left: 20, width: 500, height: 400 },
        itemRect: { top: 560, left: 34, width: 472, height: 56 },
        isDualPaneSecondary: true,
      });

      assert.ok(dropZoneEl);
      assert.equal(dropZoneEl.style.top, "400px");
      assert.equal(dropZoneEl.style.left, "0px");
      assert.equal(dropZoneEl.style["border-radius"], "0");
      assert.equal(dropZoneEl.style["border-start-end-radius"], undefined);

      finishDrag();
    });

    it("preserves single-pane top rounded corners and raw hostRect coordinates when offset is zero", () => {
      const { dropZoneEl, floatingClone, finishDrag } = startMockDrag({
        fixedOffset: { x: 0, y: 0 },
        hostRect: { top: 80, left: 24, width: 460, height: 500 },
        itemRect: { top: 220, left: 36, width: 436, height: 56 },
        isDualPaneSecondary: false,
      });

      assert.ok(dropZoneEl);
      assert.equal(dropZoneEl.style.top, "80px");
      assert.equal(dropZoneEl.style.left, "24px");
      assert.equal(dropZoneEl.style.width, "460px");
      assert.equal(
        dropZoneEl.style["border-radius"],
        "var(--border-radius, 16px) var(--border-radius, 16px) 0 0"
      );

      assert.ok(floatingClone);
      assert.equal(floatingClone.style.left, "36px");
      assert.equal(floatingClone.style.top, "220px");

      finishDrag();
    });
  });
});
