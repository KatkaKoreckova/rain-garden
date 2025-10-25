import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useEffect, useRef } from 'react';

function MyThree() {
  const refContainer = useRef(null);

  useEffect(() => {
    // Ensure ref exists before proceeding
    if (!refContainer.current) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    refContainer.current.appendChild(renderer.domElement);

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(2, 2, 5);
    scene.add(light);

    const loader = new GLTFLoader();
    loader.load(
      '/models/garden.gltf',
      (gltf) => {
        scene.add(gltf.scene);
      },
      undefined,
      (error) => {
        console.error('Error loading model:', error);
      }
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; // smooth motion
    controls.dampingFactor = 0.05;
    controls.screenSpacePanning = true; // allows panning with right-click
    controls.minDistance = 1; // how close you can zoom in
    controls.maxDistance = 50; // how far you can zoom out
    controls.target.set(0, 1, 0); // where the camera looks
    controls.enableZoom = true;       // enable/disable zoom
    controls.enableRotate = true;     // enable/disable rotation
    controls.enablePan = true;        // enable/disable panning
    controls.autoRotate = false;       // slowly rotate automatically
    controls.autoRotateSpeed = 2.0;
    controls.update();

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Handle window resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // ✅ Cleanup safely
    return () => {
      window.removeEventListener('resize', handleResize);
      if (refContainer.current && renderer.domElement.parentNode === refContainer.current) {
        refContainer.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return <div ref={refContainer} />;
}

export default MyThree;
