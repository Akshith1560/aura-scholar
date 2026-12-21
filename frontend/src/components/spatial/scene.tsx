"use client";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Group } from "three";
import { marks } from "../../plan";

class Boundary extends Component<
  { children: ReactNode; fallback: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fallback();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function FpsGovernor({ fallback }: { fallback: () => void }) {
  const { gl, setDpr } = useThree();
  const frames = useRef(0);
  useFrame((_, delta) => {
    if (delta > 0.2 || delta < 1 / 45) frames.current = 0;
    else if (++frames.current === 12) setDpr(1);
  });
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", fallback);
    return () => canvas.removeEventListener("webglcontextlost", fallback);
  }, [gl, fallback]);
  return null;
}
function Wheel({ angle }: { angle: number }) {
  const ring = useRef<Group>(null);
  const { gl, invalidate } = useThree();
  const [colors, setColors] = useState<string[]>([]);
  useEffect(() => {
    const read = () => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      const css = getComputedStyle(document.documentElement);
      setColors(
        marks.map((_, i) => {
          ctx.fillStyle = css.getPropertyValue("--tone-" + i);
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
          return "rgb(" + r + "," + g + "," + b + ")";
        }),
      );
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const tween = gsap.fromTo(
      ring.current!.rotation,
      { x: -0.48 },
      {
        x: 0.12,
        ease: "none",
        onUpdate: invalidate,
        scrollTrigger: {
          trigger: gl.domElement,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [gl, invalidate]);
  const total = marks.reduce<number>((a, b) => a + b, 0);
  return (
    <group ref={ring}>
      <group rotation-z={(angle * Math.PI) / 180}>
        {marks.map((m, i) => {
          const arc = (2 * Math.PI * m) / total;
          const start =
            (marks.slice(0, i).reduce<number>((a, b) => a + b, 0) *
              2 *
              Math.PI) /
            total;
          return (
            <mesh key={i} rotation-z={Math.PI / 2 - start - arc + 0.018}>
              <torusGeometry args={[1.45, 0.31, 32, 96, arc - 0.036]} />
              <meshPhysicalMaterial
                color={colors[i] || "#a8bcfa"}
                roughness={0.24}
                clearcoat={1}
                transmission={0.12}
                thickness={0.3}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
export default function Scene({
  angle,
  fallback,
}: {
  angle: number;
  fallback: () => void;
}) {
  return (
    <Boundary fallback={fallback}>
      <Canvas
        frameloop="demand"
        camera={{ position: [0, 0, 6], fov: 36 }}
        dpr={[1, matchMedia("(max-width: 700px)").matches ? 1.5 : 2]}
      >
        <ambientLight intensity={1.5} />
        <directionalLight position={[3, 5, 6]} intensity={2.2} />
        <directionalLight
          position={[-4, -1, 2]}
          color="#c9dfff"
          intensity={1.2}
        />
        <FpsGovernor fallback={fallback} />
        <Wheel angle={angle} />
        <OrbitControls
          key={angle}
          enableZoom={false}
          enablePan={false}
          enableDamping={false}
          minPolarAngle={0.65}
          maxPolarAngle={2.4}
        />
      </Canvas>
    </Boundary>
  );
}
