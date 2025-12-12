// src/components/CognitiveAvatar.tsx
import React, { useEffect } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";

interface CognitiveAvatarProps {
  size?: number;
  right?: number;
  top?: number;
}

/**
 * Floating parallax avatar. Pointer-events none so it never blocks clicks.
 */
const CognitiveAvatar: React.FC<CognitiveAvatarProps> = ({ size = 56, right = 32, top = 64 }) => {
  // motion values for parallax
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // small pixel translate values
  const tx = useTransform(x, (v) => `${v}px`);
  const ty = useTransform(y, (v) => `${v}px`);

  useEffect(() => {
    let mounted = true;
    const onMove = (ev: MouseEvent) => {
      if (!mounted) return;
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      // subtle movement: divide by larger number for gentle motion
      x.set((ev.clientX - cx) / 20);
      y.set((ev.clientY - cy) / 20);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      mounted = false;
      window.removeEventListener("mousemove", onMove);
    };
  }, [x, y]);

  return (
    <motion.div
      style={{ translateX: tx, translateY: ty }}
      className="pointer-events-none fixed z-40"
      // position applied via inline style so the consumer can adjust
      // eslint-disable-next-line react/style-prop-object
      data-testid="cognitive-avatar"
      // note: we don't set transform here because framer-motion will drive it
      >
      <div style={{ position: "fixed", right: `${right}px`, top: `${top}px` }}>
        <motion.div
          animate={{
            scale: [1, 1.06, 1],
            boxShadow: [
              "0 0 18px rgba(6,182,212,0.12)",
              "0 0 38px rgba(6,182,212,0.18)",
              "0 0 18px rgba(6,182,212,0.12)",
            ],
          }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="rounded-full flex items-center justify-center"
          style={{
            width: size,
            height: size,
            borderRadius: "9999px",
            background: "linear-gradient(135deg, rgba(6,182,212,1), rgba(59,130,246,1))",
          }}
        >
          <div
            style={{
              width: Math.round(size * 0.72),
              height: Math.round(size * 0.72),
              borderRadius: "9999px",
              background: "rgba(255,255,255,0.06)",
              backdropFilter: "blur(6px)",
            }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default CognitiveAvatar;
