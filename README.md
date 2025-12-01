# 量子可视化工具 Quantum Visualization Tool

<div align="center">

本项目由Gemini辅助开发

一个交互式量子门可视化工具，帮助理解量子计算中的单量子比特门和多量子比特门操作。

[在线演示](https://YOUR_USERNAME.github.io/Quantum-Visualization-Tool/) | [报告问题](https://github.com/YOUR_USERNAME/Quantum-Visualization-Tool/issues)

</div>

## ✨ 功能特性

### 单量子比特门可视化

- **布洛赫球 3D 可视化**：实时显示量子态在布洛赫球上的位置
- **交互式操作**：通过拖拽直接操作量子态
- **物理动画**：基于物理的旋转动画，展示门操作的实际效果
- **支持的量子门**：H、X、Y、Z、S、T 门
- **状态跟踪**：显示前后状态对比和概率分布
- **矩阵计算过程**：清晰展示门操作的矩阵计算

### 多量子比特门可视化

- **多比特系统**：支持 2 量子比特和 3 量子比特系统
- **个体布洛赫球**：为每个量子比特显示独立的布洛赫球
- **纠缠态可视化**：混合态通过球内向量（长度 < 1）直观显示
- **多比特门**：CNOT、SWAP、Toffoli (CCNOT) 门
- **单比特门控制**：在多比特系统中独立控制每个量子比特
- **概率分布**：实时显示所有基态的概率

## 🎮 使用方法

### 单量子比特模式

1. 点击量子门按钮应用门操作
2. 观察布洛赫球上的状态变化
3. 查看概率分布和矩阵计算过程
4. 直接拖拽布洛赫球修改量子态

### 多量子比特模式

1. 选择 2 比特或 3 比特系统
2. 点击多比特门（CNOT、SWAP、CCNOT）
3. 为每个量子比特应用单比特门
4. 观察纠缠态的可视化效果

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 本地开发

```bash
npm run dev
```

访问 `http://localhost:3003`

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 🏗️ 技术栈

- **框架**：React 18 + TypeScript
- **构建工具**：Vite
- **样式**：Tailwind CSS
- **3D 可视化**：自定义 SVG 渲染引擎
- **部署**：GitHub Pages + GitHub Actions

## 📐 核心概念

### 布洛赫球表示

量子比特可以表示为布洛赫球上的一个点：

- **|0⟩** 态：北极（+Z 方向）
- **|1⟩** 态：南极（-Z 方向）  
- **|+⟩** 态：+X 方向
- **|-⟩** 态：-X 方向
- **|+i⟩** 态：+Y 方向
- **|-i⟩** 态：-Y 方向

### 量子门

- **Hadamard (H)**：创建叠加态
- **Pauli-X**: 比特翻转（量子 NOT 门）
- **Pauli-Y**：Y 轴旋转
- **Pauli-Z**：相位翻转  
- **S 门**：+π/2 相位门（逆时针旋转）
- **T 门**：+π/4 相位门（逆时针旋转）

### 多比特门

- **CNOT**：控制非门，用于创建纠缠
- **SWAP**：交换两个量子比特的状态
- **Toffoli (CCNOT)**：三量子比特控制门

### 量子纠缠

当量子比特纠缠时，个体量子比特处于混合态：

- 布洛赫向量长度 < 1（位于球内部）
- 向量变为紫色，显示"量子纠缠"标签
- 无法用纯态描述单个量子比特

## 📁 项目结构

```
pages/
├── components/          # React 组件
│   ├── BlochSphere.tsx # 布洛赫球可视化
│   ├── GateControl.tsx # 量子门控制面板
│   └── MultiQubitView.tsx # 多量子比特视图
├── utils/              # 工具函数
│   ├── math.ts         # 数学计算（复数、向量、旋转）
│   └── multiQubitMath.ts # 多比特量子计算
├── types.ts            # TypeScript 类型定义
├── App.tsx             # 主应用组件
└── index.html          # HTML 入口
```

## 🎯 特色功能

### 精确的物理模拟

- 使用 Rodrigues 旋转公式实现精确的 3D 旋转
- 正确的量子态到布洛赫向量转换
- 遵循量子力学的幺正演化

### 混合态可视化

- 通过偏密度矩阵计算个体量子比特状态
- 可视化纠缠度（布洛赫向量长度）
- 动态纠缠检测和提示

### 用户体验优化

- 流畅的动画过渡
- 响应式设计（支持移动设备）
- 直观的交互反馈
- 详细的计算过程展示

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

本项目采用 [MIT](LICENSE) 许可证。

## 🙏 致谢

本项目使用的量子计算可视化灵感来源于：

- IBM Quantum Experience
- Quirk Quantum Circuit Simulator
- Quantum Computing Playground

---

<div align="center">
Made with ❤️ for Quantum Computing Education
</div>
