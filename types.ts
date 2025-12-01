export interface Complex {
  re: number;
  im: number;
}

export interface QubitState {
  alpha: Complex; // Coefficient for |0>
  beta: Complex;  // Coefficient for |1>
  theta: number;  // Bloch sphere theta (0 to PI)
  phi: number;    // Bloch sphere phi (0 to 2*PI)
}

export enum GateType {
  H = 'H',
  X = 'X',
  Y = 'Y',
  Z = 'Z',
  S = 'S',
  T = 'T'
}

export enum MultiQubitGateType {
  CNOT = 'CNOT',
  SWAP = 'SWAP',
  CCNOT = 'CCNOT' // Toffoli
}

export type ComplexVector = Complex[];

export interface GateInfo {
  type: GateType;
  name: string;
  matrix: string[][]; // String representation for display
  description: string;
  color: string;
}

export const GATES: Record<GateType, GateInfo> = {
  [GateType.H]: {
    type: GateType.H,
    name: 'Hadamard (H门)',
    matrix: [['1/√2', '1/√2'], ['1/√2', '-1/√2']],
    description: '创建叠加态。将 |0⟩ 变换为 |+⟩，将 |1⟩ 变换为 |-⟩。通常用于量子算法的初始化步骤。',
    color: 'bg-cyan-500'
  },
  [GateType.X]: {
    type: GateType.X,
    name: 'Pauli-X (非门)',
    matrix: [['0', '1'], ['1', '0']],
    description: '比特翻转。绕 X 轴旋转 π (180度)。相当于经典逻辑中的 NOT 门。|0⟩ → |1⟩。',
    color: 'bg-rose-500'
  },
  [GateType.Y]: {
    type: GateType.Y,
    name: 'Pauli-Y',
    matrix: [['0', '-i'], ['i', '0']],
    description: '绕 Y 轴旋转 π。这是一个组合了比特翻转和相位变换的操作。|0⟩ → i|1⟩。',
    color: 'bg-green-500'
  },
  [GateType.Z]: {
    type: GateType.Z,
    name: 'Pauli-Z (相位门)',
    matrix: [['1', '0'], ['0', '-1']],
    description: '相位翻转。绕 Z 轴旋转 π。保持 |0⟩ 和 |1⟩ 的概率不变，但反转叠加态中的相对相位。',
    color: 'bg-yellow-500'
  },
  [GateType.S]: {
    type: GateType.S,
    name: 'S Gate (√Z门)',
    matrix: [['1', '0'], ['0', 'i']],
    description: '绕 Z 轴旋转 π/2 (90度)。它是 Z 门的平方根。',
    color: 'bg-purple-500'
  },
  [GateType.T]: {
    type: GateType.T,
    name: 'T Gate',
    matrix: [['1', '0'], ['0', 'e^(iπ/4)']],
    description: '绕 Z 轴旋转 π/4 (45度)。这是构建通用量子计算所需的关键门。',
    color: 'bg-orange-500'
  }
};

export const MULTI_GATES: Record<MultiQubitGateType, GateInfo> = {
  [MultiQubitGateType.CNOT]: {
    type: MultiQubitGateType.CNOT as any,
    name: 'CNOT (控制非门)',
    matrix: [
      ['1', '0', '0', '0'],
      ['0', '1', '0', '0'],
      ['0', '0', '0', '1'],
      ['0', '0', '1', '0']
    ],
    description: '控制非门。如果控制比特为 |1⟩，则翻转目标比特。',
    color: 'bg-indigo-500'
  },
  [MultiQubitGateType.SWAP]: {
    type: MultiQubitGateType.SWAP as any,
    name: 'SWAP (交换门)',
    matrix: [
      ['1', '0', '0', '0'],
      ['0', '0', '1', '0'],
      ['0', '1', '0', '0'],
      ['0', '0', '0', '1']
    ],
    description: '交换两个量子比特的状态。',
    color: 'bg-teal-500'
  },
  [MultiQubitGateType.CCNOT]: {
    type: MultiQubitGateType.CCNOT as any,
    name: 'Toffoli (CCNOT)',
    matrix: [
      ['1', '0', '0', '0', '0', '0', '0', '0'],
      ['0', '1', '0', '0', '0', '0', '0', '0'],
      ['0', '0', '1', '0', '0', '0', '0', '0'],
      ['0', '0', '0', '1', '0', '0', '0', '0'],
      ['0', '0', '0', '0', '1', '0', '0', '0'],
      ['0', '0', '0', '0', '0', '1', '0', '0'],
      ['0', '0', '0', '0', '0', '0', '0', '1'],
      ['0', '0', '0', '0', '0', '0', '1', '0']
    ],
    description: 'Toffoli 门。如果前两个控制比特都为 |1⟩，则翻转第三个目标比特。',
    color: 'bg-fuchsia-500'
  }
};