import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

export const OPTICAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SpectrumScrollBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="spectrum-line fixed top-0 left-0 right-0 z-50 h-[2.5px] origin-left"
      style={{ scaleX }}
    />
  );
};

interface EditorialRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
  immediate?: boolean;
}

export const EditorialReveal: React.FC<EditorialRevealProps> = ({
  children,
  delay = 0,
  className = "",
  y = 18,
  immediate = false,
}) => {
  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay, ease: OPTICAL_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.62, delay, ease: OPTICAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface ParallaxFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  children?: React.ReactNode;
}

export const ParallaxFrame: React.FC<ParallaxFrameProps> = ({
  src,
  alt,
  className = "",
  imgClassName = "",
  children,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.06, 1.02, 1.06]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#F1F3F4] ${className}`}
    >
      <motion.img
        src={src}
        alt={alt}
        style={{ y, scale }}
        className={`h-full w-full object-cover will-change-transform ${imgClassName}`}
      />
      {children}
    </div>
  );
};

interface MetricCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
  className?: string;
}

export const MetricCounter: React.FC<MetricCounterProps> = ({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  duration = 1.15,
  className = "",
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: "some" });
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (!isInView) return;

    let frameId = 0;
    const startTime = performance.now();
    const startVal = value > 1000 ? value - 28 : 0;

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (value - startVal) * eased;
      setDisplayValue(current);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isInView, value, duration]);

  return (
    <span ref={ref} className={`font-mono-num ${className}`}>
      {prefix}
      {decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue)}
      {suffix}
    </span>
  );
};

export const FourDotMark: React.FC<{ size?: number; className?: string }> = ({
  size = 6,
  className = "",
}) => (
  <span className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
    <span
      className="rounded-full bg-[#1A5F9C]"
      style={{ width: size, height: size }}
    />
    <span
      className="rounded-full bg-[#C83E2B]"
      style={{ width: size, height: size }}
    />
    <span
      className="rounded-full bg-[#C98A00]"
      style={{ width: size, height: size }}
    />
    <span
      className="rounded-full bg-[#1F7A54]"
      style={{ width: size, height: size }}
    />
  </span>
);
