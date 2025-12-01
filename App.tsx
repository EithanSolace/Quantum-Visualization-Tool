import React, { useState } from 'react';
import BlochSphere from './components/BlochSphere';
import GateControl from './components/GateControl';
import MultiQubitView from './components/MultiQubitView';
import { GateType, GATES, QubitState } from './types';
import { applyGateToState, getGateMatrixValues, magSq, formatComplex } from './utils/math';

// Initial state |0>
const INITIAL_STATE: QubitState = {
  alpha: { re: 1, im: 0 },
  beta: { re: 0, im: 0 },
  theta: 0,
  phi: 0
};

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<'single' | 'multi'>('single');
  const [qubitState, setQubitState] = useState<QubitState>(INITIAL_STATE);
  const [previousState, setPreviousState] = useState<QubitState | null>(null);
  const [lastGate, setLastGate] = useState<GateType | null>(null);
  const [selectedGate, setSelectedGate] = useState<GateType | null>(null);

  const handleApplyGate = (gateType: GateType) => {
    setSelectedGate(gateType);
    setLastGate(gateType);
    setPreviousState(qubitState); // Save previous state

    // Calculate new state
    const gateMatrix = getGateMatrixValues(gateType);
    const newState = applyGateToState(gateMatrix, qubitState);

    setQubitState(newState);
  };

  const handleManualStateChange = (newState: QubitState) => {
    setQubitState(newState);
    // When dragging manually, we are no longer showing the result of a specific gate
    // so we clear the active gate indicators.
    setLastGate(null);
    setSelectedGate(null);
    // We can optionally keep previousState or clear it. Clearing it makes sense as the history is broken.
    setPreviousState(null);
  };

  const handleReset = () => {
    setQubitState(INITIAL_STATE);
    setPreviousState(null);
    setLastGate(null);
    setSelectedGate(null);
  };

  // 概率计算
  const prob0 = magSq(qubitState.alpha) * 100;
  const prob1 = magSq(qubitState.beta) * 100;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-blue-200 flex flex-col items-center">
      {/* Navigation */}
      <div className="w-full bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            量子门可视化
          </h1>
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('single')}
              className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${viewMode === 'single'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              单量子比特门
            </button>
            <button
              onClick={() => setViewMode('multi')}
              className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${viewMode === 'multi'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              多量子比特门
            </button>
          </div>
        </div>
      </div>

      <div className="w-full max-w-6xl px-4 py-8 flex-1">

        {viewMode === 'single' ? (
          <div className="grid lg:grid-cols-2 gap-8 items-center">

            {/* Left Column: Visualization */}
            <div className="flex flex-col items-center space-y-6">
              <div className="relative group perspective-container">
                <div className="absolute inset-0 bg-blue-500/5 rounded-full blur-3xl group-hover:bg-blue-500/10 transition-all duration-1000"></div>
                {/* Pass lastGate to enable physics-based rotation animation */}
                <BlochSphere
                  qubitState={qubitState}
                  size={400}
                  lastGate={lastGate}
                  onStateChange={handleManualStateChange}
                />
              </div>

              {/* State Info Card */}
              <div className="bg-white border border-slate-200 shadow-lg shadow-slate-200/50 rounded-2xl p-6 w-full max-w-md">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider">量子态</h3>
                  <button
                    onClick={handleReset}
                    className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1 rounded transition-colors font-medium"
                  >
                    重置
                  </button>
                </div>

                <div className="font-mono text-xl space-y-4 text-slate-800">
                  {/* Previous State Display (Requested) */}
                  {previousState && (
                    <div className="flex flex-wrap justify-between items-center border-b border-dashed border-slate-200 pb-2 mb-2 opacity-50">
                      <span className="text-sm text-slate-500 mr-2">Prev:</span>
                      <span className="text-base break-all text-right">
                        ({formatComplex(previousState.alpha)})|0⟩ + ({formatComplex(previousState.beta)})|1⟩
                      </span>
                    </div>
                  )}

                  {/* Current State Display */}
                  <div className="flex flex-wrap justify-between border-b border-slate-100 pb-4">
                    <span className="text-blue-600 font-semibold mr-2">|ψ⟩ =</span>
                    {/* Added parentheses as requested */}
                    <span className="break-all text-right">
                      ({formatComplex(qubitState.alpha)})|0⟩ + ({formatComplex(qubitState.beta)})|1⟩
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="relative h-6 bg-slate-100 rounded-full overflow-hidden flex">
                      <div className="bg-blue-500 h-full transition-all duration-500" style={{ width: `${prob0}%` }}></div>
                      <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${prob1}%` }}></div>
                    </div>
                    <div className="flex justify-between text-sm text-slate-500 font-bold">
                      <span className="text-blue-600">P(|0⟩): {prob0.toFixed(1)}%</span>
                      <span className="text-rose-600">P(|1⟩): {prob1.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Controls & Info */}
            <div className="space-y-6">

              {/* Controls */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-bold text-slate-800 mb-4">应用量子门</h2>
                <GateControl onApplyGate={handleApplyGate} disabled={false} />
              </div>

              {/* Active Gate Info */}
              {selectedGate && previousState ? (
                <div className="animate-fade-in bg-white border border-slate-200 rounded-2xl p-6 shadow-xl shadow-slate-200/50">
                  <div className="flex items-center gap-3 mb-4 border-b border-slate-100 pb-4">
                    <span className={`px-3 py-1 rounded text-lg font-mono font-bold bg-slate-800 text-white`}>
                      {selectedGate}
                    </span>
                    <h3 className="text-xl font-bold text-slate-800">{GATES[selectedGate].name}</h3>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <p className="text-xs text-slate-400 mb-2 uppercase font-bold tracking-wide">功能描述</p>
                      <p className="text-slate-700 leading-relaxed text-base">
                        {GATES[selectedGate].description}
                      </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <p className="text-xs text-slate-400 mb-2 uppercase font-bold tracking-wide">矩阵表示</p>
                      <div className="font-mono text-base text-slate-700 mb-2">
                        {GATES[selectedGate].matrix.map((row, i) => (
                          <div key={i} className="flex gap-4 justify-center">
                            {row.map((val, j) => (
                              <span key={j} className="w-16 text-center py-1">{val}</span>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Calculation Process (Requested) */}
                    <div className="border-t border-slate-100 pt-4">
                      <p className="text-xs text-slate-400 mb-4 uppercase font-bold tracking-wide">计算过程</p>
                      <div className="flex items-center justify-center gap-2 font-mono text-sm overflow-x-auto pb-2 text-slate-600">
                        {/* Matrix */}
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1 border-l-2 border-r-2 border-slate-300 px-2 py-1 bg-white">
                          {getGateMatrixValues(selectedGate).map((row, i) => (
                            <React.Fragment key={i}>
                              {row.map((val, j) => (
                                <span key={j} className="text-center whitespace-nowrap">{formatComplex(val, 1)}</span>
                              ))}
                            </React.Fragment>
                          ))}
                        </div>
                        <span className="text-slate-400 mx-1">×</span>
                        {/* Input Vector */}
                        <div className="flex flex-col gap-1 border-l-2 border-r-2 border-slate-300 px-2 py-1 bg-white">
                          <div className="whitespace-nowrap">{formatComplex(previousState.alpha, 2)}</div>
                          <div className="whitespace-nowrap">{formatComplex(previousState.beta, 2)}</div>
                        </div>
                        <span className="text-slate-400 mx-1">=</span>
                        {/* Output Vector */}
                        <div className="flex flex-col gap-1 border-l-2 border-r-2 border-slate-300 px-2 py-1 bg-blue-50/50">
                          <div className="whitespace-nowrap font-bold text-blue-700">{formatComplex(qubitState.alpha, 2)}</div>
                          <div className="whitespace-nowrap font-bold text-blue-700">{formatComplex(qubitState.beta, 2)}</div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center bg-slate-50 border border-slate-200 border-dashed rounded-2xl text-slate-400 text-sm">
                  点击上方按钮进行操作
                </div>
              )}
            </div>
          </div>
        ) : (
          <MultiQubitView />
        )}
      </div>
    </div>
  );
};

export default App;