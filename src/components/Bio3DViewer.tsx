import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Eye, EyeOff, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { BIO_3D_MODELS } from '../data/bio3dModels.ts';
import { buildBioModel } from '../three/buildBioModel.ts';
import type { Bio3DHotspot, Bio3DModelId } from '../types.ts';

interface Bio3DViewerProps {
  initialModelId?: Bio3DModelId;
}

interface ProjectedLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  color: string;
}

export const Bio3DViewer: React.FC<Bio3DViewerProps> = ({ initialModelId = 'animal_cell' }) => {
  const [activeModelId, setActiveModelId] = useState<Bio3DModelId>(initialModelId);
  const activeSpec = BIO_3D_MODELS.find((m) => m.id === activeModelId) || BIO_3D_MODELS[0];

  const [selectedHotspot, setSelectedHotspot] = useState<Bio3DHotspot>(activeSpec.hotspots[0]);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);
  const [webglError, setWebglError] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const activeSpecRef = useRef(activeSpec);
  activeSpecRef.current = activeSpec;

  const explodeTargetRef = useRef(0);
  explodeTargetRef.current = explodeAmount;

  const autoRotateRef = useRef(false);
  autoRotateRef.current = autoRotate;

  const showLabelsRef = useRef(true);
  showLabelsRef.current = showLabels;

  const cameraActionsRef = useRef<{
    zoomIn: () => void;
    zoomOut: () => void;
    resetView: () => void;
    focusHotspot: (spot: Bio3DHotspot) => void;
    triggerRender: () => void;
  } | null>(null);

  // Sync selected hotspot when switching models
  useEffect(() => {
    setSelectedHotspot(activeSpec.hotspots[0]);
    setExplodeAmount(0);
  }, [activeModelId]);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // Software WebGL guard per Three.js skill
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 540);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);
    scene.fog = new THREE.Fog(0xf1f5f9, 10, 22);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / (container.clientHeight || 540),
      0.1,
      50,
    );
    camera.position.set(3.2, 2.2, 4.4);

    // 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x94a3b8, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.65);
    rimLight.position.set(-4, 3, -5);
    scene.add(rimLight);

    // Contact shadow plane
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.14 });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.75;
    ground.receiveShadow = true;
    scene.add(ground);

    // Controls: 360° full rotation + zoom in/out
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minDistance = 1.6;
    controls.maxDistance = 10.5;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;

    let currentGroup = buildBioModel(activeModelId, isSoftwareGl);
    scene.add(currentGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth transition targets
    let camTargetPos: THREE.Vector3 | null = null;
    let orbitTargetPos: THREE.Vector3 | null = null;
    let currentExplode = 0;
    const _projVec = new THREE.Vector3();
    const _raycaster = new THREE.Raycaster();
    const _pointer = new THREE.Vector2();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickTime = performance.now();

    function updateProjectedLabels() {
      if (!showLabelsRef.current) {
        setProjectedLabels([]);
        return;
      }
      const w = container?.clientWidth || 800;
      const h = container?.clientHeight || 540;
      const next: ProjectedLabel[] = [];
      for (const spot of activeSpecRef.current.hotspots) {
        _projVec.set(spot.position[0], spot.position[1], spot.position[2]);
        _projVec.project(camera);
        const visible = _projVec.z >= -1 && _projVec.z <= 1;
        next.push({
          id: spot.id,
          label: spot.label,
          x: ((_projVec.x + 1) / 2) * w,
          y: (-(_projVec.y - 1) / 2) * h,
          visible,
          color: spot.color,
        });
      }
      setProjectedLabels(next);
    }

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.1, (now - lastTickTime) / 1000);
        lastTickTime = now;

        // Smooth explode interpolation
        let needsAnotherFrame = false;
        if (Math.abs(currentExplode - explodeTargetRef.current) > 0.002) {
          currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 7, delta);
          needsAnotherFrame = true;
        } else {
          currentExplode = explodeTargetRef.current;
        }

        currentGroup.children.forEach((child) => {
          const base = child.userData.basePos as THREE.Vector3 | undefined;
          const exp = child.userData.explodeVec as THREE.Vector3 | undefined;
          if (base && exp) {
            child.position.set(
              base.x + exp.x * currentExplode,
              base.y + exp.y * currentExplode,
              base.z + exp.z * currentExplode,
            );
          }
        });

        // Smooth camera focus transition
        if (camTargetPos && orbitTargetPos) {
          camera.position.lerp(camTargetPos, Math.min(1, delta * 6));
          controls.target.lerp(orbitTargetPos, Math.min(1, delta * 6));
          if (
            camera.position.distanceTo(camTargetPos) < 0.04 &&
            controls.target.distanceTo(orbitTargetPos) < 0.04
          ) {
            camTargetPos = null;
            orbitTargetPos = null;
          } else {
            needsAnotherFrame = true;
          }
        }

        controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
        controls.autoRotateSpeed = 1.8;
        controls.update();

        renderer.render(scene, camera);
        updateProjectedLabels();

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsAnotherFrame || (!isSoftwareGl && autoRotateRef.current)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const cancelCameraTween = () => {
      camTargetPos = null;
      orbitTargetPos = null;
    };

    controls.addEventListener('start', cancelCameraTween);
    controls.addEventListener('change', requestRender);

    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(currentGroup.children, true);
      if (hits.length > 0) {
        const partId = hits[0].object.userData.partId as string | undefined;
        if (partId) {
          const found = activeSpecRef.current.hotspots.find((h) => h.id === partId);
          if (found) {
            setSelectedHotspot(found);
          }
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    cameraActionsRef.current = {
      zoomIn: () => {
        cancelCameraTween();
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        const newLen = Math.max(controls.minDistance, dir.length() * 0.78);
        dir.setLength(newLen);
        camera.position.copy(controls.target).add(dir);
        requestRender();
      },
      zoomOut: () => {
        cancelCameraTween();
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        const newLen = Math.min(controls.maxDistance, dir.length() * 1.25);
        dir.setLength(newLen);
        camera.position.copy(controls.target).add(dir);
        requestRender();
      },
      resetView: () => {
        camTargetPos = new THREE.Vector3(3.2, 2.2, 4.4);
        orbitTargetPos = new THREE.Vector3(0, 0, 0);
        requestRender();
      },
      focusHotspot: (spot: Bio3DHotspot) => {
        camTargetPos = new THREE.Vector3(...spot.cameraOffset);
        orbitTargetPos = new THREE.Vector3(...spot.position);
        requestRender();
      },
      triggerRender: requestRender,
    };

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      currentGroup.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [activeModelId]);

  useEffect(() => {
    cameraActionsRef.current?.triggerRender();
  }, [explodeAmount, autoRotate, showLabels]);

  const handleSelectHotspot = (spot: Bio3DHotspot) => {
    setSelectedHotspot(spot);
    cameraActionsRef.current?.focusHotspot(spot);
  };

  return (
    <div className="space-y-4">
      {/* Model Selector Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap items-center gap-1.5">
        {BIO_3D_MODELS.map((model) => {
          const active = model.id === activeModelId;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => setActiveModelId(model.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {model.title}
            </button>
          );
        })}
      </div>

      {/* Main Split: Unobstructed 3D Viewport + Syllabus Definition Drawer */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* 3D Viewport Canvas */}
        <div className="lg:col-span-8 relative bg-slate-100 border border-slate-200 rounded-2xl overflow-hidden min-h-[520px] lg:min-h-[580px]">
          {/* Top-left clean minimal title */}
          <div className="absolute top-4 left-4 z-10 pointer-events-none bg-white/95 border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm max-w-xs">
            <p className="text-[11px] font-medium text-emerald-700">{activeSpec.topicRef}</p>
            <h2 className="font-display text-lg font-bold text-slate-900 leading-tight">
              {activeSpec.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Drag to spin 360° · Scroll to zoom</p>
          </div>

          {/* Dedicated Empty WebGL Mount */}
          <div ref={canvasMountRef} className="w-full h-[520px] lg:h-[580px] cursor-grab active:cursor-grabbing" />

          {webglError && (
            <div className="absolute inset-0 bg-slate-100 flex items-center justify-center p-6 text-center">
              <div className="max-w-sm bg-white border border-slate-200 rounded-xl p-6">
                <p className="font-display font-semibold text-slate-900">3D Graphics Context Unavailable</p>
                <p className="text-xs text-slate-600 mt-1">
                  Your browser suspended WebGL. You can still inspect all labeled parts and definitions on the right.
                </p>
              </div>
            </div>
          )}

          {/* Projected 2D Hotspot Labels */}
          {showLabels &&
            projectedLabels.map((pin) => {
              if (!pin.visible) return null;
              const isSelected = selectedHotspot.id === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => {
                    const spot = activeSpec.hotspots.find((h) => h.id === pin.id);
                    if (spot) handleSelectHotspot(spot);
                  }}
                  style={{
                    left: `${pin.x}px`,
                    top: `${pin.y}px`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute z-10 px-2.5 py-1 rounded-md text-xs font-medium shadow-sm transition-transform whitespace-nowrap cursor-pointer border ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 scale-105'
                      : 'bg-white/95 text-slate-800 border-slate-300 hover:border-emerald-600'
                  }`}
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
                    style={{ backgroundColor: pin.color }}
                  />
                  {pin.label}
                </button>
              );
            })}

          {/* Collapsible Bottom Control Dock (Zero Center Occlusion, No backdrop-filter over WebGL) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(680px,94%)]">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="px-3 py-1 bg-white border border-b-0 border-slate-300 rounded-t-lg text-[11px] font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
            >
              {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
            </button>

            {!dockCollapsed && (
              <div className="w-full bg-white/95 border border-slate-200 rounded-xl px-4 py-2.5 shadow-md flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => cameraActionsRef.current?.zoomIn()}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Zoom In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraActionsRef.current?.zoomOut()}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                    <span>Zoom Out</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraActionsRef.current?.resetView()}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    title="Reset Camera"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="explode-range" className="text-xs font-medium text-slate-700 whitespace-nowrap">
                    Explode: {Math.round(explodeAmount * 100)}%
                  </label>
                  <input
                    id="explode-range"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={explodeAmount}
                    onChange={(e) => setExplodeAmount(Number(e.target.value))}
                    className="w-24 accent-emerald-700 cursor-pointer"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAutoRotate((r) => !r)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                      autoRotate
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    360° Spin
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLabels((l) => !l)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>Labels</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Syllabus Structure & Definition Inspector */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-500">{activeSpec.subtitle}</p>
              <p className="text-sm text-slate-700 mt-2 leading-relaxed">{activeSpec.overview}</p>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <p className="text-xs font-semibold text-slate-900 mb-2.5">
                Labeled Structures ({activeSpec.hotspots.length})
              </p>
              <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                {activeSpec.hotspots.map((spot) => {
                  const active = selectedHotspot.id === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => handleSelectHotspot(spot)}
                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: spot.color }}
                        />
                        <span className="truncate">{spot.label}</span>
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 shrink-0">
                        {spot.syllabusRef}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Structure Definition & Function Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900">
                {selectedHotspot.label}
              </h3>
              <span className="text-xs font-mono text-slate-500">
                Ref {selectedHotspot.syllabusRef}
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700">Definition</p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {selectedHotspot.definition}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700">Function</p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {selectedHotspot.functionDetail}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
