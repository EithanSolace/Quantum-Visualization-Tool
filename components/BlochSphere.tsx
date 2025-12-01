import React, { useEffect, useRef, useState } from 'react';
import { project3DTo2D, stateToBlochVector, rotateVector, getGateRotation, cartesianToSpherical, unproject2DTo3D, sphericalToState } from '../utils/math';
import { QubitState, GateType } from '../types';

interface BlochSphereProps {
  qubitState: QubitState;
  size: number;
  lastGate: GateType | null;
  onStateChange: (newState: QubitState) => void;
  blochVector?: { x: number, y: number, z: number }; // Optional direct vector input
}

const BlochSphere: React.FC<BlochSphereProps> = ({ qubitState, size, lastGate, onStateChange, blochVector }) => {
  const [displayVector, setDisplayVector] = useState({ x: 0, y: 0, z: 1 });
  const isDragging = useRef(false);

  // Use a ref to store the "starting point" for the next animation
  const animationStartVec = useRef({ x: 0, y: 0, z: 1 });
  const progressRef = useRef(1);
  const requestRef = useRef<number>(0);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.35;

  // Animation Loop
  useEffect(() => {
    // If user is dragging, do not run animation logic
    if (isDragging.current) {
      return;
    }

    const target = blochVector || stateToBlochVector(qubitState.alpha, qubitState.beta);
    const rotation = getGateRotation(lastGate);

    const startTime = performance.now();
    const duration = 1000;

    // We animate from the CURRENT display vector
    const startVec = { ...displayVector };

    const animate = (time: number) => {
      // If dragging started during animation, stop immediately
      if (isDragging.current) return;

      const elapsed = time - startTime;
      const t = Math.min(1, elapsed / duration);

      // Ease out cubic
      const ease = 1 - Math.pow(1 - t, 3);

      let currentVec;

      if (lastGate && !blochVector) {
        // Physically accurate rotation around the gate's axis
        // Only applicable if we are tracking a pure state evolution via gates
        // If blochVector is provided (e.g. mixed state), we just interpolate linearly
        currentVec = rotateVector(
          startVec.x, startVec.y, startVec.z,
          rotation.axis.x, rotation.axis.y, rotation.axis.z,
          rotation.angle * ease
        );
      } else {
        // Linear interpolation for resets, manual jumps, or mixed state updates
        currentVec = {
          x: startVec.x + (target.x - startVec.x) * ease,
          y: startVec.y + (target.y - startVec.y) * ease,
          z: startVec.z + (target.z - startVec.z) * ease
        };

        // Normalize ONLY if we are not using an explicit blochVector (which might be mixed/shorter)
        if (!blochVector) {
          const len = Math.sqrt(currentVec.x * currentVec.x + currentVec.y * currentVec.y + currentVec.z * currentVec.z);
          if (len > 0) {
            currentVec.x /= len;
            currentVec.y /= len;
            currentVec.z /= len;
          }
        }
      }

      setDisplayVector(currentVec);
      progressRef.current = t;

      if (t < 1) {
        requestRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayVector(target);
        animationStartVec.current = target;
      }
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qubitState, lastGate, blochVector]);

  // Interaction Handlers
  const handlePointerDown = (e: React.PointerEvent<SVGCircleElement>) => {
    e.preventDefault();
    e.stopPropagation();
    isDragging.current = true;
    (e.target as Element).setPointerCapture(e.pointerId);
    updateFromPointer(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGCircleElement>) => {
    if (!isDragging.current) return;
    e.preventDefault();
    updateFromPointer(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGCircleElement>) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    (e.target as Element).releasePointerCapture(e.pointerId);
  };

  const updateFromPointer = (x: number, y: number) => {
    // 1. Calculate 3D position from mouse
    const vec3 = unproject2DTo3D(x, y, radius, cx, cy);

    // 2. Update Visuals immediately
    setDisplayVector(vec3);

    // 3. Update App State
    const { theta, phi } = cartesianToSpherical(vec3.x, vec3.y, vec3.z);
    const newState = sphericalToState(theta, phi);
    onStateChange(newState);
  };


  // Helper to draw structure with depth sorting
  const getWireframePaths = () => {
    const segmentsFront: string[] = [];
    const segmentsBack: string[] = [];

    const addPath = (points3D: { x: number, y: number, z: number }[]) => {
      const projected = points3D.map(p => project3DTo2D(p.x, p.y, p.z, radius, cx, cy));

      for (let i = 0; i < projected.length - 1; i++) {
        const p1 = projected[i];
        const p2 = projected[i + 1];
        const avgDepth = (p1.depth + p2.depth) / 2;

        const d = `M ${p1.x},${p1.y} L ${p2.x},${p2.y}`;
        if (avgDepth > 0) {
          segmentsBack.push(d);
        } else {
          segmentsFront.push(d);
        }
      }
    };

    // Equator
    const eqPoints = [];
    for (let i = 0; i <= 60; i++) {
      const angle = (i / 60) * 2 * Math.PI;
      eqPoints.push({ x: Math.cos(angle), y: Math.sin(angle), z: 0 });
    }
    addPath(eqPoints);

    // Meridian 0 (X-Z)
    const m1Points = [];
    for (let i = 0; i <= 60; i++) {
      const angle = (i / 60) * 2 * Math.PI;
      m1Points.push({ x: Math.sin(angle), y: 0, z: Math.cos(angle) });
    }
    addPath(m1Points);

    // Meridian 90 (Y-Z)
    const m2Points = [];
    for (let i = 0; i <= 60; i++) {
      const angle = (i / 60) * 2 * Math.PI;
      m2Points.push({ x: 0, y: Math.sin(angle), z: Math.cos(angle) });
    }
    addPath(m2Points);

    return { segmentsFront, segmentsBack };
  };

  const { segmentsFront, segmentsBack } = getWireframePaths();

  // Project vector tip
  const tip = project3DTo2D(displayVector.x, displayVector.y, displayVector.z, radius, cx, cy);
  const origin = project3DTo2D(0, 0, 0, radius, cx, cy);

  // Axes labels positions
  const labelOffset = 1.15;
  const labelOffsetFar = 1.25;
  const zTop = project3DTo2D(0, 0, labelOffset, radius, cx, cy);
  const zBot = project3DTo2D(0, 0, -labelOffset, radius, cx, cy);
  const xFront = project3DTo2D(labelOffset, 0, 0, radius, cx, cy);
  const xBack = project3DTo2D(-labelOffset, 0, 0, radius, cx, cy);
  const ySide = project3DTo2D(0, labelOffset, 0, radius, cx, cy);

  // Axis letters
  const zAxisLabel = project3DTo2D(0, 0, labelOffsetFar + 0.1, radius, cx, cy);
  const xAxisLabel = project3DTo2D(labelOffsetFar + 0.1, 0, 0, radius, cx, cy);
  const yAxisLabel = project3DTo2D(0, labelOffsetFar + 0.1, 0, radius, cx, cy);

  // Rotation Axis
  let axisEl = null;
  if (lastGate && progressRef.current < 1 && !isDragging.current) {
    const rot = getGateRotation(lastGate);
    const axisStart = project3DTo2D(-rot.axis.x * 1.3, -rot.axis.y * 1.3, -rot.axis.z * 1.3, radius, cx, cy);
    const axisEnd = project3DTo2D(rot.axis.x * 1.3, rot.axis.y * 1.3, rot.axis.z * 1.3, radius, cx, cy);
    axisEl = (
      <g>
        <line x1={axisStart.x} y1={axisStart.y} x2={axisEnd.x} y2={axisEnd.y} stroke="#f59e0b" strokeWidth="2" strokeDasharray="4 2" />
      </g>
    );
  }

  const spherical = cartesianToSpherical(displayVector.x, displayVector.y, displayVector.z);

  // Check for entanglement (mixed state) -> Vector length < 1
  // Use the provided blochVector if available (actual state), not the animated displayVector
  const checkVector = blochVector || displayVector;
  const vecLength = Math.sqrt(checkVector.x * checkVector.x + checkVector.y * checkVector.y + checkVector.z * checkVector.z);
  const isEntangled = vecLength < 0.99;
  const vectorColor = isEntangled ? "#a855f7" : "#ef4444"; // Purple if entangled, Red if pure

  return (
    <div className="relative flex flex-col items-center select-none">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible touch-none">
        <defs>
          <radialGradient id="sphereGrad" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#e2e8f0" stopOpacity="1" />
          </radialGradient>
          <marker id="arrowHead" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill={vectorColor} />
          </marker>
          <marker id="arrowHeadEntangled" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#a855f7" />
          </marker>
        </defs>

        {/* Sphere Background */}
        <circle cx={cx} cy={cy} r={radius} fill="url(#sphereGrad)" stroke={isEntangled ? "#d8b4fe" : "#cbd5e1"} strokeWidth={isEntangled ? 2 : 1} />

        {/* Backside Wireframe */}
        <g stroke="#94a3b8" strokeWidth="1" fill="none" opacity="0.2" className="pointer-events-none">
          {segmentsBack.map((d, i) => <path key={`b-${i}`} d={d} strokeDasharray="3 3" />)}
        </g>

        {/* Internal Axes */}
        <g className="pointer-events-none">
          <line x1={project3DTo2D(0, 0, -1, radius, cx, cy).x} y1={project3DTo2D(0, 0, -1, radius, cx, cy).y}
            x2={zTop.x} y2={zTop.y} stroke="#cbd5e1" strokeWidth="1" />
          <line x1={origin.x} y1={origin.y} x2={xFront.x} y2={xFront.y} stroke="#cbd5e1" strokeWidth="1" />
          <line x1={origin.x} y1={origin.y} x2={ySide.x} y2={ySide.y} stroke="#cbd5e1" strokeWidth="1" />
          {/* Negative X Axis (Back) */}
          <line x1={origin.x} y1={origin.y} x2={xBack.x} y2={xBack.y} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 2" />
        </g>

        {/* Front Wireframe */}
        <g stroke="#94a3b8" strokeWidth="1.5" fill="none" opacity="0.4" className="pointer-events-none">
          {segmentsFront.map((d, i) => <path key={`f-${i}`} d={d} />)}
        </g>

        {/* State Labels */}
        <g className="pointer-events-none select-none">
          <text x={zTop.x} y={zTop.y} textAnchor="middle" dominantBaseline="middle" className="text-xs fill-slate-500 font-bold">|0⟩</text>
          <text x={zBot.x} y={zBot.y} textAnchor="middle" dominantBaseline="middle" className="text-xs fill-slate-400">|1⟩</text>
          <text x={xFront.x} y={xFront.y} textAnchor="middle" dominantBaseline="middle" className="text-xs fill-slate-500 font-bold">|+⟩</text>
          <text x={xBack.x} y={xBack.y} textAnchor="middle" dominantBaseline="middle" className="text-xs fill-slate-400 font-bold">|-⟩</text>

          {/* Axis Labels (x, y, z) */}
          <text x={zAxisLabel.x} y={zAxisLabel.y} textAnchor="middle" className="text-sm fill-slate-800 font-serif italic font-bold">z</text>
          <text x={xAxisLabel.x} y={xAxisLabel.y} textAnchor="middle" className="text-sm fill-slate-800 font-serif italic font-bold">x</text>
          <text x={yAxisLabel.x} y={yAxisLabel.y} textAnchor="middle" className="text-sm fill-slate-800 font-serif italic font-bold">y</text>
        </g>

        {/* Rotation Axis */}
        {axisEl}

        {/* State Vector */}
        <line
          x1={origin.x} y1={origin.y}
          x2={tip.x} y2={tip.y}
          stroke={vectorColor}
          strokeWidth="3"
          markerEnd={isEntangled ? "url(#arrowHeadEntangled)" : "url(#arrowHead)"}
          strokeLinecap="round"
          className="pointer-events-none"
        />

        {/* Vector Origin Dot */}
        <circle cx={origin.x} cy={origin.y} r={3} fill={vectorColor} className="pointer-events-none" />

        {/* Interactive Overlay */}
        <circle
          cx={cx} cy={cy} r={radius * 1.1}
          fill="transparent"
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />

      </svg>

      {/* Coordinates / Status */}
      <div className={`mt-2 backdrop-blur px-4 py-2 rounded-full border shadow-sm text-xs font-mono flex gap-4 transition-colors
          ${isEntangled ? "bg-purple-50 border-purple-200 text-purple-700" : "bg-white/80 border-slate-200 text-slate-600"}
      `}>
        {isEntangled ? (
          <div className="font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
            量子纠缠 (Mixed)
          </div>
        ) : (
          <>
            <div>θ: {(spherical.theta / Math.PI).toFixed(2)}π</div>
            <div>ϕ: {(spherical.phi / Math.PI).toFixed(2)}π</div>
          </>
        )}
      </div>
    </div>
  );
};

export default BlochSphere;