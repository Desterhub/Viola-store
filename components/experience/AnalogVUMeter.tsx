"use client";

import React, { useEffect, useState, useRef } from "react";

interface AnalogVUMeterProps {
  leftLevel?: number; // -20 to +3 dB
  rightLevel?: number;
  isActive?: boolean;
}

export function AnalogVUMeter({
  leftLevel = -20,
  rightLevel = -20,
  isActive = false,
}: AnalogVUMeterProps) {
  // Spring-mass-damper physics simulation for the needles
  const [leftAngle, setLeftAngle] = useState(-45);
  const [rightAngle, setRightAngle] = useState(-45);

  const leftState = useRef({ angle: -45, velocity: 0 });
  const rightState = useRef({ angle: -45, velocity: 0 });
  const animFrame = useRef<number | null>(null);

  // Convert dB (-20 to +3) to needle angle (-45 deg to +45 deg)
  const dbToAngle = (db: number) => {
    // Non-linear VU meter ballistic curve
    const clamped = Math.max(-20, Math.min(3, db));
    const normalized = (clamped + 20) / 23; // 0 to 1
    // Logarithmic curve typical of analog galvanometers
    const curved = Math.pow(normalized, 0.75);
    return -45 + curved * 90;
  };

  useEffect(() => {
    const targetLeft = isActive ? dbToAngle(leftLevel) : -45;
    const targetRight = isActive ? dbToAngle(rightLevel) : -45;

    const spring = 0.12;
    const damping = 0.68;

    const updatePhysics = () => {
      // Left channel needle physics
      const leftForce = (targetLeft - leftState.current.angle) * spring;
      leftState.current.velocity = (leftState.current.velocity + leftForce) * damping;
      leftState.current.angle += leftState.current.velocity;

      // Right channel needle physics
      const rightForce = (targetRight - rightState.current.angle) * spring;
      rightState.current.velocity = (rightState.current.velocity + rightForce) * damping;
      rightState.current.angle += rightState.current.velocity;

      setLeftAngle(leftState.current.angle);
      setRightAngle(rightState.current.angle);

      animFrame.current = requestAnimationFrame(updatePhysics);
    };

    animFrame.current = requestAnimationFrame(updatePhysics);
    return () => {
      if (animFrame.current) cancelAnimationFrame(animFrame.current);
    };
  }, [leftLevel, rightLevel, isActive]);

  const renderMeter = (channel: "LEFT" | "RIGHT", angle: number) => (
    <div className="relative flex-1 bg-gradient-to-b from-[#FDFBF7] to-[#F5EEDF] rounded-2xl p-4 border border-[#DCD5C5] shadow-inner overflow-hidden select-none">
      {/* Subtle Warm Amber Backlight Glow */}
      <div className="absolute inset-0 bg-radial from-[#F5D884]/20 via-transparent to-transparent pointer-events-none" />

      {/* Meter Header */}
      <div className="flex justify-between items-center text-[10px] font-semibold text-[#8C8270] tracking-widest uppercase mb-1">
        <span>VIOLA AUDIO</span>
        <span className="text-[#C9A227]">{channel}</span>
      </div>

      {/* Curved Scale Arc SVG */}
      <div className="relative h-20 sm:h-24 w-full flex items-center justify-center">
        <svg viewBox="0 0 200 100" className="w-full h-full overflow-visible">
          {/* Arc Guide */}
          <path
            d="M 25 80 A 85 85 0 0 1 175 80"
            fill="none"
            stroke="#C4BCAB"
            strokeWidth="1.5"
          />
          {/* Red Peak Zone Arc (> 0dB) */}
          <path
            d="M 148 55 A 85 85 0 0 1 175 80"
            fill="none"
            stroke="#DC2626"
            strokeWidth="2.5"
          />

          {/* Scale Ticks and Labels */}
          {[
            { val: "-20", x: 28, y: 72 },
            { val: "-10", x: 50, y: 48 },
            { val: "-7", x: 70, y: 36 },
            { val: "-5", x: 92, y: 30 },
            { val: "-3", x: 114, y: 30 },
            { val: "0", x: 142, y: 40, red: true },
            { val: "+3", x: 172, y: 72, red: true },
          ].map((tick, i) => (
            <text
              key={i}
              x={tick.x}
              y={tick.y}
              fontSize="7"
              fontWeight="600"
              fill={tick.red ? "#DC2626" : "#6E6659"}
              textAnchor="middle"
            >
              {tick.val}
            </text>
          ))}

          {/* Needle */}
          <g transform={`rotate(${angle}, 100, 95)`}>
            {/* Needle Line */}
            <line
              x1="100"
              y1="95"
              x2="100"
              y2="15"
              stroke="#181614"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Needle Red Tip */}
            <line
              x1="100"
              y1="25"
              x2="100"
              y2="15"
              stroke="#DC2626"
              strokeWidth="1.4"
            />
          </g>

          {/* Pivot Screw at Base */}
          <circle cx="100" cy="95" r="5" fill="#181614" />
          <circle cx="100" cy="95" r="2.5" fill="#C9A227" />
        </svg>
      </div>

      {/* Meter Footer Legend */}
      <div className="flex justify-between items-center text-[9px] text-[#A69C89] font-medium tracking-wider pt-1 border-t border-[#E5DECD]">
        <span>VU</span>
        <span>DECIBELS (dB)</span>
        <span>PEAK</span>
      </div>
    </div>
  );

  return (
    <div className="w-full bg-[#181614] p-3 sm:p-4 rounded-3xl border border-[#2D2822] shadow-2xl space-y-2">
      <div className="flex items-center justify-between px-2 text-[10px] text-[#A39E93]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#C9A227] animate-pulse" />
          <span className="font-semibold text-white tracking-widest uppercase">
            Dual Analog Galvanometers
          </span>
        </div>
        <span className="text-[#C9A227] font-medium tracking-wider">
          {isActive ? "MONITORING ACTIVE" : "STANDBY"}
        </span>
      </div>

      {/* Side-by-side Dual Meters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {renderMeter("LEFT", leftAngle)}
        {renderMeter("RIGHT", rightAngle)}
      </div>
    </div>
  );
}
