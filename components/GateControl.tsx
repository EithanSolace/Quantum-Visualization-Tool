import React from 'react';
import { GateType, GATES } from '../types';

interface GateControlProps {
  onApplyGate: (gate: GateType) => void;
  disabled: boolean;
}

const GateControl: React.FC<GateControlProps> = ({ onApplyGate, disabled }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full max-w-lg">
      {(Object.keys(GATES) as GateType[]).map((type) => {
        const gate = GATES[type];
        return (
          <button
            key={type}
            onClick={() => onApplyGate(type)}
            disabled={disabled}
            className={`
              relative group overflow-hidden p-4 rounded-xl border border-slate-200
              hover:border-blue-400 hover:shadow-md transition-all duration-300
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-95'}
              bg-white
            `}
          >
            <div className={`
              absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-300
              ${gate.color}
            `} />
            
            <div className="flex flex-col items-center gap-2">
              <span className={`
                text-2xl font-bold font-mono px-3 py-1 rounded bg-slate-100 border border-slate-200 text-slate-700
                group-hover:bg-slate-800 group-hover:text-white transition-colors duration-300
              `}>
                {type}
              </span>
              <span className="text-xs text-slate-500 font-bold tracking-wider uppercase group-hover:text-slate-800">
                {gate.name.split(' ')[0]} {/* Show short name */}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default GateControl;