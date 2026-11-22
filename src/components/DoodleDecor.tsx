/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export default function DoodleDecor() {
  return (
    <div
      aria-hidden="true"
      className="hidden sm:block pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      {/* Top Left Sparkle Star */}
      <svg
        className="absolute top-12 left-6 w-7 h-7 text-[#FF8E72]/30 animate-doodle-float"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19" />
      </svg>

      {/* Top Right Paper Plane */}
      <svg
        className="absolute top-16 right-10 w-9 h-9 text-[#6F7BF7]/25 rotate-12 animate-doodle-float-alt"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
      </svg>

      {/* Mid Left Tiny Heart */}
      <svg
        className="absolute top-[420px] left-4 w-5 h-5 text-[#FF8E72]/25 -rotate-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>

      {/* Mid Right Squiggle */}
      <svg
        className="absolute top-[520px] right-6 w-12 h-6 text-[#4CC38A]/30 rotate-6"
        viewBox="0 0 60 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M2 10 Q 15 2, 28 10 T 58 10" />
      </svg>

      {/* Lower Left Scribble Star */}
      <svg
        className="absolute bottom-40 left-8 w-6 h-6 text-[#FFD269]/40 rotate-45"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9" />
      </svg>
    </div>
  );
}
