import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Line } from '@react-three/drei';
import * as THREE from 'three';

interface ASTNode {
  id: string;
  label: string;
  sublabel: string;
  type: 'root' | 'group' | 'rule' | 'action';
  position: [number, number, number];
  color: string;
  active?: boolean;
}

const astNodes: ASTNode[] = [
  {
    id: 'root',
    label: 'GROUP [ALL]',
    sublabel: 'Root Evaluator',
    type: 'root',
    position: [0, 2.2, 0],
    color: '#0A0A0A',
    active: true,
  },
  {
    id: 'rule1',
    label: 'RULE [Q1 == "Enterprise"]',
    sublabel: 'Plan tier check',
    type: 'rule',
    position: [-2.6, 0.4, 0.4],
    color: '#737373',
    active: true,
  },
  {
    id: 'group2',
    label: 'GROUP [ANY]',
    sublabel: 'Nested Disjunction',
    type: 'group',
    position: [1.8, 0.6, -0.4],
    color: '#0A0A0A',
    active: true,
  },
  {
    id: 'rule2a',
    label: 'RULE [Q2 >= 50 Seats]',
    sublabel: 'Volume criterion',
    type: 'rule',
    position: [0.6, -1.2, 0.8],
    color: '#A3A3A3',
    active: false,
  },
  {
    id: 'rule2b',
    label: 'RULE [Q3 == "SOC-2 Required"]',
    sublabel: 'Compliance criterion',
    type: 'rule',
    position: [3.0, -1.1, -0.6],
    color: '#737373',
    active: true,
  },
  {
    id: 'action',
    label: 'THEN: SHOW Q4',
    sublabel: 'Custom SLA Addendum',
    type: 'action',
    position: [0.1, -2.5, 0.2],
    color: '#0A0A0A',
    active: true,
  },
];

const connections: [string, string][] = [
  ['root', 'rule1'],
  ['root', 'group2'],
  ['group2', 'rule2a'],
  ['group2', 'rule2b'],
  ['rule1', 'action'],
  ['rule2b', 'action'],
];

function NodeMesh({
  node,
  selectedId,
  onSelect,
}: {
  node: ASTNode;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const isSelected = selectedId === node.id;

  return (
    <group position={node.position}>
      {/* Flat-shaded monochrome geometric shape */}
      {node.type === 'root' || node.type === 'group' ? (
        <mesh
          ref={meshRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <octahedronGeometry args={[0.34, 0]} />
          <meshStandardMaterial
            color={isSelected ? '#0A0A0A' : node.color}
            roughness={0.6}
            metalness={0.1}
            flatShading
          />
        </mesh>
      ) : (
        <mesh
          ref={meshRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <boxGeometry args={[0.48, 0.48, 0.48]} />
          <meshStandardMaterial
            color={isSelected ? '#0A0A0A' : node.color}
            roughness={0.6}
            metalness={0.1}
            flatShading
          />
        </mesh>
      )}

      {/* Pill-shaped HTML label */}
      <Html
        distanceFactor={7.5}
        center
        position={[0, node.type === 'root' ? 0.55 : -0.55, 0]}
        className="pointer-events-auto select-none"
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
          }}
          className={`px-3 py-1.5 text-left rounded-full text-[11px] leading-tight border transition-all shadow-xs ${
            isSelected
              ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
              : 'bg-white text-neutral-900 border-neutral-200 hover:border-neutral-400'
          }`}
          style={{ whiteSpace: 'nowrap' }}
        >
          <div className="font-semibold">{node.label}</div>
          <div className={`text-[9px] ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
            {node.sublabel}
          </div>
        </button>
      </Html>
    </group>
  );
}

function Connections() {
  return (
    <group>
      {connections.map(([fromId, toId], idx) => {
        const from = astNodes.find((n) => n.id === fromId)!;
        const to = astNodes.find((n) => n.id === toId)!;
        const isActive = from.active && to.active;

        return (
          <Line
            key={idx}
            points={[from.position, to.position]}
            color={isActive ? '#0A0A0A' : '#D4D4D8'}
            lineWidth={1.5}
          />
        );
      })}
    </group>
  );
}

function Scene({
  selectedId,
  onSelect,
  isPaused,
}: {
  selectedId: string | null;
  onSelect: (id: string) => void;
  isPaused: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!isPaused && groupRef.current && !selectedId) {
      groupRef.current.rotation.y += delta * 0.12;
    }
  });

  return (
    <group ref={groupRef}>
      <Connections />
      {astNodes.map((node) => (
        <NodeMesh
          key={node.id}
          node={node}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

export const LogicNodeGraph3D: React.FC<{ className?: string }> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>('root');
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setInView(entries[0].isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const selectedNode = astNodes.find((n) => n.id === selectedId);

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-3xl border border-neutral-200/80 bg-white shadow-sm overflow-hidden ${className}`}
    >
      {/* Header bar / technical indicator */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 bg-neutral-50/50 text-neutral-900">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-neutral-900" />
          <span className="text-xs uppercase tracking-wider font-semibold text-neutral-800">
            AST Logic Graph
          </span>
        </div>
        <div className="text-xs text-neutral-400">
          Click nodes to inspect · Drag to rotate
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="w-full h-[380px] cursor-grab active:cursor-grabbing bg-white">
        <Canvas
          camera={{ position: [0, 0.5, 6.2], fov: 45 }}
          frameloop={inView ? 'always' : 'never'}
        >
          <color attach="background" args={['#FFFFFF']} />
          <ambientLight intensity={1.5} />
          <directionalLight position={[5, 10, 5]} intensity={1.0} />
          <directionalLight position={[-5, -5, -5]} intensity={0.5} />
          <Scene
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
            isPaused={!inView}
          />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={(3 * Math.PI) / 4}
          />
        </Canvas>
      </div>

      {/* Node Inspector Drawer */}
      <div className="px-6 py-4 border-t border-neutral-100 bg-neutral-50/50 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-neutral-500 uppercase text-[11px] tracking-wider">
            Inspecting Node:
          </span>
          {selectedNode ? (
            <span className="font-semibold text-neutral-900 bg-white px-3 py-1 rounded-full border border-neutral-200 shadow-xs">
              {selectedNode.label}
            </span>
          ) : (
            <span className="text-neutral-400 italic">None (click any node in graph)</span>
          )}
        </div>

        <div className="text-xs text-neutral-500">
          Resolution:{' '}
          <span className="text-neutral-900 font-semibold">
            {selectedNode?.active ? 'Branch Active (True)' : 'Bypassed (False)'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default LogicNodeGraph3D;
