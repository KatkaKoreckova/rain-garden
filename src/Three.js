import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useEffect, useRef } from 'react';

function MyThree() {
  const refContainer = useRef(null);

useEffect(() => {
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
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.physicallyCorrectLights = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // declare controls BEFORE using
  let controls;

  // ☀️ Directional sunlight — brighter, warmer, sharper shadows 
  const sunlight = new THREE.DirectionalLight(0xffe9b0, 3);
  sunlight.position.set(-8, 12, 6)
  sunlight.castShadow = true
  //increase shadow detail and range 
  sunlight.shadow.mapSize.width = 2048
  sunlight.shadow.mapSize.height = 2048
  sunlight.shadow.camera.near = 0.5
  sunlight.shadow.camera.far = 100
  sunlight.shadow.camera.left = -20
  sunlight.shadow.camera.right = 20
  sunlight.shadow.camera.top = 20
  sunlight.shadow.camera.bottom = -20
  //subtle bias to avoid artifacts 
  sunlight.shadow.bias = -0.0003
  sunlight.shadow.normalBias = 0.02
  scene.add(sunlight);

  scene.add(new THREE.HemisphereLight(0xfff6d0, 0xBAAD92, 0.6));
  scene.add(new THREE.AmbientLight(0xfff6e1, 0.15));

  const loader = new GLTFLoader();
  var interactiveObjects = [];
  loader.load(
    '/models/garden.gltf',
    (gltf) => {
      const model = gltf.scene;

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 1.0;
            child.material.roughness = 0.8;
            child.material.metalness = 0.0;
          }
        }
      });

      // Compute bounding box
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z);
      const scaleFactor = 10 / maxDim;
      model.scale.setScalar(scaleFactor);
      model.position.sub(center.multiplyScalar(scaleFactor));
      scene.add(model);

      // Recalculate scaled box
      const scaledBox = new THREE.Box3().setFromObject(model);
      const scaledSize = new THREE.Vector3();
      scaledBox.getSize(scaledSize);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);

      // Camera: slightly left, slightly above, closer
      const cameraPos = new THREE.Vector3(
        scaledCenter.x - scaledSize.x * 0.25,
        scaledCenter.y + scaledSize.y * 0.25,
        scaledCenter.z + scaledSize.z * 0.9
      );
      const direction = new THREE.Vector3().subVectors(cameraPos, scaledCenter).normalize();
      camera.position.copy(cameraPos.clone().addScaledVector(direction, scaledSize.length() * 0.1));
      camera.lookAt(scaledCenter);

      // ✅ Controls available here now
      controls.target.copy(scaledCenter);
      controls.update();

      // ✅ You can also safely get model children here
      const objects = model.children[0]?.children[0]?.children || [];
      objects.forEach(obj => {
        if (['hill', 'herbs', 'rain', 'water', 'orange_container', 'orange_container_2', 'orange_container_2001'].includes(obj.name)) {
          interactiveObjects.push(obj);
          obj.userData.originalScale = obj.scale.clone();
        }
      });
    },
    undefined,
    (error) => console.error('Error loading model:', error)
  );

  // Controls declared earlier, now initialized
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.screenSpacePanning = true;
  controls.minDistance = 1;
  controls.maxDistance = 50;
  controls.enableZoom = true;
  controls.enableRotate = true;
  controls.enablePan = true;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 2.0;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI / 2.1;
  controls.update();

  // 🧭 Background
  scene.background = new THREE.Color(0xfffae5);

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let hoveredGroup = null;

  window.addEventListener('mousemove', (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  });

  const animate = () => {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObjects(interactiveObjects, true); // `true` → checks submeshes

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      
      // find the interactive parent — or the mesh itself
      const targetGroup = interactiveObjects.find(g => 
        g === hit || g.children.includes(hit)
      );

      if (targetGroup && hoveredGroup !== targetGroup) {
        // restore previous
        if (hoveredGroup) {
          hoveredGroup.scale.copy(hoveredGroup.userData.originalScale);
        }

        // store new hover
        hoveredGroup = targetGroup;
        hoveredGroup.scale.multiplyScalar(1.05);
      }
    } else {
      if (hoveredGroup) {
        hoveredGroup.scale.copy(hoveredGroup.userData.originalScale);
        hoveredGroup = null;
      }
    }



  };
  animate();

  // Cleanup
  return () => {
    if (refContainer.current) refContainer.current.removeChild(renderer.domElement);
    renderer.dispose();
  };
}, []);

  return <div ref={refContainer} />;
}

export default MyThree;
