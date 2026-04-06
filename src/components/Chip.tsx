import React from 'react';
import { motion } from 'framer-motion';

interface ChipProps {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// Standard poker chip denominations and colors
const CHIP_STYLES: Record<number, { bg: string, border: string, text: string, stripe: string }> = {
  1: { bg: 'bg-white', border: 'border-slate-300', text: 'text-slate-900', stripe: '#94a3b8' }, // Slate-400
  5: { bg: 'bg-red-600', border: 'border-red-800', text: 'text-white', stripe: '#fca5a5' }, // Red-300
  10: { bg: 'bg-blue-600', border: 'border-blue-800', text: 'text-white', stripe: '#93c5fd' }, // Blue-300
  25: { bg: 'bg-emerald-600', border: 'border-emerald-800', text: 'text-white', stripe: '#6ee7b7' }, // Emerald-300
  50: { bg: 'bg-cyan-500', border: 'border-cyan-700', text: 'text-cyan-900', stripe: '#cffafe' }, // Cyan-100
  100: { bg: 'bg-slate-900', border: 'border-black', text: 'text-white', stripe: '#f8fafc' }, // Slate-50
  500: { bg: 'bg-purple-600', border: 'border-purple-800', text: 'text-white', stripe: '#d8b4fe' }, // Purple-300
  1000: { bg: 'bg-yellow-400', border: 'border-yellow-600', text: 'text-yellow-950', stripe: '#713f12' }, // Yellow-900
  5000: { bg: 'bg-pink-500', border: 'border-pink-700', text: 'text-white', stripe: '#fbcfe8' }, // Pink-200
  10000: { bg: 'bg-orange-500', border: 'border-orange-700', text: 'text-white', stripe: '#fed7aa' }, // Orange-200
};

const getChipStyle = (value: number) => {
  // Find the exact match or the closest lower denomination
  const denoms = Object.keys(CHIP_STYLES).map(Number).sort((a, b) => b - a);
  const match = denoms.find(d => d <= value) || 1;
  return CHIP_STYLES[match];
};

export const Chip: React.FC<ChipProps> = ({ value, size = 'md', className = '' }) => {
  const style = getChipStyle(value);
  
  const sizeClasses = {
    sm: 'w-10 h-10 text-[10px] border-[4px]', // Increased from 8 to 10
    md: 'w-14 h-14 text-sm border-[6px]',     // Increased from 12 to 14
    lg: 'w-20 h-20 text-lg border-[8px]',     // Increased from 16 to 20
  };

  // Generate the stripe pattern dynamically based on the specific chip's stripe color
  const stripePattern = `repeating-conic-gradient(${style.stripe} 0deg 20deg, transparent 20deg 40deg)`;

  const formatValue = (v: number) => {
    if (v >= 1000 && v % 1000 === 0) return `${v/1000}k`;
    return v;
  };

  return (
    <motion.div
      layout
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      className={`rounded-full flex items-center justify-center font-black shadow-[0_4px_6px_rgba(0,0,0,0.4)] relative ${sizeClasses[size]} ${style.bg} ${style.border} ${style.text} ${className}`}
    >
      {/* Dashed Edge Pattern */}
      <div 
        className="absolute inset-0 rounded-full opacity-50 mix-blend-overlay"
        style={{ background: stripePattern }}
      />
      
      {/* Inner Circle (White ring + Content) */}
      <div className={`rounded-full flex items-center justify-center border-2 border-dashed border-slate-400/50 z-10 shadow-inner bg-white/90 ${size === 'sm' ? 'w-[75%] h-[75%]' : 'w-[70%] h-[70%]'}`}>
        <span className="text-black drop-shadow-sm">{formatValue(value)}</span>
      </div>
    </motion.div>
  );
};

export const ChipStack: React.FC<{ amount: number }> = ({ amount }) => {
  // Greedy algorithm to break amount into chips
  const getChips = (amt: number) => {
    if (amt === 0) return [];
    
    const denoms = Object.keys(CHIP_STYLES).map(Number).sort((a, b) => b - a);
    let remaining = amt;
    const chips: number[] = [];
    
    // Max chips to display in a stack before it looks messy
    const MAX_VISIBLE_CHIPS = 8; 

    for (const d of denoms) {
      if (remaining <= 0) break;
      if (remaining >= d) {
        // How many of this chip?
        const count = Math.floor(remaining / d);
        // Add them to our list, but respect limits if we are getting too tall
        for (let i = 0; i < count; i++) {
            if (chips.length < MAX_VISIBLE_CHIPS) {
                chips.push(d);
            }
        }
        remaining = remaining % d;
      }
    }
    
    // If we hit the visual limit but still have remainder, just add one of the remainder as a 'representation' 
    // or stop to avoid overflow. We'll stop.
    
    // Reverse so largest is on bottom (visually first in DOM for stacking up? 
    // Actually we absolute position them bottom-up).
    // Let's render them from bottom to top.
    return chips.reverse(); 
  };

  const displayChips = getChips(amount);

  if (amount === 0) return null;

  return (
    <div className="relative w-12 h-12 flex items-end justify-center">
      {displayChips.map((val, i) => (
        <motion.div 
            key={i} 
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: -i * 6, opacity: 1 }} // 6px offset for stack effect
            transition={{ delay: i * 0.05, type: 'spring' }}
            className="absolute bottom-0 z-10"
            style={{ zIndex: i }}
        >
           <Chip value={val} size="sm" />
        </motion.div>
      ))}
    </div>
  );
};