import { Complex, ComplexVector, MultiQubitGateType } from '../types';
import { addComplex, multiplyComplex, magSq, formatComplex } from './math';

// ==========================================
// Multi-Qubit Logic
// ==========================================

export const getMultiGateMatrix = (type: MultiQubitGateType): Complex[][] => {
    const r = (v: number) => ({ re: v, im: 0 });
    const zero = r(0);
    const one = r(1);

    switch (type) {
        case MultiQubitGateType.CNOT:
            return [
                [one, zero, zero, zero],
                [zero, one, zero, zero],
                [zero, zero, zero, one],
                [zero, zero, one, zero]
            ];
        case MultiQubitGateType.SWAP:
            return [
                [one, zero, zero, zero],
                [zero, zero, one, zero],
                [zero, one, zero, zero],
                [zero, zero, zero, one]
            ];
        case MultiQubitGateType.CCNOT:
            // 8x8 Identity with last 2x2 flipped
            const matrix: Complex[][] = Array(8).fill(null).map(() => Array(8).fill(zero));
            for (let i = 0; i < 6; i++) matrix[i][i] = one;
            matrix[6][7] = one;
            matrix[7][6] = one;
            return matrix;
        default:
            return [];
    }
};

export const applyMultiGate = (matrix: Complex[][], state: ComplexVector): ComplexVector => {
    const size = state.length;
    if (matrix.length !== size || matrix[0].length !== size) {
        console.error("Matrix dimensions do not match state vector size");
        return state;
    }

    const newState: ComplexVector = new Array(size).fill({ re: 0, im: 0 });

    for (let i = 0; i < size; i++) {
        let sum: Complex = { re: 0, im: 0 };
        for (let j = 0; j < size; j++) {
            sum = addComplex(sum, multiplyComplex(matrix[i][j], state[j]));
        }
        newState[i] = sum;
    }

    return newState;
};

export const formatStateVector = (state: ComplexVector): string => {
    return state.map((c, i) => {
        const mag = magSq(c);
        if (mag < 0.0001) return null;

        // Convert index to binary string (e.g., 0 -> "00", 3 -> "11")
        const numQubits = Math.log2(state.length);
        const binary = i.toString(2).padStart(numQubits, '0');

        return `(${formatComplex(c)})|${binary}⟩`;
    }).filter(Boolean).join(' + ');
};

// ==========================================
// Single Qubit Gate Helpers for Multi-Qubit System
// ==========================================

import { GateType } from '../types';
import { getGateMatrixValues } from './math'; // We need to export this from math.ts or redefine it. 
// Actually getGateMatrixValues is in math.ts but not exported in the previous view. 
// Let's check math.ts again. It IS exported as getGateMatrixValues.

const tensorProduct = (m1: Complex[][], m2: Complex[][]): Complex[][] => {
    const r1 = m1.length;
    const c1 = m1[0].length;
    const r2 = m2.length;
    const c2 = m2[0].length;

    const result: Complex[][] = Array(r1 * r2).fill(null).map(() => Array(c1 * c2).fill({ re: 0, im: 0 }));

    for (let i = 0; i < r1; i++) {
        for (let j = 0; j < c1; j++) {
            for (let k = 0; k < r2; k++) {
                for (let l = 0; l < c2; l++) {
                    result[i * r2 + k][j * c2 + l] = multiplyComplex(m1[i][j], m2[k][l]);
                }
            }
        }
    }
    return result;
};

export const applySingleGateToMultiQubit = (
    gateType: GateType,
    targetQubit: number,
    numQubits: number,
    state: ComplexVector
): ComplexVector => {
    // Construct the full operator: I (x) ... (x) U (x) ... (x) I
    // Note: In quantum computing, the tensor product order usually corresponds to qubits 0, 1, 2...
    // But we need to be careful about the index convention.
    // Usually |q0 q1 ... qn> means q0 is the most significant bit or least?
    // In this project's `formatStateVector`:
    // binary = i.toString(2)
    // If i=1 (0...01), it means the LAST qubit is 1.
    // So index 0 is the MOST significant bit in the binary string representation?
    // Wait. i.toString(2).padStart(n, '0') gives "00...01".
    // The string is "q0 q1 ... q_{n-1}".
    // So "00...01" means q_{n-1} is 1.
    // So qubit 0 corresponds to the LEFTMOST character in the binary string.
    // Which is the MOST significant bit of the integer index.
    // So |q0 q1> corresponds to index q0*2 + q1.
    // This means the tensor product structure is M_0 (x) M_1 (x) ...

    const gateMatrix = getGateMatrixValues(gateType);
    const identity = [[{ re: 1, im: 0 }, { re: 0, im: 0 }], [{ re: 0, im: 0 }, { re: 1, im: 0 }]];

    let fullMatrix = targetQubit === 0 ? gateMatrix : identity;

    for (let i = 1; i < numQubits; i++) {
        const nextMatrix = i === targetQubit ? gateMatrix : identity;
        fullMatrix = tensorProduct(fullMatrix, nextMatrix);
    }

    return applyMultiGate(fullMatrix, state);
};

export const getMarginalBlochVector = (
    qubitIndex: number,
    numQubits: number,
    state: ComplexVector
): { x: number, y: number, z: number } => {
    // Calculate reduced density matrix elements for the target qubit
    // We need rho_00, rho_11, rho_01
    // rho = |psi><psi|
    // rho_reduced = Tr_others(rho)

    // Indices where target qubit is 0 vs 1
    // The bit at `numQubits - 1 - qubitIndex` is the one we care about?
    // Wait, earlier I said qubit 0 is MSB.
    // So qubit 0 corresponds to bit at position (numQubits - 1) in terms of value 2^(numQubits-1).
    // Let's verify.
    // If numQubits=2. |00> (0), |01> (1), |10> (2), |11> (3).
    // Qubit 0 is the first bit.
    // |00>: q0=0, q1=0.
    // |10>: q0=1, q1=0.
    // So q0 contributes 2^1. q1 contributes 2^0.
    // So q_k contributes 2^(numQubits - 1 - k).

    const bitPos = numQubits - 1 - qubitIndex;
    const mask = 1 << bitPos;

    let rho00 = 0;
    let rho11 = 0;
    let rho01_re = 0;
    let rho01_im = 0;

    // Iterate through all pairs of basis states (i, j) that only differ at the target qubit?
    // No, partial trace is sum over basis states of the OTHER qubits.
    // rho_{ab} = Sum_{k} <ak| psi > < psi | bk >  (where a,b are states of target, k is state of others)
    // rho_{00} = Sum_{k} |<0k|psi>|^2
    // rho_{11} = Sum_{k} |<1k|psi>|^2
    // rho_{01} = Sum_{k} <0k|psi> <psi|1k> = Sum_{k} c_{0k} * conj(c_{1k})

    // We can iterate through all states `i` where target bit is 0.
    // The corresponding state where target bit is 1 is `i | mask`.

    for (let i = 0; i < state.length; i++) {
        if ((i & mask) === 0) {
            // This is a state where target qubit is 0.
            // Let's call this index `idx0`.
            // The corresponding index where target qubit is 1 is `idx1`.
            const idx0 = i;
            const idx1 = i | mask;

            const c0 = state[idx0];
            const c1 = state[idx1];

            // Contribution to rho00: |c0|^2
            rho00 += magSq(c0);

            // Contribution to rho11: |c1|^2
            rho11 += magSq(c1);

            // Contribution to rho01: c0 * conj(c1)
            // c0 = a + bi, c1 = c + di
            // c0 * c1* = (a + bi)(c - di) = (ac + bd) + i(bc - ad)
            rho01_re += c0.re * c1.re + c0.im * c1.im;
            rho01_im += c0.im * c1.re - c0.re * c1.im;
        }
    }

    // Bloch vector components
    // x = 2 * Re(rho01)
    // y = -2 * Im(rho01)  (negated to match stateToBlochVector convention)
    // z = rho00 - rho11

    return {
        x: 2 * rho01_re,
        y: -2 * rho01_im,
        z: rho00 - rho11
    };
};
