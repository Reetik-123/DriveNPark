import React from 'react';

export const HeroCurves = () => (
  <svg
    className="absolute top-0 right-0 w-full h-[500px] sm:h-[650px] lg:h-[750px] pointer-events-none select-none z-0"
    viewBox="0 0 1200 800"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="none"
  >
    <path
      d="M1200 60 C880 110 720 440 380 500 C180 535 20 600 -50 630"
      stroke="#e5e7eb"
      strokeWidth="1.2"
      fill="none"
    />
    <path
      d="M1200 320 C960 400 820 660 480 700 C240 730 60 760 -30 780"
      stroke="#f1f3f5"
      strokeWidth="1"
      fill="none"
    />
  </svg>
);

export const BottomCurves = () => (
  <svg
    className="absolute bottom-0 right-0 w-full h-[300px] sm:h-[400px] pointer-events-none select-none z-0"
    viewBox="0 0 1000 400"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="none"
  >
    <path
      d="M1000 80 C800 120 600 320 200 360 C80 375 -20 390 -50 400"
      stroke="#e5e7eb"
      strokeWidth="1.2"
      fill="none"
    />
  </svg>
);

export const DarkCardCurves = () => (
  <svg
    className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-30 z-0"
    viewBox="0 0 1000 300"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="none"
  >
    <path
      d="M-50 280 C280 240 520 130 1050 60"
      stroke="white"
      strokeWidth="1.2"
      fill="none"
    />
    <path
      d="M580 300 C740 260 860 190 1020 170"
      stroke="white"
      strokeWidth="1"
      fill="none"
    />
  </svg>
);

export default { HeroCurves, BottomCurves, DarkCardCurves };

