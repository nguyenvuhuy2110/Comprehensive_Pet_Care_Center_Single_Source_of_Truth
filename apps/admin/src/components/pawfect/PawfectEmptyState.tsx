'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

interface PawfectEmptyStateProps {
  emoji?: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onActionClick?: () => void;
  variant?: 'empty' | 'error';
}

export function PawfectEmptyState({
  emoji = '🐾',
  title,
  description,
  actionLabel,
  actionHref,
  onActionClick,
  variant = 'empty',
}: PawfectEmptyStateProps) {
  const isError = variant === 'error';

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-chubby border px-6 py-12 text-center ${
        isError
          ? 'border-peach bg-peach-soft/40'
          : 'border-dashed border-cream-border bg-cream/70'
      }`}
    >
      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        className={`flex h-16 w-16 items-center justify-center rounded-3xl text-3xl shadow-sm ${
          isError ? 'bg-white text-peach-hover' : 'bg-white text-cocoa'
        }`}
      >
        {isError ? '🩹' : emoji}
      </motion.div>

      <h3 className="mt-4 text-base font-extrabold text-cocoa">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-cocoa-latte">{description}</p>

      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 rounded-full bg-peach px-5 py-2.5 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
        >
          {actionLabel}
        </Link>
      )}

      {actionLabel && !actionHref && onActionClick && (
        <button
          type="button"
          onClick={onActionClick}
          className="mt-5 rounded-full bg-peach px-5 py-2.5 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function PawfectCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3 rounded-chubby border border-cream-border bg-white p-6">
      <div className="h-5 w-1/3 rounded-full bg-cream-apricot" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-12 w-full rounded-2xl bg-cream" />
      ))}
    </div>
  );
}
