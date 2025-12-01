import React, { useState } from 'react';
import { ComplexVector, MultiQubitGateType, MULTI_GATES, GateType, QubitState } from '../types';
import { getMultiGateMatrix, applyMultiGate, formatStateVector, applySingleGateToMultiQubit, getMarginalBlochVector } from '../utils/multiQubitMath';
import { formatComplex, magSq, cartesianToSpherical, sphericalToState, multiplyComplex } from '../utils/math';
import BlochSphere from './BlochSphere';

const MultiQubitView: React.FC = () => {
    const [numQubits, setNumQubits] = useState<2 | 3>(2);

    // Initial state: |0...0>
    const getInitialState = (n: number): ComplexVector => {
        const size = Math.pow(2, n);
        const state = new Array(size).fill({ re: 0, im: 0 });
        state[0] = { re: 1, im: 0 };
        return state;
    };

    const [stateVector, setStateVector] = useState<ComplexVector>(getInitialState(2));
    const [lastGate, setLastGate] = useState<MultiQubitGateType | null>(null);
    const [previousState, setPreviousState] = useState<ComplexVector | null>(null);

    const handleReset = (n: 2 | 3) => {
        setNumQubits(n);
        setStateVector(getInitialState(n));
        setLastGate(null);
        setPreviousState(null);
    };

    const handleApplyGate = (type: MultiQubitGateType) => {
        // Check if gate is compatible with current qubit count
        if (type === MultiQubitGateType.CCNOT && numQubits < 3) {
            alert("CCNOT requires 3 qubits");
            return;
        }

        const matrix = getMultiGateMatrix(type);
        let effectiveMatrix = matrix;

        if (numQubits === 3 && type !== MultiQubitGateType.CCNOT) {
            // If user clicks CNOT/SWAP while in 3-qubit mode, warn or switch?
            // Let's just switch context to 2 qubits for clarity.
            handleReset(2);
            return;
        } else if (numQubits === 2 && type === MultiQubitGateType.CCNOT) {
            handleReset(3);
            return;
        }

        setPreviousState(stateVector);
        setLastGate(type);
        const newState = applyMultiGate(effectiveMatrix, stateVector);
        setStateVector(newState);
    };

    const handleApplySingleGate = (gateType: GateType, targetQubit: number) => {
        setPreviousState(stateVector);
        setLastGate(null); // Clear multi-gate history as this is a single gate op
        const newState = applySingleGateToMultiQubit(gateType, targetQubit, numQubits, stateVector);
        setStateVector(newState);
    };

    const handleUpdateQubitState = (index: number, newState: QubitState) => {
        // 1. Calculate current marginals to check for entanglement
        const marginals = Array.from({ length: numQubits }).map((_, i) =>
            getMarginalBlochVector(i, numQubits, stateVector)
        );

        // 2. Check if any qubit is entangled (length < 0.99)
        const isEntangled = marginals.some(v => Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) < 0.99);

        // 3. Construct new global state
        // If entangled, we reset others to |0> (pure state) to break entanglement clearly.
        // If not entangled, we keep others as they are.

        const tensorProductVector = (v1: ComplexVector, v2: ComplexVector): ComplexVector => {
            const res: ComplexVector = [];
            for (let c1 of v1) {
                for (let c2 of v2) {
                    res.push(multiplyComplex(c1, c2));
                }
            }
            return res;
        };

        let currentTensor: ComplexVector | null = null;

        for (let i = 0; i < numQubits; i++) {
            let qState: ComplexVector;

            if (i === index) {
                // This is the qubit being dragged. Use newState.
                qState = [newState.alpha, newState.beta];
            } else {
                // Other qubits
                if (isEntangled) {
                    qState = [{ re: 1, im: 0 }, { re: 0, im: 0 }]; // Reset to |0>
                } else {
                    // Keep current state.
                    const m = marginals[i];
                    const { theta, phi } = cartesianToSpherical(m.x, m.y, m.z);
                    const s = sphericalToState(theta, phi);
                    qState = [s.alpha, s.beta];
                }
            }

            if (currentTensor === null) {
                currentTensor = qState;
            } else {
                currentTensor = tensorProductVector(currentTensor, qState);
            }
        }

        if (currentTensor) {
            setPreviousState(stateVector);
            setStateVector(currentTensor);
            setLastGate(null);
        }
    };

    // Helper to render probability bars
    const renderProbabilities = () => {
        return stateVector.map((c, i) => {
            const prob = magSq(c) * 100;
            const binary = i.toString(2).padStart(numQubits, '0');

            // Only show non-zero probs or all? All is better for understanding.
            return (
                <div key={i} className="flex items-center gap-2 text-sm">
                    <span className="font-mono w-8 text-slate-500">|{binary}⟩</span>
                    <div className="flex-1 h-4 bg-slate-100 rounded overflow-hidden">
                        <div
                            className="h-full bg-blue-500 transition-all duration-500"
                            style={{ width: `${prob}%` }}
                        />
                    </div>
                    <span className="w-12 text-right font-mono">{prob.toFixed(1)}%</span>
                </div>
            );
        });
    };

    return (
        <div className="grid lg:grid-cols-2 gap-8 items-start">
            {/* Left: Visualization */}
            <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold text-slate-800">量子态向量</h2>
                        <div className="flex gap-2">
                            <button
                                onClick={() => handleReset(2)}
                                className={`px-3 py-1 rounded text-xs font-bold ${numQubits === 2 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                            >
                                2 Qubits
                            </button>
                            <button
                                onClick={() => handleReset(3)}
                                className={`px-3 py-1 rounded text-xs font-bold ${numQubits === 3 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                            >
                                3 Qubits
                            </button>
                        </div>
                    </div>

                    <div className="font-mono text-xl mb-6 text-center p-4 bg-slate-50 rounded-xl border border-slate-100 break-all">
                        {formatStateVector(stateVector)}
                    </div>

                    <div className="space-y-2">
                        {renderProbabilities()}
                    </div>
                </div>

                {/* Bloch Spheres for Individual Qubits */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">单比特视角 (Bloch Spheres)</h3>
                    <div className="flex flex-wrap justify-center gap-8">
                        {Array.from({ length: numQubits }).map((_, i) => {
                            const blochVec = getMarginalBlochVector(i, numQubits, stateVector);
                            // We need a dummy qubit state for the prop, but we use blochVector directly
                            const dummyState = { alpha: { re: 1, im: 0 }, beta: { re: 0, im: 0 }, theta: 0, phi: 0 };

                            return (
                                <div key={i} className="flex flex-col items-center gap-2">
                                    <span className="font-bold text-slate-600">Qubit {i}</span>
                                    <BlochSphere
                                        qubitState={dummyState}
                                        size={150}
                                        lastGate={null}
                                        onStateChange={(newState) => handleUpdateQubitState(i, newState)}
                                        blochVector={blochVec}
                                    />
                                    {/* Single Qubit Controls */}
                                    <div className="grid grid-cols-3 gap-1 mt-2">
                                        {[GateType.X, GateType.Y, GateType.Z, GateType.H, GateType.S, GateType.T].map(g => (
                                            <button
                                                key={g}
                                                onClick={() => handleApplySingleGate(g, i)}
                                                className="w-8 h-8 rounded bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center"
                                                title={`Apply ${g} to Qubit ${i}`}
                                            >
                                                {g}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <p className="text-xs text-slate-400 mt-4 text-center">
                        注意：当量子比特处于纠缠态时，单比特的 Bloch 向量长度会小于 1 (位于球体内部)，表示混合态。
                        <br />
                        此时拖动任意比特将破坏纠缠，重置其他比特为 |0⟩。
                    </p>
                </div>

                {/* Calculation Details */}
                {lastGate && previousState && (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-fade-in">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">计算过程</h3>
                        <div className="overflow-x-auto">
                            <div className="flex items-center gap-2 font-mono text-xs">
                                {/* Matrix */}
                                <div className="grid gap-1 border-l-2 border-r-2 border-slate-300 px-2 py-1"
                                    style={{ gridTemplateColumns: `repeat(${stateVector.length}, minmax(0, 1fr))` }}>
                                    {getMultiGateMatrix(lastGate).map((row, i) => (
                                        row.map((val, j) => (
                                            <span key={`${i}-${j}`} className="w-8 text-center">{val.re}</span>
                                        ))
                                    ))}
                                </div>
                                <span className="text-slate-400">×</span>
                                {/* Input Vector */}
                                <div className="flex flex-col gap-1 border-l-2 border-r-2 border-slate-300 px-2 py-1">
                                    {previousState.map((val, i) => (
                                        <span key={i}>{formatComplex(val, 0)}</span>
                                    ))}
                                </div>
                                <span className="text-slate-400">=</span>
                                {/* Output Vector */}
                                <div className="flex flex-col gap-1 border-l-2 border-r-2 border-slate-300 px-2 py-1 bg-blue-50">
                                    {stateVector.map((val, i) => (
                                        <span key={i} className="font-bold text-blue-700">{formatComplex(val, 0)}</span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Right: Controls */}
            <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-800 mb-4">多比特门操作</h2>
                    <div className="grid grid-cols-1 gap-3">
                        {/* CNOT */}
                        <button
                            onClick={() => handleApplyGate(MultiQubitGateType.CNOT)}
                            disabled={numQubits !== 2}
                            className={`p-4 rounded-xl border text-left transition-all
                    ${numQubits === 2
                                    ? 'border-slate-200 hover:border-indigo-400 hover:shadow-md cursor-pointer bg-white'
                                    : 'border-slate-100 opacity-50 cursor-not-allowed bg-slate-50'}
                `}
                        >
                            <div className="flex items-center gap-3 mb-2">
                                <span className="px-2 py-1 rounded bg-indigo-100 text-indigo-700 font-mono font-bold text-sm">CNOT</span>
                                <span className="font-bold text-slate-700">控制非门</span>
                            </div>
                            <p className="text-xs text-slate-500">翻转第二个比特，如果第一个比特是 |1⟩。</p>
                        </button>

                        {/* SWAP */}
                        <button
                            onClick={() => handleApplyGate(MultiQubitGateType.SWAP)}
                            disabled={numQubits !== 2}
                            className={`p-4 rounded-xl border text-left transition-all
                    ${numQubits === 2
                                    ? 'border-slate-200 hover:border-teal-400 hover:shadow-md cursor-pointer bg-white'
                                    : 'border-slate-100 opacity-50 cursor-not-allowed bg-slate-50'}
                `}
                        >
                            <div className="flex items-center gap-3 mb-2">
                                <span className="px-2 py-1 rounded bg-teal-100 text-teal-700 font-mono font-bold text-sm">SWAP</span>
                                <span className="font-bold text-slate-700">交换门</span>
                            </div>
                            <p className="text-xs text-slate-500">交换两个比特的状态。</p>
                        </button>

                        {/* CCNOT */}
                        <button
                            onClick={() => handleApplyGate(MultiQubitGateType.CCNOT)}
                            disabled={numQubits !== 3}
                            className={`p-4 rounded-xl border text-left transition-all
                    ${numQubits === 3
                                    ? 'border-slate-200 hover:border-fuchsia-400 hover:shadow-md cursor-pointer bg-white'
                                    : 'border-slate-100 opacity-50 cursor-not-allowed bg-slate-50'}
                `}
                        >
                            <div className="flex items-center gap-3 mb-2">
                                <span className="px-2 py-1 rounded bg-fuchsia-100 text-fuchsia-700 font-mono font-bold text-sm">CCNOT</span>
                                <span className="font-bold text-slate-700">Toffoli 门</span>
                            </div>
                            <p className="text-xs text-slate-500">翻转第三个比特，如果前两个比特都是 |1⟩。</p>
                        </button>
                    </div>

                    <div className="mt-6 p-4 bg-yellow-50 rounded-xl border border-yellow-100 text-xs text-yellow-800">
                        <strong>提示：</strong> 为了演示效果，请先初始化状态。由于当前只支持从 |0...0⟩ 开始，你需要先在“单比特模式”下了解如何制备 |1⟩，但在本演示中，我们可以添加简单的“预设状态”按钮来辅助演示。
                    </div>

                    {/* Preset States Helpers */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                            onClick={() => {
                                // Set to |10> for CNOT demo
                                const s = getInitialState(2);
                                s[0] = { re: 0, im: 0 }; s[2] = { re: 1, im: 0 }; // |10> (index 2)
                                setNumQubits(2); setStateVector(s); setLastGate(null);
                            }}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded text-xs font-bold text-slate-700"
                        >
                            设为 |10⟩ (演示 CNOT)
                        </button>
                        <button
                            onClick={() => {
                                // Set to |110> for CCNOT demo
                                const s = getInitialState(3);
                                s[0] = { re: 0, im: 0 }; s[6] = { re: 1, im: 0 }; // |110> (index 6: 1*4 + 1*2 + 0 = 6)
                                setNumQubits(3); setStateVector(s); setLastGate(null);
                            }}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded text-xs font-bold text-slate-700"
                        >
                            设为 |110⟩ (演示 Toffoli)
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MultiQubitView;
