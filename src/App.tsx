/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { projectData } from './constants';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedProject, setSelectedProject] = useState<typeof projectData[0] | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030303);
    scene.fog = new THREE.FogExp2(0x030303, 0.05);
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 10;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0xffffff, 1);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    // Particle System
    const particleGeometry = new THREE.BufferGeometry();
    const particleCount = 1000;
    const posArray = new Float32Array(particleCount * 3);
    for(let i=0; i<particleCount*3; i++) posArray[i] = (Math.random() - 0.5) * 50;
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({ size: 0.05, color: 0xffffff, transparent: true, opacity: 0.3 }));
    scene.add(particles);

    const curve = new THREE.CatmullRomCurve3(Array.from({length: 50}, (_, i) => {
        const t = i / 49;
        const angle = t * Math.PI * 6; // 3 full turns
        const radius = 3 + Math.sin(t * Math.PI * 4) * 0.5; // wavy radius
        return new THREE.Vector3(
            Math.cos(angle) * radius,
            (t - 0.5) * 20, // stretch the length
            Math.sin(angle) * radius
        );
    }));
    const helix = new THREE.Mesh(new THREE.TubeGeometry(curve, 100, 0.2, 8, false), new THREE.MeshPhongMaterial({ color: 0x333333, shininess: 100 }));
    scene.add(helix);

    const cardGroup = new THREE.Group();
    scene.add(cardGroup);
    projectData.forEach((project, i) => {
        const t = i / (projectData.length - 1);
        const angle = t * Math.PI * 6;
        const radius = 3 + Math.sin(t * Math.PI * 4) * 0.5;
        const y = (t - 0.5) * 20;

        const card = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshBasicMaterial({ color: 0x444444, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
        card.position.set(Math.cos(angle) * (radius + 0.5), y, Math.sin(angle) * (radius + 0.5));
        card.lookAt(new THREE.Vector3(0, y, 0));
        card.rotateY(Math.PI / 2); // Correct orientation
        card.userData = { project };
        cardGroup.add(card);
    });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    window.addEventListener('mousemove', (e) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    window.addEventListener('click', () => {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(cardGroup.children);
        if (intersects.length > 0) setSelectedProject(intersects[0].object.userData.project);
    });

    let scrollY = 0;
    let targetScrollY = 0;
    const handleScroll = () => { targetScrollY = window.scrollY; };
    window.addEventListener('scroll', handleScroll);

    const animate = () => {
        requestAnimationFrame(animate);
        scrollY += (targetScrollY - scrollY) * 0.05;
        const progress = scrollY / (document.body.scrollHeight - window.innerHeight);
        helix.rotation.y = cardGroup.rotation.y = progress * Math.PI * 4;
        camera.position.x = mouse.x * 0.5;
        camera.position.y = (-progress * 20 + 10) + mouse.y * 0.5;
        camera.lookAt(0, -progress * 20 + 10, 0);
        particles.rotation.y += 0.0001;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(cardGroup.children);
        cardGroup.children.forEach((c: any) => {
            const isHovered = intersects.length > 0 && c === intersects[0].object;
            c.scale.setScalar(isHovered ? 1.2 : 1);
            c.material.color.set(isHovered ? 0xffffff : 0x444444);
        });

        renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => {
        mountRef.current?.removeChild(renderer.domElement);
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('mousemove', () => {});
        window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="relative w-full overflow-hidden bg-[#030303] text-white font-sans">
      <div ref={mountRef} className="fixed inset-0" />
      <div className="h-[700vh]" /> {/* Force scroll height */}

      {/* Atmospheric Background Elements */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#221144] rounded-full blur-[120px] opacity-20"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-[#442211] rounded-full blur-[120px] opacity-20"></div>
        <div className="absolute top-[40%] left-[30%] w-[400px] h-[400px] bg-[#113355] rounded-full blur-[150px] opacity-10"></div>
      </div>

      {/* UI Overlay: Header */}
      <header className="fixed top-0 left-0 w-full p-10 z-10 flex justify-between items-start">
        <div className="flex flex-col">
          <span className="text-[10px] tracking-[0.3em] font-bold uppercase opacity-50 mb-1">Portfolio Unit 7</span>
          <h1 className="text-xl font-light tracking-widest uppercase">Helix Projects</h1>
        </div>
        <div className="text-right">
          <div className="text-2xl font-light tabular-nums tracking-tighter">01 / {projectData.length}</div>
          <div className="h-[1px] w-full bg-white/20 mt-1"></div>
          <div className="h-[1px] w-[20%] bg-white mt-[-1px]"></div>
        </div>
      </header>

      {/* Vignette Overlay */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,_transparent_40%,_rgba(0,0,0,0.8)_100%)] z-20" />

      {/* Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 flex items-center justify-center z-50 p-6 sm:p-10"
          >
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-black/60 backdrop-blur-md" 
              onClick={() => setSelectedProject(null)} 
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.9, opacity: 0, y: 20 }} 
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-[#111]/90 p-10 rounded-3xl border border-white/10 shadow-2xl max-w-2xl w-full relative backdrop-blur-xl"
            >
                <button 
                  className="absolute top-8 right-8 text-white/50 hover:text-white transition-colors uppercase text-[10px] tracking-widest" 
                  onClick={() => setSelectedProject(null)}
                >
                  Close
                </button>
                <span className="text-[10px] tracking-[0.3em] font-bold uppercase opacity-50 mb-2 block">{selectedProject.category} / {selectedProject.year}</span>
                <h2 className="text-5xl font-light tracking-tight mb-6">{selectedProject.title}</h2>
                <div className="w-20 h-[1px] bg-white/20 mb-8"></div>
                <p className="text-white/70 text-lg leading-relaxed">
                  Detailed project information goes here for {selectedProject.title}. 
                  This is a premium-looking project detail view with glassmorphism effects 
                  and smooth, spring-based animations.
                </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
