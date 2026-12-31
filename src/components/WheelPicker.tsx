import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';

interface WheelPickerProps {
  /** Option labels in order. Keep the list to a few hundred items at most. */
  options: string[];
  /** Selected option index. */
  value: number;
  onChange: (index: number) => void;
  ariaLabel: string;
  /** Odd number of visible rows; the middle row is the selection band. */
  visibleCount?: number;
  itemHeight?: number;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Vertical scroll-wheel picker (drum roller). Native momentum scrolling plus
 * CSS scroll-snap centers each row in the glass selection band. Works with
 * touch flicks, mouse wheel, trackpad and keyboard arrows.
 */
export function WheelPicker({
  options,
  value,
  onChange,
  ariaLabel,
  visibleCount = 5,
  itemHeight = 44,
}: WheelPickerProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const rafRef = useRef<number | null>(null);
  const valueRef = useRef(value);
  /** Value the wheel is already positioned on. The value effect skips it, so
   *  mounting never starts a scroll before the sheet is on screen. */
  const positionedValueRef = useRef(value);
  const programmaticUntilRef = useRef(0);
  /** True while the value change came from the user's own scroll, so the
   *  value effect must not start a competing programmatic scroll. */
  const fromScrollRef = useRef(false);

  valueRef.current = value;

  const height = visibleCount * itemHeight;
  const pad = ((visibleCount - 1) / 2) * itemHeight;

  // Jump to the selected row when the wheel mounts or its options change (unit switch).
  // Child effects run before the parent sheet calls showModal(), so the first
  // jump lands on a hidden element. Repeat it next frame once the dialog is on
  // screen: an instant jump, never a smooth spin up from 0.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    programmaticUntilRef.current = Infinity;
    scroller.scrollTop = valueRef.current * itemHeight;
    let settleFrame = 0;
    const frame = window.requestAnimationFrame(() => {
      scroller.scrollTop = valueRef.current * itemHeight;
      settleFrame = window.requestAnimationFrame(() => {
        programmaticUntilRef.current = 0;
      });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(settleFrame);
    };
  }, [options, itemHeight]);

  // Move the wheel when the selection changes from keyboard or a row tap.
  // Scroll-driven changes are skipped: native momentum and snap own the motion.
  useEffect(() => {
    if (positionedValueRef.current === value) return;
    positionedValueRef.current = value;
    if (fromScrollRef.current) {
      fromScrollRef.current = false;
      return;
    }
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const target = value * itemHeight;
    const distance = Math.abs(scroller.scrollTop - target);
    if (distance < 1) return;
    if (prefersReducedMotion()) {
      scroller.scrollTop = target;
      return;
    }
    programmaticUntilRef.current = performance.now() + Math.min(900, 320 + distance * 0.06);
    scroller.scrollTo({ top: target, behavior: 'smooth' });
  }, [value, itemHeight]);

  // A touch, click, wheel gesture or the end of a scroll cancels the guard.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const release = () => {
      programmaticUntilRef.current = 0;
    };
    const events = ['pointerdown', 'touchstart', 'wheel', 'scrollend'] as const;
    events.forEach((name) => scroller.addEventListener(name, release, { passive: true }));
    return () => {
      events.forEach((name) => scroller.removeEventListener(name, release));
    };
  }, []);

  useEffect(
    () => () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  function handleScroll() {
    if (performance.now() < programmaticUntilRef.current) return;
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const max = options.length - 1;
      const index = Math.max(0, Math.min(max, Math.round(scroller.scrollTop / itemHeight)));
      if (index !== valueRef.current) {
        valueRef.current = index;
        fromScrollRef.current = true;
        onChange(index);
      }
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: number;
    switch (event.key) {
      case 'ArrowUp':
        next = value - 1;
        break;
      case 'ArrowDown':
        next = value + 1;
        break;
      case 'PageUp':
        next = value - 10;
        break;
      case 'PageDown':
        next = value + 10;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = options.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const clamped = Math.max(0, Math.min(options.length - 1, next));
    if (clamped !== value) onChange(clamped);
  }

  const style = {
    height,
    '--wheel-item-h': `${itemHeight}px`,
  } as CSSProperties;

  return (
    <div className="wheel" style={style}>
      <div className="wheel-band" aria-hidden="true" />
      <div
        ref={scrollerRef}
        className="wheel-scroller"
        role="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={`${listId}-option-${value}`}
        tabIndex={0}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        style={{ paddingTop: pad, paddingBottom: pad }}
      >
        {options.map((label, index) => (
          <div
            key={index}
            id={`${listId}-option-${index}`}
            role="option"
            aria-selected={index === value}
            className={`wheel-item${index === value ? ' is-active' : ''}`}
            onClick={() => {
              if (index !== value) onChange(index);
            }}
          >
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
