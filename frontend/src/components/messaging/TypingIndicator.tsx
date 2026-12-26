// ==========================================
// COMPONENT PROPS
// ==========================================

interface TypingIndicatorProps {
  visible: boolean;
}

// ==========================================
// TYPING INDICATOR
// ==========================================

export default function TypingIndicator({ visible }: TypingIndicatorProps) {
  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {visible && (
        <div className="flex items-center gap-3">
          {/* ANIMATED TYPING BUBBLE */}

          <div
            aria-hidden="true"
            className="
              inline-flex shrink-0
              items-center justify-center gap-1.5
              rounded-2xl rounded-bl-md
              border border-slate-200
              bg-white px-4 py-3.5 shadow-sm
            "
          >
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                style={{
                  animationDelay: `${delay}ms`,
                }}
                className="
                  size-2 rounded-full
                  bg-indigo-400
                  motion-safe:animate-bounce
                "
              />
            ))}
          </div>

          {/* TYPING LABEL */}

          <span className="select-none text-xs font-medium italic text-slate-500">
            Typing...
          </span>
        </div>
      )}
    </div>
  );
}
