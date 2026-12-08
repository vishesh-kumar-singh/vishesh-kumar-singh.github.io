import React, { useEffect, useRef, useMemo, useState } from 'react';
import * as THREE from 'three';
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent } from 'framer-motion';
import Lenis from 'lenis';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Points, PointMaterial, Html } from '@react-three/drei';
import { Mail, FileText, Code2, User, ChevronRight, Brain, Cpu, Rocket, Terminal, Layers, Star, Award, Zap, Camera, X, Sparkles, Heart } from 'lucide-react';
import BlogPage from './BlogPage.jsx';
import { renderInlineMarkdown } from './renderInlineMarkdown.jsx';
import BlogsUniversePage from './BlogsUniversePage.jsx';
import PinnedFragmentsBoard from './PinnedFragmentsBoard.jsx';
import AdminPage from './AdminPage.jsx';
import { getAllBlogs, getFeaturedBlogs } from './blogUtils.js';
import { getBlogCardTheme } from './blogThemes.js';
import { BlogBadgeIcon } from './BlogBadgeIcon.jsx';

// ==========================================
// 1. The Dive-In Hero (3D Network & Camera)
// ==========================================
function NetworkParticles() {
  const ref = useRef();
  
  // We need initial positions for the physics spring-back
  const [positions, initialPositions] = useMemo(() => {
    // Reduced particle count slightly to ensure 60fps with CPU physics
    const count = 5000;
    const pos = new Float32Array(count * 3);
    const init = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 200;
      const y = (Math.random() - 0.5) * 200;
      const z = (Math.random() - 0.5) * 200;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      init[i * 3] = x; init[i * 3 + 1] = y; init[i * 3 + 2] = z;
    }
    return [pos, init];
  }, []);

  useFrame((state, delta) => {
    if (!ref.current) return;
    
    // Slower rotation
    ref.current.rotation.x -= delta / 50;
    ref.current.rotation.y -= delta / 40;

    // Convert mouse to world position slightly in front of the camera
    const vec = new THREE.Vector3(state.mouse.x, state.mouse.y, 0.5);
    vec.unproject(state.camera);
    const dir = vec.sub(state.camera.position).normalize();
    const distance = 25; // 25 units in front of camera
    const cursorWorld = state.camera.position.clone().add(dir.multiplyScalar(distance));
    
    // Convert cursor world pos to local pos of the rotating particle group
    ref.current.worldToLocal(cursorWorld);
    
    const posArray = ref.current.geometry.attributes.position.array;
    
    // Forcefield parameters
    const forceRadius = 15;
    const forceRadiusSq = forceRadius * forceRadius;
    const repulsionStrength = 2.0;
    const springBack = 0.05;

    for (let i = 0; i < 5000; i++) {
        const i3 = i * 3;
        const px = posArray[i3];
        const py = posArray[i3 + 1];
        const pz = posArray[i3 + 2];
        
        const dx = px - cursorWorld.x;
        const dy = py - cursorWorld.y;
        const dz = pz - cursorWorld.z;
        const distSq = dx*dx + dy*dy + dz*dz;
        
        // Repulse particles away from cursor
        if (distSq < forceRadiusSq) {
            const dist = Math.sqrt(distSq);
            const force = (forceRadius - dist) / forceRadius * repulsionStrength;
            posArray[i3] += (dx / dist) * force;
            posArray[i3 + 1] += (dy / dist) * force;
            posArray[i3 + 2] += (dz / dist) * force;
        }
        
        // Always spring back to initial position slowly
        posArray[i3] += (initialPositions[i3] - posArray[i3]) * springBack;
        posArray[i3 + 1] += (initialPositions[i3 + 1] - posArray[i3 + 1]) * springBack;
        posArray[i3 + 2] += (initialPositions[i3 + 2] - posArray[i3 + 2]) * springBack;
    }
    
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <group rotation={[0, 0, Math.PI / 4]}>
      <Points ref={ref} positions={positions} stride={3} frustumCulled={false}>
        <PointMaterial transparent color="#8b5cf6" size={0.4} sizeAttenuation={true} depthWrite={false} opacity={0.4} />
      </Points>
    </group>
  );
}

function CustomCursor() {
  const [mousePosition, setMousePosition] = useState({ x: -100, y: -100 });
  const [isHovering, setIsHovering] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      (window.matchMedia && !window.matchMedia('(hover: hover)').matches)
    );
  });

  useEffect(() => {
    // If device is primarily touch or lacks fine pointer / hover, disable custom cursor
    if (
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      (window.matchMedia && !window.matchMedia('(hover: hover)').matches)
    ) {
      setIsTouchDevice(true);
      return;
    }

    const handleTouchStart = () => {
      setIsTouchDevice(true);
      setIsVisible(false);
    };

    const updateMousePosition = (e) => {
      // Ignore touch-synthesized mouse events
      if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      setMousePosition({ x: e.clientX, y: e.clientY });
      if (!isVisible) setIsVisible(true);
    };
    
    const handleMouseOver = (e) => {
      if (e.target.tagName?.toLowerCase() === 'a' || e.target.tagName?.toLowerCase() === 'button' || e.target.closest('a') || e.target.closest('button')) {
        setIsHovering(true);
      } else {
        setIsHovering(false);
      }
    };

    const handleMouseLeave = (e) => {
      if (e.clientY <= 0 || e.clientX <= 0 || (e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)) {
        setIsVisible(false);
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("mousemove", updateMousePosition);
    window.addEventListener("mouseover", handleMouseOver);
    document.addEventListener("mouseleave", handleMouseLeave);
    
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("mousemove", updateMousePosition);
      window.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [isVisible]);

  if (isTouchDevice) return null;

  return (
    <>
      <motion.div
        className="hidden md:block fixed top-0 left-0 w-3 h-3 bg-white rounded-full pointer-events-none z-[9999] shadow-[0_0_15px_rgba(255,255,255,0.9)]"
        animate={{
          x: mousePosition.x - 6,
          y: mousePosition.y - 6,
          scale: isVisible ? (isHovering ? 0 : 1) : 0,
          opacity: isVisible ? 1 : 0
        }}
        transition={{ type: "tween", ease: "backOut", duration: 0.1 }}
      />
      <motion.div
        className="hidden md:block fixed top-0 left-0 w-10 h-10 border-2 border-orange-400/90 rounded-full pointer-events-none z-[9998] bg-orange-500/20 shadow-[0_0_20px_rgba(249,115,22,0.6)] backdrop-blur-[2px]"
        animate={{
          x: mousePosition.x - 20,
          y: mousePosition.y - 20,
          scale: isVisible ? (isHovering ? 1.5 : 1) : 0.5,
          opacity: isVisible ? 1 : 0
        }}
        transition={{ type: "spring", stiffness: 150, damping: 25, mass: 0.8 }}
      />
    </>
  );
}

function CameraController({ scrollYProgress }) {
  const { camera } = useThree();
  
  useFrame(() => {
    // Dive into the network from z=5 to z=-80 as you scroll down
    const z = THREE.MathUtils.lerp(5, -80, scrollYProgress.get());
    camera.position.z = z;
  });
  return null;
}

// ==========================================
// 2. Horizontal Timeline (Experience)
// ==========================================
const experiences = [
  {
    id: 1,
    title: "Undergraduate Research Assistant",
    meta: "Jul'26 – Present | MILAP Lab, IIT Kanpur",
    submeta: "Prof. Sayak Ray Chowdhury",
    icon: <Brain className="w-8 h-8 text-purple-400" />,
    points: [
      "Formulated Anytime-Valid sequential tests to improve the efficiency of test-time alignment within the BoN framework, providing provable error guarantees for early stopping criteria.",
      "Paper submitted to ICLR 2027."
    ]
  },
  {
    id: 2,
    title: "Research Intern (SURGE Program)",
    meta: "May'26 – Jul'26 | MILAP Lab, IIT Kanpur",
    submeta: "Prof. Sayak Ray Chowdhury",
    icon: <Cpu className="w-8 h-8 text-blue-400" />,
    points: [
      "Exploited Best-of-N (BoN) strategies for test-time alignment in LLMs as an alternative to standard RLHF pipelines. Invented Reward Weighted Self Consistency improving performance over standard BoN by up to 10% and SPRT-RWSC for early stopping of candidates generation reducing budgets by up to 65%."
    ]
  },
  {
    id: 3,
    title: "Reinforcement Learning Research Intern",
    meta: "Jun'26 – Aug'26 | Wadhwani School of AI & Intelligent Systems, IIT Kanpur",
    submeta: "Prof. Shakti Singh Gupta",
    icon: <Rocket className="w-8 h-8 text-emerald-400" />,
    points: [
      "Integrated missing NERO robot support in Robosuite for data collection to train baseline imitation learning policy. Implementing the Beyond Action Residuals framework in simulation using Robosuite for AgileX NERO arm. Handling the Sim-to-Real transition from trained simulation-based policy to the real NERO hardware."
    ]
  },
  {
    id: 4,
    title: "Coordinator",
    meta: "April'26 - Present | Brain and Cognitive Science Club, IIT Kanpur",
    icon: <User className="w-8 h-8 text-orange-400" />,
    points: [
      "Leading a team of 30 secretaries for participation in competitions and handling events. Leading 1 competition (AIMO-Interpretability Challenge, NeurIPS 2026) with a total of 10 team members and managing a research project with 8 secretaries on the team."
    ]
  }
];

function ExperienceTimeline() {
  const targetRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: targetRef });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-75%"]);

  return (
    <section ref={targetRef} className="relative h-[400vh] z-10 pointer-events-none">
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden pointer-events-auto">
        
        {/* Glowing connecting line */}
        <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-800 -translate-y-1/2 z-0">
          <motion.div 
            className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-emerald-500 shadow-[0_0_20px_rgba(139,92,246,0.8)]"
            style={{ scaleX: scrollYProgress, transformOrigin: 'left' }}
          />
        </div>

        <motion.div style={{ x }} className="flex gap-24 px-[20vw] relative z-20 items-center h-full">
          {experiences.map((exp) => (
            <motion.div 
              key={exp.id} 
              initial={{ rotateX: 90, opacity: 0, scale: 0.8 }}
              whileInView={{ rotateX: 0, opacity: 1, scale: 1 }}
              viewport={{ rootMargin: "-20%" }}
              transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
              className="relative group w-[80vw] md:w-[45vw] lg:w-[35vw] flex-shrink-0 perspective-[1000px]"
            >
              <div className="absolute -inset-4 bg-gradient-to-br from-blue-500/20 to-purple-600/20 rounded-3xl blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              
              <div className="relative h-full bg-[#0a0a0a]/80 backdrop-blur-2xl border-2 border-slate-700/50 rounded-3xl p-8 md:p-10 shadow-2xl transition-transform duration-500 group-hover:-translate-y-2">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900 border-2 border-slate-700 p-3 rounded-full shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                  {exp.icon}
                </div>
                <h3 className="text-3xl font-black text-white mt-6 mb-2">{exp.title}</h3>
                <p className="text-purple-400 font-mono text-xs mb-8 tracking-wider uppercase">{exp.meta}</p>
                <div className="text-slate-300 leading-relaxed text-sm md:text-base text-justify space-y-4 font-light">
                  {exp.points.map((pt, i) => (
                    <p key={i}>
                      {pt.includes("Paper submitted") || pt.includes("exceeded") || pt.includes("Mean Score") ? 
                        <strong className="text-emerald-400 font-medium">{pt}</strong> : 
                        pt
                      }
                    </p>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function TerminalIntro() {
  const lines = [
    "> sys.boot() --verbose",
    "[INFO] Initializing quantum core...",
    "> mount /dev/mind /mnt/consciousness",
    "[OK] Synaptic pathways connected.",
    "> bypass --target=reality_constraints",
    "[WARN] Anomalous logic detected. Overriding...",
    "[OK] Override successful. Rendering 3D matrix...",
    "> execute vishesh.exe",
    "[INFO] Compiling thoughts into code...",
    "[OK] Environment stable."
  ];
  
  const [displayedLines, setDisplayedLines] = useState([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [isDone, setIsDone] = useState(false);
  
  useEffect(() => {
    if (isDone) return;
    
    if (currentLineIndex < lines.length) {
      const line = lines[currentLineIndex];
      
      if (currentCharIndex < line.length) {
        const timeout = setTimeout(() => {
          setCurrentCharIndex(prev => prev + 1);
        }, Math.random() * 30 + 15); // Fast typing speed
        return () => clearTimeout(timeout);
      } else {
        const timeout = setTimeout(() => {
          setDisplayedLines(prev => [...prev, line]);
          setCurrentLineIndex(prev => prev + 1);
          setCurrentCharIndex(0);
        }, 300); // Pause between lines
        return () => clearTimeout(timeout);
      }
    } else {
      setIsDone(true);
    }
  }, [currentLineIndex, currentCharIndex, isDone, lines.length]);

  return (
    <div className="w-full max-w-2xl mx-auto mt-12 bg-[#050505]/80 backdrop-blur-xl border border-slate-700/50 rounded-xl overflow-hidden shadow-[0_0_30px_rgba(0,0,0,0.5)] text-left font-mono text-xs sm:text-sm z-20 pointer-events-auto">
      <div className="bg-slate-900/80 px-4 py-3 border-b border-slate-700/50 flex gap-2 items-center">
        <div className="w-3 h-3 rounded-full bg-rose-500" />
        <div className="w-3 h-3 rounded-full bg-yellow-500" />
        <div className="w-3 h-3 rounded-full bg-emerald-500" />
        <span className="ml-4 text-slate-500 text-xs flex items-center gap-2"><Terminal className="w-3 h-3" /> vishesh@iitk:~</span>
      </div>
      <div className="p-4 sm:p-6 text-emerald-400 min-h-[340px]">
        {displayedLines.map((line, i) => (
          <div key={i} className={`mb-1 ${line.startsWith("[") ? (line.includes("WARN") ? "text-yellow-400" : "text-blue-400") : ""}`}>{line}</div>
        ))}
        {!isDone && currentLineIndex < lines.length && (
          <div className="mb-1">
            <span className={lines[currentLineIndex].startsWith("[") ? (lines[currentLineIndex].includes("WARN") ? "text-yellow-400" : "text-blue-400") : ""}>
              {lines[currentLineIndex].substring(0, currentCharIndex)}
            </span>
            <span className="w-2 h-4 bg-emerald-400 inline-block align-middle ml-1 animate-pulse" />
          </div>
        )}
        {isDone && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="text-white mt-6 font-bold flex items-center gap-2"
          >
            <span className="text-emerald-400">$</span> System ready. Welcome to my digital space.
            <span className="w-2 h-4 bg-emerald-400 inline-block align-middle animate-pulse" />
          </motion.div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 3. Personal Writings & Stories
// ==========================================
function WritingsSection({ onOpenStory, onOpenUniverse }) {
  // Show at most 2 featured stories on the main landing page
  const featuredBlogs = useMemo(() => {
    return getFeaturedBlogs(2);
  }, []);

  const totalBlogsCount = useMemo(() => {
    return getAllBlogs().length;
  }, []);

  return (
    <section className="relative w-full py-32 px-4 sm:px-8 z-20 bg-transparent">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col items-center justify-center text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-mono uppercase tracking-widest border border-rose-500/30 bg-rose-500/10 text-rose-300 mb-4 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-rose-400 animate-spin" style={{ animationDuration: '6s' }} />
            <span>Personal Writings & Memoirs</span>
          </div>
          <h2 className="text-5xl md:text-7xl font-black text-white tracking-tight">
            Stories from the Heart
          </h2>
          <p className="text-slate-400 font-serif italic text-lg sm:text-xl mt-4 max-w-xl">
            "Unfiltered reflections, late night memories, and स्याही और पन्ने."
          </p>
        </div>

        {/* Dynamic Story Cards (Max 2 Featured on Home Page) */}
        <div className="max-w-4xl mx-auto space-y-12">
          {featuredBlogs.map((blog) => {
            const theme = getBlogCardTheme(blog.metadata.badge, blog.metadata.tags, blog.metadata.theme);
            return (
              <motion.div
                key={blog.slug}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.8 }}
                className={`group relative rounded-3xl p-1 bg-gradient-to-r ${theme.border} transition-all duration-500 ${theme.shadow}`}
              >
                <div className="relative rounded-[22px] bg-[#0c0d14]/90 backdrop-blur-xl p-8 sm:p-12 overflow-hidden flex flex-col justify-between">
                  
                  {/* Subtle Ambient Glow inside Card */}
                  <div className={`absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl pointer-events-none transition-all duration-500 ${theme.glow}`} />
                  
                  <div>
                    {/* Top Bar: Date & Read Time on Left, Badge on Right with Heart */}
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                        {blog.metadata.date && (
                          <span className="text-slate-300 font-medium">
                            {blog.metadata.date}
                          </span>
                        )}
                        <span>• ~{blog.readTimeMinutes} min read</span>
                      </div>

                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider border font-bold ${theme.badge}`}>
                        <BlogBadgeIcon badge={blog.metadata.badge} theme={theme} className="w-3.5 h-3.5" />
                        <span>{blog.metadata.badge || 'Personal Memoir'}</span>
                      </span>
                    </div>

                    <h3 className={`text-4xl sm:text-6xl font-black font-serif text-white tracking-tight mb-4 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r transition-all ${theme.titleHover}`}>
                      {renderInlineMarkdown(blog.metadata.title)}
                    </h3>

                    {blog.metadata.description && (
                      <p className="text-base sm:text-lg text-slate-300 font-serif leading-relaxed mb-6 italic">
                        "{renderInlineMarkdown(blog.metadata.description)}"
                      </p>
                    )}

                    {blog.metadata.tags && blog.metadata.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-8">
                        {blog.metadata.tags.map((tag, i) => (
                          <span key={i} className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-slate-400">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-6 border-t border-white/10">
                    <div className="flex items-center gap-3">
                      <img src="/image.jpg" alt="Vishesh" className="w-9 h-9 rounded-full object-cover border border-white/20" />
                      <div className="text-left text-xs">
                        <div className="text-white font-semibold font-mono">Vishesh Kumar Singh</div>
                        {blog.metadata.subtitle && (
                          <div className={`font-serif italic text-xs ${theme.subtitle}`}>{blog.metadata.subtitle}</div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => onOpenStory(blog.slug)}
                      className={`flex items-center gap-2.5 px-6 py-3 rounded-full bg-gradient-to-r ${theme.button} text-white font-bold text-sm tracking-wide shadow-lg transition-all transform group-hover:scale-105 active:scale-95 cursor-pointer`}
                    >
                      <span>Read Full Story</span>
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>

                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Show More / Enter Blogs Universe Button */}
        <div className="mt-16 flex flex-col items-center justify-center">
          <motion.button
            onClick={onOpenUniverse}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            className="group relative px-8 py-4 sm:py-5 rounded-full bg-[#0d0f18]/90 border border-purple-500/40 hover:border-purple-400 text-white font-medium text-base sm:text-lg shadow-[0_0_30px_rgba(168,85,247,0.2)] hover:shadow-[0_0_50px_rgba(168,85,247,0.45)] transition-all overflow-hidden flex items-center gap-3 backdrop-blur-xl cursor-pointer"
          >
            {/* Ambient Background Gradient Shift */}
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/25 via-rose-600/25 to-blue-600/25 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            
            <Sparkles className="w-5 h-5 text-purple-400 animate-spin" style={{ animationDuration: '8s' }} />
            <span className="font-serif tracking-wide">Enter the Writings Universe</span>
            <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-xs font-mono text-purple-300">
              Stories & Fragments
            </span>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-white group-hover:translate-x-1.5 transition-all" />
          </motion.button>

          <p className="text-xs font-mono text-slate-500 mt-3 text-center">
            Explore the complete archive of reflections, drafts, and filtered tags
          </p>
        </div>
      </div>
    </section>
  );
}

// ==========================================
// 5. Achievements Grid (Mosaic Bento Box)
// ==========================================
const achievements = [
  { 
    title: "AIMO Interpretability Challenge (Oral)", 
    detail: "Invited for an Oral Presentation and awarded 1 of 3 complimentary registration slots (with full registration fee covered) by the organizers to attend NeurIPS 2026 in Paris, for exceptional technical report.", 
    year: "2026", 
    icon: <Sparkles className="text-amber-400 w-8 h-8" />,
    className: "md:col-span-1 bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-500/20 hover:border-amber-500/50"
  },
  { 
    title: "AIR 786 at JEE Advanced", 
    detail: "3rd in city, among 1.9 lakh shortlisted candidates.", 
    year: "2024", 
    icon: <Award className="text-yellow-400 w-8 h-8" />,
    className: "md:col-span-2 bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/20 hover:border-yellow-500/50"
  },
  { 
    title: "Samsung EnnovateX Hackathon", 
    detail: "Top 6 teams nationally out of 1000+ teams to qualify for pre-finals.", 
    year: "2026", 
    icon: <Cpu className="text-blue-400 w-8 h-8" />,
    className: "md:col-span-1 md:row-span-2 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20 hover:border-blue-500/50 flex flex-col justify-center"
  },
  { 
    title: "InterIIT Techmeet 14.0", 
    detail: "Contingent member; IITK secured overall 2nd position.", 
    year: "2025", 
    icon: <Rocket className="text-purple-400 w-8 h-8" />,
    className: "md:col-span-1 bg-gradient-to-br from-purple-500/10 to-fuchsia-500/10 border-purple-500/20 hover:border-purple-500/50"
  },
  { 
    title: "AIR 1904 at JEE Mains", 
    detail: "100%ile in Physics among 14 lakh students.", 
    year: "2024", 
    icon: <Zap className="text-emerald-400 w-8 h-8" />,
    className: "md:col-span-1 bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-500/20 hover:border-emerald-500/50"
  },
  { 
    title: "Top 1% at NSEP", 
    detail: "One amongst 305 selected for INPhO out of 49,460 candidates.", 
    year: "2023", 
    icon: <Star className="text-orange-400 w-8 h-8" />,
    className: "md:col-span-1 bg-gradient-to-br from-orange-500/10 to-red-500/10 border-orange-500/20 hover:border-orange-500/50"
  },
  { 
    title: "Top 1% at NSEC", 
    detail: "One amongst 531 selected for INChO out of 44,363 candidates.", 
    year: "2023", 
    icon: <Star className="text-red-400 w-8 h-8" />,
    className: "md:col-span-2 bg-gradient-to-br from-red-500/10 to-rose-500/10 border-red-500/20 hover:border-red-500/50"
  }
];

function FloatingAchievements() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 80%", "end 50%"]
  });

  const lineHeight = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  // Group achievements by year (Descending)
  const grouped = achievements.reduce((acc, ach) => {
    if (!acc[ach.year]) acc[ach.year] = [];
    acc[ach.year].push(ach);
    return acc;
  }, {});
  
  const years = Object.keys(grouped).sort((a, b) => b - a);

  return (
    <div ref={containerRef} className="relative w-full py-32 px-4 z-20 bg-transparent">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-32">
          <h2 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
            Hall of Fame.
          </h2>
          <p className="text-xl text-slate-400 mt-4 font-mono">Milestones & Recognitions</p>
        </div>

        <div className="relative max-w-4xl mx-auto">
          {/* Background Track Line */}
          <div className="absolute left-8 md:left-1/2 top-0 bottom-0 w-1 bg-slate-800/50 -translate-x-1/2 rounded-full" />
          
          {/* Animated Glowing Progress Line */}
          <motion.div 
            style={{ height: lineHeight }}
            className="absolute left-8 md:left-1/2 top-0 w-1 bg-gradient-to-b from-yellow-500 via-orange-500 to-rose-500 -translate-x-1/2 rounded-full shadow-[0_0_15px_rgba(245,158,11,0.5)]" 
          />

          {years.map((year, yearIndex) => (
            <div key={year} className="mb-24 relative">
              {/* Year Marker */}
              <motion.div 
                initial={{ opacity: 0, scale: 0 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-20%" }}
                className="absolute left-8 md:left-1/2 -translate-x-1/2 -top-6 z-10 bg-[#050505] border-2 border-orange-500 text-orange-400 font-bold px-6 py-2 rounded-full font-mono shadow-[0_0_20px_rgba(249,115,22,0.3)]"
              >
                {year}
              </motion.div>

              <div className="pt-12 space-y-12">
                {grouped[year].map((ach, i) => {
                  const isEven = i % 2 === 0;
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: isEven ? -50 : 50, y: 20 }}
                      whileInView={{ opacity: 1, x: 0, y: 0 }}
                      viewport={{ once: true, margin: "-10%" }}
                      transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
                      className={`relative flex items-center w-full ${isEven ? 'md:justify-start' : 'md:justify-end'} justify-start`}
                    >
                      {/* Node Dot */}
                      <div className="absolute left-8 md:left-1/2 w-4 h-4 rounded-full bg-orange-500 -translate-x-1/2 shadow-[0_0_10px_rgba(249,115,22,0.8)] z-10" />

                      <div className={`w-full ml-16 md:ml-0 md:w-5/12 ${isEven ? 'md:pr-12' : 'md:pl-12'}`}>
                        <div className="h-full w-full backdrop-blur-xl border border-slate-700/50 p-6 md:p-8 rounded-[2rem] transition-all duration-500 hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(255,255,255,0.05)] bg-[#0a0a0a]/60">
                          <div className="flex justify-between items-start mb-6">
                            <div className="p-3 bg-slate-900/80 rounded-2xl border border-slate-700/50">
                              {ach.icon}
                            </div>
                          </div>
                          <h3 className="text-xl md:text-2xl font-bold text-white mb-4">{ach.title}</h3>
                          <p className="text-slate-300 text-sm md:text-base leading-relaxed border-t border-slate-700/50 pt-4 font-light">
                            {ach.detail}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
// ==========================================
// 6. Life in Frames (Gallery)
// ==========================================
// Dynamically load all image paths from the Gallery folder at build/dev time.
// This allows you to just drop new images into public/Gallery and they will appear automatically!
const rawImages = import.meta.glob('/public/Gallery/*.{jpg,jpeg,png,webp,gif,JPG,JPEG,PNG,WEBP,GIF}');
const galleryImages = Object.keys(rawImages).map(path => path.replace('/public', ''));

function GallerySection() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewImages, setPreviewImages] = useState([]);
  
  useEffect(() => {
    // Pick 8 random images for a beautiful masonry layout
    const randomSubset = [...galleryImages].sort(() => 0.5 - Math.random()).slice(0, 8);
    setPreviewImages(randomSubset);
  }, []);

  // Ensure Lenis scroll is paused when modal opens
  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  }, [isModalOpen]);

  return (
    <div className={`relative w-full py-32 px-4 bg-transparent border-t border-slate-800/50 ${isModalOpen ? 'z-50' : 'z-20'}`}>
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <div className="flex justify-center items-center gap-4 mb-4">
            <Camera className="w-10 h-10 text-rose-400" />
            <h2 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-orange-400">
              Life in Frames.
            </h2>
          </div>
          <p className="text-xl text-slate-400 font-mono">Moments captured along the journey</p>
        </div>

        {/* Pinterest-style Masonry Preview (Guarantees zero cropping and no awkward grid holes) */}
        <div className="columns-2 md:columns-4 gap-4 space-y-4 mb-12">
          {previewImages.map((src, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="break-inside-avoid relative rounded-3xl overflow-hidden group cursor-pointer"
              onClick={() => setIsModalOpen(true)}
            >
              <img 
                src={src} 
                alt="Gallery preview" 
                className="w-full h-auto rounded-3xl transform transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-all duration-500 flex items-center justify-center rounded-3xl">
                 {i === 0 && <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white font-bold tracking-widest uppercase shadow-black drop-shadow-md">View Gallery</span>}
              </div>
            </motion.div>
          ))}
        </div>

        <div className="flex justify-center">
          <button 
            onClick={() => setIsModalOpen(true)}
            className="group relative px-8 py-4 bg-[#0a0a0a] overflow-hidden rounded-full font-bold text-lg text-white border border-rose-500/50 hover:border-rose-400 transition-all shadow-[0_0_20px_rgba(244,63,94,0.1)] hover:shadow-[0_0_30px_rgba(244,63,94,0.3)]"
          >
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-rose-500/20 to-orange-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <span className="relative flex items-center gap-2">
              Explore Full Gallery <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </span>
          </button>
        </div>
      </div>

      {/* Fullscreen Gallery Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/95 backdrop-blur-3xl">
          <motion.div 
            initial={{ opacity: 0, y: 100, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="relative w-full max-w-7xl h-full bg-[#050505] rounded-3xl border border-slate-800 overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="flex justify-between items-center p-6 border-b border-slate-800 bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-10">
              <h3 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-orange-400">All Captures</h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-3 rounded-full bg-slate-900 hover:bg-rose-500 hover:text-white text-slate-400 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-4 md:p-8 custom-scrollbar" data-lenis-prevent="true">
              <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
                {galleryImages.map((src, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="break-inside-avoid relative rounded-xl overflow-hidden group mb-4"
                  >
                    <img 
                      src={src} 
                      alt={`Gallery item ${i}`}
                      className="w-full h-auto rounded-xl object-cover transform transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-all duration-300 rounded-xl" />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// Main App
// ==========================================
function App() {
  const container = useRef(null);
  
  // Track current story (reading view) and universe view (all blogs archive)
  const [currentStory, setCurrentStory] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const storyParam = params.get('story') || params.get('blog');
      if (storyParam) return storyParam.toLowerCase();
      if (window.location.hash.startsWith('#story=')) return window.location.hash.replace('#story=', '').toLowerCase();
      if (window.location.hash.startsWith('#/blog/')) return window.location.hash.replace('#/blog/', '').toLowerCase();
      if (window.location.hash && window.location.hash !== '#' && window.location.hash !== '#blogs') {
        return window.location.hash.slice(1).toLowerCase();
      }
    }
    return null;
  });

  const [isUniverseOpen, setIsUniverseOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'blogs' || window.location.hash === '#blogs';
    }
    return false;
  });

  const [isAdminView, setIsAdminView] = useState(() => {
    if (typeof window !== 'undefined') {
      const cleanPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
      const params = new URLSearchParams(window.location.search);
      return cleanPath === 'admin' || params.get('view') === 'admin' || params.get('admin') === 'true' || params.get('admin') === '1' || window.location.hash === '#admin';
    }
    return false;
  });

  const [universeTab, setUniverseTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('tab') === 'fragments' ? 'fragments' : 'stories';
    }
    return 'stories';
  });

  useEffect(() => {
    const handlePopState = () => {
      const cleanPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
      const params = new URLSearchParams(window.location.search);
      const storyParam = params.get('story') || params.get('blog');
      const isUniverse = params.get('view') === 'blogs' || window.location.hash === '#blogs';
      const isAdmin = cleanPath === 'admin' || params.get('view') === 'admin' || params.get('admin') === 'true' || params.get('admin') === '1' || window.location.hash === '#admin';
      const tabParam = params.get('tab');

      if (tabParam === 'fragments') {
        setUniverseTab('fragments');
      } else if (tabParam === 'stories') {
        setUniverseTab('stories');
      }

      if (storyParam) {
        setCurrentStory(storyParam.toLowerCase());
      } else {
        setCurrentStory(null);
      }

      setIsUniverseOpen(isUniverse);
      setIsAdminView(isAdmin);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openStory = (storyId, fromUniverse = false) => {
    setCurrentStory(storyId);
    const newUrl = `${window.location.pathname}?story=${encodeURIComponent(storyId)}${fromUniverse ? '&from=universe' : ''}`;
    window.history.pushState({ story: storyId }, '', newUrl);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const closeStory = () => {
    setCurrentStory(null);
    const params = new URLSearchParams(window.location.search);
    const cameFromUniverse = params.get('from') === 'universe' || isUniverseOpen;
    
    if (cameFromUniverse) {
      const newUrl = `${window.location.pathname}?view=blogs${universeTab === 'fragments' ? '&tab=fragments' : ''}`;
      window.history.pushState({ view: 'blogs', tab: universeTab }, '', newUrl);
      setIsUniverseOpen(true);
    } else {
      window.history.pushState(null, '', window.location.pathname);
      setIsUniverseOpen(false);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openUniverse = (tab = 'stories') => {
    setUniverseTab(tab);
    setIsUniverseOpen(true);
    setCurrentStory(null);
    const newUrl = `${window.location.pathname}?view=blogs${tab === 'fragments' ? '&tab=fragments' : ''}`;
    window.history.pushState({ view: 'blogs', tab }, '', newUrl);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const closeUniverse = () => {
    setIsUniverseOpen(false);
    window.history.pushState(null, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  
  useEffect(() => {
    if (currentStory || isUniverseOpen || isAdminView) return; // Lenis for main site
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smooth: true,
      wheelMultiplier: 1.2,
    });
    
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
    return () => lenis.destroy();
  }, [currentStory, isUniverseOpen, isAdminView]);

  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.1], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.1], [1, 0.5]);
  const heroBlur = useTransform(scrollYProgress, [0, 0.1], ["blur(0px)", "blur(20px)"]);

  if (isAdminView) {
    return (
      <>
        <CustomCursor />
        <AdminPage 
          onBack={() => {
            window.history.pushState({}, '', '/');
            setIsAdminView(false);
          }} 
        />
      </>
    );
  }

  if (currentStory) {
    return (
      <>
        <CustomCursor />
        <BlogPage storySlug={currentStory} onBack={closeStory} />
      </>
    );
  }

  if (isUniverseOpen) {
    return (
      <>
        <CustomCursor />
        <BlogsUniversePage 
          onBack={closeUniverse} 
          onOpenStory={(slug) => openStory(slug, true)} 
          initialTab={universeTab}
        />
      </>
    );
  }

  return (
    <div ref={container} className="relative bg-[#020202] text-white selection:bg-purple-500/50 cursor-none">
      <CustomCursor />
      
      {/* 3D Canvas Background */}
      <div className="fixed inset-0 z-0 pointer-events-none bg-[#020202]">
        <Canvas camera={{ position: [0, 0, 5], fov: 75 }}>
          <CameraController scrollYProgress={scrollYProgress} />
          <NetworkParticles />
        </Canvas>
      </div>

      {/* 1. Hero Section */}
      <section className="relative h-[150vh] w-full z-10 pointer-events-none">
        <motion.div 
          style={{ opacity: heroOpacity, scale: heroScale, filter: heroBlur }}
          className="sticky top-0 h-screen w-full flex flex-col items-center justify-center text-center overflow-hidden p-[8vh_5vw] sm:p-[10vh_5vw]"
        >
          <div className="flex flex-col items-center justify-between w-full h-full max-w-5xl">
            {/* Image */}
            <div className="relative group flex-shrink-0">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 blur-3xl opacity-40 rounded-full animate-pulse" />
              <img src="/image.jpg" alt="Vishesh" className="relative h-[15vh] w-[15vh] sm:h-[20vh] sm:w-[20vh] max-h-[200px] max-w-[200px] min-h-[80px] min-w-[80px] rounded-full object-cover border-4 border-slate-700/50 shadow-2xl" />
            </div>
            
            {/* Title */}
            <h1 className="text-center text-[clamp(2rem,10vh,9rem)] font-black tracking-tighter leading-none flex-shrink-0 w-full break-words my-[2vh]">
              VISHESH <br/>
              KUMAR <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-500 to-emerald-400">SINGH</span>
            </h1>

            {/* Classic View Toggle */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 1 }}
              className="pointer-events-auto z-50 flex-shrink-0 my-[2vh]"
            >
              <a href="/classic/index.html" className="px-[4vw] py-[2vh] sm:px-8 sm:py-4 bg-[#0a0a0a]/80 backdrop-blur-md border-2 border-purple-500 rounded-full text-[clamp(0.75rem,2vh,1.125rem)] font-bold text-purple-400 hover:bg-purple-500 hover:text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:shadow-[0_0_40px_rgba(168,85,247,0.8)] transition-all duration-300 flex items-center justify-center w-full">
                Go to Professional/Academic Website
              </a>
            </motion.div>

            {/* Scroll Indicator */}
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               transition={{ delay: 2, duration: 1 }}
               className="flex flex-col items-center text-slate-400 font-mono text-[clamp(0.5rem,1.5vh,0.75rem)] animate-bounce pointer-events-none flex-shrink-0 h-[10vh] max-h-[80px]"
            >
               <span>Scroll to explore</span>
               <div className="w-[1px] h-full bg-gradient-to-b from-slate-400 to-transparent mt-[1vh]" />
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* 2. Horizontal Timeline */}
      <ExperienceTimeline />

      {/* 3. Floating Achievements (Hall of Fame) */}
      <FloatingAchievements />

      {/* 4. Personal Writings & Stories */}
      <WritingsSection 
        onOpenStory={(slug) => openStory(slug, false)} 
        onOpenUniverse={openUniverse} 
      />

      {/* 4.5. Pinned Fragments & Shayari Board */}
      <PinnedFragmentsBoard 
        onOpenUniverse={openUniverse} 
      />

      {/* 5. Gallery Section */}
      <GallerySection />

      {/* Footer */}
      <section className="relative z-20 bg-transparent py-40 px-4 flex flex-col items-center text-center border-t border-slate-800/50 backdrop-blur-sm">
        <h2 className="text-5xl md:text-8xl font-black mb-16 text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-500">
          Ready to Connect?
        </h2>
        
        <div className="flex flex-wrap justify-center gap-6 mb-20">
          <a href="https://github.com/vishesh-kumar-singh" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-8 py-4 bg-slate-900 rounded-full border border-slate-700 hover:border-white hover:bg-white hover:text-black transition-all group">
            <Code2 className="w-6 h-6" /> <span className="font-bold">GitHub</span>
          </a>
          <a href="https://www.linkedin.com/in/thevishesh16" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-8 py-4 bg-slate-900 rounded-full border border-slate-700 hover:border-[#0a66c2] hover:bg-[#0a66c2] hover:text-white transition-all">
            <User className="w-6 h-6" /> <span className="font-bold">LinkedIn</span>
          </a>
          <a href="mailto:visheshk24@iitk.ac.in" className="flex items-center gap-3 px-8 py-4 bg-slate-900 rounded-full border border-slate-700 hover:border-emerald-500 hover:bg-emerald-500 hover:text-white transition-all">
            <Mail className="w-6 h-6" /> <span className="font-bold">Email</span>
          </a>
          <a href="/CV.pdf" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-8 py-4 bg-slate-900 rounded-full border border-slate-700 hover:border-purple-500 hover:bg-purple-500 hover:text-white transition-all">
            <FileText className="w-6 h-6" /> <span className="font-bold">Resume</span>
          </a>
        </div>

        <div className="pt-10 flex items-center justify-center text-xs font-mono text-slate-500">
          <span>© 2026 Vishesh Kumar Singh</span>
        </div>
      </section>
    </div>
  );
}

export default App;
