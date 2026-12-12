'use client';

import { motion } from 'framer-motion';

export function PawWalkLoader({ label = 'Đang gọi các bé cún & mèo...' }: { label?: string }) {
  const paws = [0, 1, 2, 3];

  return (
    <div className="inline-flex flex-col items-center gap-2 py-2">
      <div className="flex items-center gap-2.5">
        {paws.map((idx) => (
          <motion.span
            key={idx}
            className="text-xl select-none"
            animate={{
              y: [0, -8, 0],
              scale: [0.85, 1.18, 0.85],
              opacity: [0.35, 1, 0.35],
            }}
            transition={{
              duration: 0.9,
              repeat: Infinity,
              delay: idx * 0.18,
              ease: 'easeInOut',
            }}
          >
            🐾
          </motion.span>
        ))}
      </div>
      <span className="text-xs font-medium text-cocoa-latte">{label}</span>
    </div>
  );
}
