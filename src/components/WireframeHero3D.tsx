import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const WireframeMesh: React.FC<{ mousePos: { x: number; y: number }; scrollY: number }> = ({ mousePos, scrollY }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetRotation = useRef({ x: 0, y: 0 });

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    // Continuous auto-rotation
    meshRef.current.rotation.y += delta * 0.15;
    meshRef.current.rotation.x += delta * 0.08;

    // Subtle parallax tilt towards mouse position
    targetRotation.current.x = mousePos.y * 0.15;
    targetRotation.current.y = mousePos.x * 0.15;

    meshRef.current.rotation.x += (targetRotation.current.x - meshRef.current.rotation.x) * 0.05;
    meshRef.current.rotation.z += (targetRotation.current.y - meshRef.current.rotation.z) * 0.05;

    // Scroll parallax position shift
    meshRef.current.position.y = -scrollY * 0.0008;
    meshRef.current.scale.setScalar(1 + scrollY * 0.0002);
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0]}>
      {/* Low-poly icosahedron geometry */}
      <icosahedronGeometry args={[2.2, 1]} />
      {/* Flat schematic CAD wireframe material */}
      <meshBasicMaterial
        color="#C8FF00"
        wireframe={true}
        transparent={true}
        opacity={0.22}
      />
    </mesh>
  );
};

export const WireframeHero3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize mouse coordinates from -1 to +1
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      setMousePos({ x, y });
    };

    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('scroll', handleScroll, { passive: true });

    // IntersectionObserver to pause R3F when offscreen
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      if (containerRef.current) observer.unobserve(containerRef.current);
    };
  }, []);

  return (
    <div ref={containerRef} className="w-full h-[380px] md:h-[480px] relative overflow-hidden pointer-events-none">
      {isVisible && (
        <Canvas
          camera={{ position: [0, 0, 6], fov: 45 }}
          style={{ background: 'transparent' }}
          gl={{ antialias: true, alpha: true }}
        >
          <WireframeMesh mousePos={mousePos} scrollY={scrollY} />
        </Canvas>
      )}
    </div>
  );
};
