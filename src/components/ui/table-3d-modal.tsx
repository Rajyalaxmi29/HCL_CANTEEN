import React, { useEffect, useRef, useState, useMemo } from "react";
import * as THREE from "three";
import {
  X,
  Box,
  Layers,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Edit3,
  Save,
  Armchair,
  Check,
  ChevronDown,
  RotateCw,
  Hash,
  Users,
  Compass,
  FileText,
  Bot,
  MapPin,
  Target,
  Radio,
  Settings,
  Sparkles,
} from "lucide-react";
import type { DashboardData, DashboardTable } from "@/lib/dashboard-data";

interface Table3DModalProps {
  table: DashboardTable;
  data: DashboardData;
  isDark: boolean;
  foreground: string;
  muted: string;
  border: string;
  cardSurface: string;
  surface: string;
  onClose: () => void;
  onUpdateTable: (updatedTable: DashboardTable) => void;
  showDashboardSuccess: (title: string, message: string) => void;
}

export const Table3DModal: React.FC<Table3DModalProps> = ({
  table,
  data,
  isDark,
  foreground,
  muted,
  border,
  cardSurface,
  surface,
  onClose,
  onUpdateTable,
  showDashboardSuccess,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  // Layout editing states
  const [isEditing, setIsEditing] = useState(false);
  const [draftCapacity, setDraftCapacity] = useState(table.capacity);
  const [draftShape, setDraftShape] = useState<"square" | "round" | "rectangle">(
    table.shape || (table.capacity > 4 ? "rectangle" : "square")
  );
  const [draftStatus, setDraftStatus] = useState(table.status);
  const [draftZone, setDraftZone] = useState(table.zone || "Dining Area A");
  const [viewMode, setViewMode] = useState<"3d" | "top">("3d");

  // Interaction refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const tableGroupRef = useRef<THREE.Group | null>(null);
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const cameraTargetRef = useRef({
    phi: 0.65, // polar angle
    theta: 0.8, // azimuth angle
    radius: 4.8,
  });

  // Calculate connected details
  const activeOrders = useMemo(
    () =>
      data.orders.filter(
        (o) => o.tableId === table.id && !["Completed", "Cancelled"].includes(o.status)
      ),
    [data.orders, table.id]
  );

  const assignedRobot = useMemo(() => {
    const orderWithRobot = activeOrders.find((o) => o.robotId);
    if (!orderWithRobot?.robotId) return "Unassigned";
    const robot = data.robots.find((r) => r.id === orderWithRobot.robotId);
    return robot ? `${robot.name} (${robot.id})` : orderWithRobot.robotId;
  }, [activeOrders, data.robots]);

  const posX = table.positionX ?? (3.2 + (parseInt(table.id.replace(/\D/g, "") || "1") % 4) * 1.5).toFixed(1);
  const posY = table.positionY ?? (1.8 + (parseInt(table.id.replace(/\D/g, "") || "1") % 3) * 1.2).toFixed(1);
  const accessibility = table.accessibility ?? "Clear";
  const serviceStatus = table.serviceStatus ?? "In Service";

  // Three.js Setup & Lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 340;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(isDark ? 0x0a0f12 : 0x181c20);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    cameraRef.current = camera;
    updateCameraPosition();

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xfff3e0, 0.9);
    scene.add(ambientLight);

    const warmSpot = new THREE.SpotLight(0xffbe76, 3.8);
    warmSpot.position.set(2.5, 4.8, 2.5);
    warmSpot.angle = Math.PI / 4.2;
    warmSpot.penumbra = 0.55;
    warmSpot.castShadow = true;
    warmSpot.shadow.mapSize.width = 1024;
    warmSpot.shadow.mapSize.height = 1024;
    warmSpot.shadow.bias = -0.0005;
    scene.add(warmSpot);

    const floorLight = new THREE.DirectionalLight(0x4a90e2, 0.6);
    floorLight.position.set(-3, 3, -3);
    scene.add(floorLight);

    // 5. Floor - Luxury Dark Tiles with Reflections
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0c1114,
      roughness: 0.18,
      metalness: 0.55,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    scene.add(floor);

    // Grid accent lines
    const gridHelper = new THREE.GridHelper(16, 16, 0x1f2937, 0x111827);
    gridHelper.position.y = 0.001;
    scene.add(gridHelper);

    // 6. Build 3D Table & Chairs Group
    rebuildTableScene(draftCapacity, draftShape, table.id);

    // 7. Render Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    // Resize Observer
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      cameraRef.current.aspect = newW / newH;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(newW, newH);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update 3D Model when draft values change
  useEffect(() => {
    rebuildTableScene(draftCapacity, draftShape, table.id);
  }, [draftCapacity, draftShape, table.id]);

  // Update view mode (3D angle vs Top View)
  useEffect(() => {
    if (viewMode === "top") {
      cameraTargetRef.current = {
        phi: 0.05, // straight down
        theta: 0,
        radius: 4.5,
      };
    } else {
      cameraTargetRef.current = {
        phi: 0.65, // tilted isometric 3D
        theta: 0.8,
        radius: 4.8,
      };
    }
    updateCameraPosition();
  }, [viewMode]);

  function updateCameraPosition() {
    if (!cameraRef.current) return;
    const { phi, theta, radius } = cameraTargetRef.current;
    const x = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.cos(theta);

    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(0, 0.45, 0);
  }

  // Build Table, Chairs, Cutlery, Centerpiece, Table Badge
  function rebuildTableScene(
    capacity: number,
    shape: "square" | "round" | "rectangle",
    tableId: string
  ) {
    if (!sceneRef.current) return;
    const scene = sceneRef.current;

    if (tableGroupRef.current) {
      scene.remove(tableGroupRef.current);
    }

    const group = new THREE.Group();
    tableGroupRef.current = group;

    // --- MATERIALS ---
    // Luxury dark walnut wood with golden bevel
    const tableTopMat = new THREE.MeshStandardMaterial({
      color: 0x3d2314,
      roughness: 0.35,
      metalness: 0.15,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.85,
      roughness: 0.25,
    });
    const brassLegMat = new THREE.MeshStandardMaterial({
      color: 0x1f1610,
      roughness: 0.4,
      metalness: 0.6,
    });
    const cushionMat = new THREE.MeshStandardMaterial({
      color: 0xe5dfd5, // Cream/beige luxury upholstery
      roughness: 0.65,
      metalness: 0.05,
    });
    const porcelainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.1,
      metalness: 0.1,
    });

    // --- TABLE TOP ---
    let tableWidth = 1.4;
    let tableDepth = 1.4;
    let tableMesh: THREE.Mesh;

    if (shape === "round") {
      tableWidth = 1.5;
      tableDepth = 1.5;
      const topGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.07, 48);
      tableMesh = new THREE.Mesh(topGeo, tableTopMat);
      tableMesh.position.y = 0.75;
      tableMesh.castShadow = true;
      tableMesh.receiveShadow = true;
      group.add(tableMesh);

      // Gold rim
      const rimGeo = new THREE.TorusGeometry(0.75, 0.015, 16, 48);
      rimGeo.rotateX(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, goldMat);
      rim.position.y = 0.75;
      group.add(rim);

      // Pedestal base
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 0.72, 32), brassLegMat);
      pedestal.position.y = 0.36;
      pedestal.castShadow = true;
      group.add(pedestal);

      const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 32), goldMat);
      baseDisc.position.y = 0.02;
      group.add(baseDisc);
    } else {
      if (shape === "rectangle" || capacity > 4) {
        tableWidth = 1.9;
        tableDepth = 1.25;
      } else {
        tableWidth = 1.35;
        tableDepth = 1.35;
      }

      // Rounded Box for modern luxury tabletop
      const topGeo = new THREE.BoxGeometry(tableWidth, 0.065, tableDepth);
      tableMesh = new THREE.Mesh(topGeo, tableTopMat);
      tableMesh.position.y = 0.75;
      tableMesh.castShadow = true;
      tableMesh.receiveShadow = true;
      group.add(tableMesh);

      // Gold accent edge frame
      const rimGeo = new THREE.BoxGeometry(tableWidth + 0.02, 0.02, tableDepth + 0.02);
      const rim = new THREE.Mesh(rimGeo, goldMat);
      rim.position.y = 0.75;
      group.add(rim);

      // 4 Tapered legs with gold caps
      const legPositions = [
        [-tableWidth / 2 + 0.12, -tableDepth / 2 + 0.12],
        [tableWidth / 2 - 0.12, -tableDepth / 2 + 0.12],
        [-tableWidth / 2 + 0.12, tableDepth / 2 - 0.12],
        [tableWidth / 2 - 0.12, tableDepth / 2 - 0.12],
      ];

      legPositions.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.72, 16), brassLegMat);
        leg.position.set(lx, 0.36, lz);
        leg.castShadow = true;
        group.add(leg);

        // Gold tip
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.08, 16), goldMat);
        foot.position.set(lx, 0.04, lz);
        group.add(foot);
      });
    }

    // Centerpiece: Plant pot + Warm Candle
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.09, 24), brassLegMat);
    pot.position.set(0, 0.825, 0);
    group.add(pot);

    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.08, 1),
      new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.7 })
    );
    foliage.position.set(0, 0.89, 0);
    group.add(foliage);

    // Warm mini candle
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 16), goldMat);
    candle.position.set(0.14, 0.81, 0);
    group.add(candle);

    // --- TABLE ID BADGE ON TABLETOP ---
    const badgeCanvas = document.createElement("canvas");
    badgeCanvas.width = 256;
    badgeCanvas.height = 128;
    const ctx = badgeCanvas.getContext("2d");
    if (ctx) {
      // Golden bordered luxury pill badge
      ctx.fillStyle = "rgba(18, 14, 10, 0.9)";
      ctx.beginPath();
      ctx.roundRect(14, 14, 228, 100, 26);
      ctx.fill();

      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.font = "bold 52px 'Space Grotesk', sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tableId, 128, 64);
    }

    const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
    const badgeGeo = new THREE.PlaneGeometry(0.34, 0.17);
    const badgeMat = new THREE.MeshStandardMaterial({
      map: badgeTexture,
      transparent: true,
      roughness: 0.3,
    });
    const badge = new THREE.Mesh(badgeGeo, badgeMat);
    badge.rotation.x = -Math.PI / 2;
    badge.position.set(0, 0.785, 0.16);
    group.add(badge);

    // --- CHAIRS & PLATES BASED ON CAPACITY ---
    const chairPositions = computeChairPositions(capacity, shape, tableWidth, tableDepth);

    chairPositions.forEach(({ x, z, rotationAngle }) => {
      // 1. Chair Model
      const chair = createLuxuryChair(cushionMat, goldMat, brassLegMat);
      chair.position.set(x, 0, z);
      chair.rotation.y = rotationAngle;
      group.add(chair);

      // 2. Plate & Cutlery set on tabletop rim in front of this chair
      // Distance from center to plate
      const length = Math.sqrt(x * x + z * z) || 1;
      const dirX = x / length;
      const dirZ = z / length;
      const plateRadius = Math.min(tableWidth, tableDepth) / 2 - 0.18;
      const px = dirX * plateRadius;
      const pz = dirZ * plateRadius;

      const plateGroup = new THREE.Group();
      plateGroup.position.set(px, 0.784, pz);
      plateGroup.rotation.y = rotationAngle;

      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.012, 32), porcelainMat);
      plate.castShadow = true;
      plateGroup.add(plate);

      const innerPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.007, 32), porcelainMat);
      innerPlate.position.y = 0.006;
      plateGroup.add(innerPlate);

      // Cutlery relative to plate orientation
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, 0.08), goldMat);
      fork.position.set(-0.11, 0.004, 0);
      plateGroup.add(fork);

      const knife = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.004, 0.085), goldMat);
      knife.position.set(0.11, 0.004, 0);
      plateGroup.add(knife);

      group.add(plateGroup);
    });

    scene.add(group);
  }

  // Luxury Armchair 3D Generator (matching reference image)
  function createLuxuryChair(
    cushionMat: THREE.Material,
    goldMat: THREE.Material,
    woodMat: THREE.Material
  ) {
    const chair = new THREE.Group();

    // 1. Seat Cushion - Rounded soft square cushion
    const seatGeo = new THREE.BoxGeometry(0.38, 0.08, 0.36);
    const seat = new THREE.Mesh(seatGeo, cushionMat);
    seat.position.set(0, 0.44, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    chair.add(seat);

    // 2. Seat Base Trim (Gold accent rim)
    const seatTrimGeo = new THREE.BoxGeometry(0.39, 0.02, 0.37);
    const seatTrim = new THREE.Mesh(seatTrimGeo, goldMat);
    seatTrim.position.set(0, 0.40, 0);
    chair.add(seatTrim);

    // 3. Backrest Cushion - Curved and padded upright back
    const backCushionGeo = new THREE.BoxGeometry(0.36, 0.36, 0.07);
    const backCushion = new THREE.Mesh(backCushionGeo, cushionMat);
    backCushion.position.set(0, 0.64, 0.16);
    backCushion.rotation.x = 0.08; // subtle ergonomic tilt
    backCushion.castShadow = true;
    chair.add(backCushion);

    // 4. Backrest Outer Shell / Wood Frame with Gold Trim
    const backFrameGeo = new THREE.BoxGeometry(0.38, 0.38, 0.03);
    const backFrame = new THREE.Mesh(backFrameGeo, woodMat);
    backFrame.position.set(0, 0.64, 0.20);
    backFrame.rotation.x = 0.08;
    backFrame.castShadow = true;
    chair.add(backFrame);

    const backGoldRimGeo = new THREE.BoxGeometry(0.386, 0.02, 0.04);
    const backGoldRim = new THREE.Mesh(backGoldRimGeo, goldMat);
    backGoldRim.position.set(0, 0.83, 0.215);
    backGoldRim.rotation.x = 0.08;
    chair.add(backGoldRim);

    // 5. Curved Armrests (Left & Right) with Gold Caps
    [-0.19, 0.19].forEach((xSide) => {
      // Horizontal armrest pad
      const armGeo = new THREE.BoxGeometry(0.045, 0.04, 0.28);
      const arm = new THREE.Mesh(armGeo, cushionMat);
      arm.position.set(xSide, 0.58, 0.02);
      arm.castShadow = true;
      chair.add(arm);

      // Gold underside bracket
      const bracketGeo = new THREE.BoxGeometry(0.03, 0.16, 0.03);
      const bracket = new THREE.Mesh(bracketGeo, goldMat);
      bracket.position.set(xSide, 0.49, -0.06);
      chair.add(bracket);
    });

    // 6. Solid Tapered Legs (Dark walnut with gold brass sleeves)
    const legGeo = new THREE.CylinderGeometry(0.016, 0.011, 0.40, 16);
    const legOffsets = [
      [-0.16, -0.14, 0.05, 0.05],  // front-left
      [0.16, -0.14, 0.05, -0.05],  // front-right
      [-0.16, 0.14, -0.06, 0.05],  // back-left
      [0.16, 0.14, -0.06, -0.05],  // back-right
    ];

    legOffsets.forEach(([lx, lz, tiltX, tiltZ]) => {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lx, 0.20, lz);
      leg.rotation.x = tiltX;
      leg.rotation.z = tiltZ;
      leg.castShadow = true;
      chair.add(leg);

      // Gold bottom ferrule / foot-cap
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.06, 16), goldMat);
      ferrule.position.set(lx * 1.08, 0.03, lz * 1.08);
      chair.add(ferrule);
    });

    return chair;
  }

  // Calculate chair coordinates according to capacity & shape
  // In chair local space: chair faces -Z (towards the table), back is at +Z
  function computeChairPositions(
    capacity: number,
    shape: "square" | "round" | "rectangle",
    tableW: number,
    tableD: number
  ) {
    const list: Array<{ x: number; z: number; rotationAngle: number }> = [];

    if (shape === "round") {
      const radius = 0.98;
      for (let i = 0; i < capacity; i++) {
        const angle = (i / capacity) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        // Rotation angle so chair faces the center (0,0,0)
        const rotationAngle = -angle + Math.PI / 2;
        list.push({ x, z, rotationAngle });
      }
      return list;
    }

    if (capacity === 2) {
      // 1 Top (z < 0, faces +Z), 1 Bottom (z > 0, faces -Z)
      const distZ = tableD / 2 + 0.36;
      list.push({ x: 0, z: -distZ, rotationAngle: Math.PI }); // Top chair facing down (+Z)
      list.push({ x: 0, z: distZ, rotationAngle: 0 });        // Bottom chair facing up (-Z)
    } else if (capacity === 4) {
      // 1 on each of 4 sides, all facing inward to the table
      const distZ = tableD / 2 + 0.36;
      const distX = tableW / 2 + 0.36;
      list.push({ x: 0, z: -distZ, rotationAngle: Math.PI });      // Top chair
      list.push({ x: 0, z: distZ, rotationAngle: 0 });             // Bottom chair
      list.push({ x: -distX, z: 0, rotationAngle: -Math.PI / 2 }); // Left chair facing right (+X)
      list.push({ x: distX, z: 0, rotationAngle: Math.PI / 2 });   // Right chair facing left (-X)
    } else if (capacity === 6) {
      // 2 on Top, 2 on Bottom, 1 on Left, 1 on Right
      const distZ = tableD / 2 + 0.36;
      const distX = tableW / 2 + 0.36;
      const spacing = 0.52;

      list.push({ x: -spacing, z: -distZ, rotationAngle: Math.PI });
      list.push({ x: spacing, z: -distZ, rotationAngle: Math.PI });
      list.push({ x: -spacing, z: distZ, rotationAngle: 0 });
      list.push({ x: spacing, z: distZ, rotationAngle: 0 });
      list.push({ x: -distX, z: 0, rotationAngle: -Math.PI / 2 });
      list.push({ x: distX, z: 0, rotationAngle: Math.PI / 2 });
    } else if (capacity === 8) {
      // 3 Top, 3 Bottom, 1 Left, 1 Right
      const distZ = tableD / 2 + 0.36;
      const distX = tableW / 2 + 0.36;
      const spacing = 0.56;

      list.push({ x: -spacing, z: -distZ, rotationAngle: Math.PI });
      list.push({ x: 0, z: -distZ, rotationAngle: Math.PI });
      list.push({ x: spacing, z: -distZ, rotationAngle: Math.PI });

      list.push({ x: -spacing, z: distZ, rotationAngle: 0 });
      list.push({ x: 0, z: distZ, rotationAngle: 0 });
      list.push({ x: spacing, z: distZ, rotationAngle: 0 });

      list.push({ x: -distX, z: 0, rotationAngle: -Math.PI / 2 });
      list.push({ x: distX, z: 0, rotationAngle: Math.PI / 2 });
    } else {
      // Generic distributed layout
      const radius = Math.max(tableW, tableD) / 2 + 0.40;
      for (let i = 0; i < capacity; i++) {
        const angle = (i / capacity) * Math.PI * 2;
        list.push({
          x: Math.cos(angle) * radius,
          z: Math.sin(angle) * radius,
          rotationAngle: -angle + Math.PI / 2,
        });
      }
    }

    return list;
  }

  // Mouse & Touch Orbit Controls Handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - previousMousePositionRef.current.x;
    const deltaY = e.clientY - previousMousePositionRef.current.y;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };

    cameraTargetRef.current.theta -= deltaX * 0.01;
    cameraTargetRef.current.phi = Math.max(
      0.15,
      Math.min(Math.PI / 2.05, cameraTargetRef.current.phi + deltaY * 0.01)
    );
    updateCameraPosition();
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleZoom = (direction: "in" | "out") => {
    const factor = direction === "in" ? -0.45 : 0.45;
    cameraTargetRef.current.radius = Math.max(2.6, Math.min(8.5, cameraTargetRef.current.radius + factor));
    updateCameraPosition();
  };

  const handleResetView = () => {
    setViewMode("3d");
    cameraTargetRef.current = {
      phi: 0.65,
      theta: 0.8,
      radius: 4.8,
    };
    updateCameraPosition();
  };

  const handleRotateCompass = (direction: "cw" | "ccw") => {
    cameraTargetRef.current.theta += direction === "cw" ? Math.PI / 4 : -Math.PI / 4;
    updateCameraPosition();
  };

  // Save changes
  const handleSave = () => {
    const updated: DashboardTable = {
      ...table,
      capacity: Number(draftCapacity),
      shape: draftShape,
      status: draftStatus,
      zone: draftZone,
      location: `${draftZone} · ${table.id}`,
    };
    onUpdateTable(updated);
    setIsEditing(false);
    showDashboardSuccess(
      "Table Layout Updated",
      `${table.id} configured with ${draftCapacity} chairs (${draftShape} table).`
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 100,
        background: "rgba(0, 0, 0, 0.72)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        overflow: "hidden",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "920px",
          maxWidth: "97%",
          maxHeight: "560px",
          height: "94%",
          background: isDark ? "#0c1215" : "#ffffff",
          borderRadius: "16px",
          border: `1px solid ${border}`,
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255,255,255,0.06)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          color: foreground,
        }}
      >
        {/* HEADER BAR */}
        <header
          style={{
            padding: "12px 18px",
            borderBottom: `1px solid ${border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: isDark ? "rgba(18, 26, 31, 0.8)" : "rgba(245, 247, 250, 0.8)",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {/* Table icon */}
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                background: "rgba(212, 175, 55, 0.12)",
                border: "1px solid rgba(212, 175, 55, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#d4af37",
              }}
            >
              <Armchair size={18} />
            </div>

            <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: "15px",
                  fontWeight: 900,
                  letterSpacing: "0.4px",
                  color: foreground,
                }}
              >
                TABLE {table.id}
              </h2>
              <span style={{ fontSize: "11px", color: muted, fontWeight: 700 }}>—</span>
              <span style={{ fontSize: "11px", color: muted, fontWeight: 700, letterSpacing: "0.5px" }}>
                TABLE LAYOUT
              </span>
            </div>

            {/* Occupancy Badge */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "3px 9px",
                borderRadius: "20px",
                background:
                  draftStatus === "Occupied"
                    ? "rgba(245, 158, 11, 0.15)"
                    : draftStatus === "Reserved"
                    ? "rgba(59, 130, 246, 0.15)"
                    : "rgba(16, 185, 129, 0.15)",
                border: `1px solid ${
                  draftStatus === "Occupied"
                    ? "rgba(245, 158, 11, 0.35)"
                    : draftStatus === "Reserved"
                    ? "rgba(59, 130, 246, 0.35)"
                    : "rgba(16, 185, 129, 0.35)"
                }`,
                fontSize: "9px",
                fontWeight: 800,
                color:
                  draftStatus === "Occupied"
                    ? "#f59e0b"
                    : draftStatus === "Reserved"
                    ? "#3b82f6"
                    : "#10b981",
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background:
                    draftStatus === "Occupied"
                      ? "#f59e0b"
                      : draftStatus === "Reserved"
                      ? "#3b82f6"
                      : "#10b981",
                }}
              />
              {draftStatus.toUpperCase()}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "8px",
              border: `1px solid ${border}`,
              background: "transparent",
              color: muted,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.15s ease",
            }}
          >
            <X size={15} />
          </button>
        </header>

        {/* BODY SPLIT: 3D VIEWPORT (LEFT) & TABLE DETAILS PANEL (RIGHT) */}
        <div style={{ flex: 1, display: "flex", minHeight: 0, overflow: "hidden" }}>
          {/* LEFT: 3D INTERACTIVE CANVAS & CONTROLS */}
          <div
            style={{
              flex: 1.25,
              position: "relative",
              background: isDark ? "#090d0f" : "#14171a",
              borderRight: `1px solid ${border}`,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Top Toolbar overlay on 3D View */}
            <div
              style={{
                position: "absolute",
                top: "12px",
                left: "14px",
                right: "14px",
                zIndex: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                pointerEvents: "none",
              }}
            >
              {/* 3D View vs Top View Toggle */}
              <div
                style={{
                  display: "inline-flex",
                  background: "rgba(16, 22, 26, 0.85)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "8px",
                  padding: "2px",
                  backdropFilter: "blur(8px)",
                  pointerEvents: "auto",
                }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode("3d")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: 0,
                    fontSize: "9px",
                    fontWeight: 800,
                    cursor: "pointer",
                    background: viewMode === "3d" ? "#1e5338" : "transparent",
                    color: viewMode === "3d" ? "#ffffff" : muted,
                    boxShadow: viewMode === "3d" ? "0 2px 6px rgba(0,0,0,0.3)" : "none",
                  }}
                >
                  <Box size={12} />
                  3D View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("top")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: 0,
                    fontSize: "9px",
                    fontWeight: 800,
                    cursor: "pointer",
                    background: viewMode === "top" ? "#1e5338" : "transparent",
                    color: viewMode === "top" ? "#ffffff" : muted,
                    boxShadow: viewMode === "top" ? "0 2px 6px rgba(0,0,0,0.3)" : "none",
                  }}
                >
                  <Layers size={12} />
                  Top View
                </button>
              </div>

              {/* Zoom & Reset Controls */}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  background: "rgba(16, 22, 26, 0.85)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "8px",
                  padding: "2px",
                  backdropFilter: "blur(8px)",
                  pointerEvents: "auto",
                }}
              >
                <button
                  type="button"
                  onClick={() => handleZoom("out")}
                  title="Zoom Out"
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "6px",
                    border: 0,
                    background: "transparent",
                    color: foreground,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ZoomOut size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => handleZoom("in")}
                  title="Zoom In"
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "6px",
                    border: 0,
                    background: "transparent",
                    color: foreground,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ZoomIn size={13} />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset View"
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "6px",
                    border: 0,
                    background: "transparent",
                    color: foreground,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>

            {/* Canvas Container */}
            <div
              ref={mountRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{
                width: "100%",
                height: "100%",
                cursor: "grab",
                outline: "none",
              }}
            />

            {/* Bottom Floating Overlays (Compass & Chair Count) */}
            <div
              style={{
                position: "absolute",
                bottom: "12px",
                left: "14px",
                right: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                pointerEvents: "none",
              }}
            >
              {/* Mini Rotation Compass Widget */}
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  background: "rgba(16, 22, 26, 0.88)",
                  border: "1px solid rgba(255, 255, 255, 0.16)",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  placeItems: "center",
                  backdropFilter: "blur(8px)",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                  pointerEvents: "auto",
                }}
              >
                <button
                  type="button"
                  onClick={() => handleRotateCompass("ccw")}
                  title="Rotate Left"
                  style={{
                    background: "transparent",
                    border: 0,
                    color: foreground,
                    cursor: "pointer",
                    padding: 0,
                    display: "flex",
                  }}
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => handleRotateCompass("cw")}
                  title="Rotate Right"
                  style={{
                    background: "transparent",
                    border: 0,
                    color: foreground,
                    cursor: "pointer",
                    padding: 0,
                    display: "flex",
                  }}
                >
                  <RotateCw size={14} />
                </button>
              </div>

              {/* Floating Chair Badge */}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "rgba(16, 22, 26, 0.88)",
                  border: "1px solid rgba(212, 175, 55, 0.35)",
                  borderRadius: "8px",
                  padding: "5px 10px",
                  backdropFilter: "blur(8px)",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                }}
              >
                <Armchair size={13} color="#d4af37" />
                <span style={{ fontSize: "9.5px", fontWeight: 800, color: "#ffffff" }}>
                  Chairs: {draftCapacity}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: TABLE DETAILS PANEL */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              padding: "16px",
              overflowY: "auto",
              scrollbarWidth: "thin",
              background: cardSurface,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
              <h3 style={{ margin: 0, fontSize: "13px", fontWeight: 900, color: foreground }}>
                Table Details
              </h3>
              {isEditing && (
                <span
                  style={{
                    fontSize: "8.5px",
                    fontWeight: 800,
                    color: "#f59e0b",
                    background: "rgba(245, 158, 11, 0.15)",
                    padding: "2px 7px",
                    borderRadius: "6px",
                  }}
                >
                  EDITING MODE
                </span>
              )}
            </div>

            {/* DETAILS TABLE LIST */}
            <div style={{ display: "grid", gap: "8px", fontSize: "9px" }}>
              {/* 1. Table ID */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <Hash size={12} /> Table ID
                </span>
                <strong style={{ color: foreground, fontSize: "10px" }}>{table.id}</strong>
              </div>

              {/* 2. Seating Capacity */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <Users size={12} /> Seating Capacity
                </span>
                {isEditing ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <button
                      type="button"
                      disabled={draftCapacity <= 1}
                      onClick={() => setDraftCapacity((c) => Math.max(1, c - 1))}
                      style={{
                        width: "22px",
                        height: "22px",
                        borderRadius: "4px",
                        border: `1px solid ${border}`,
                        background: surface,
                        color: foreground,
                        cursor: "pointer",
                      }}
                    >
                      -
                    </button>
                    <span style={{ fontWeight: 800, minWidth: "32px", textAlign: "center" }}>
                      {draftCapacity} seats
                    </span>
                    <button
                      type="button"
                      disabled={draftCapacity >= 16}
                      onClick={() => setDraftCapacity((c) => Math.min(16, c + 1))}
                      style={{
                        width: "22px",
                        height: "22px",
                        borderRadius: "4px",
                        border: `1px solid ${border}`,
                        background: surface,
                        color: foreground,
                        cursor: "pointer",
                      }}
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <strong style={{ color: foreground }}>{draftCapacity} seats</strong>
                )}
              </div>

              {/* 3. Table Shape */}
              {isEditing && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "6px 0",
                    borderBottom: `1px solid ${border}`,
                  }}
                >
                  <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                    <Box size={12} /> Table Shape
                  </span>
                  <select
                    value={draftShape}
                    onChange={(e) => setDraftShape(e.target.value as any)}
                    style={{
                      background: surface,
                      border: `1px solid ${border}`,
                      borderRadius: "6px",
                      color: foreground,
                      padding: "3px 6px",
                      fontSize: "8.5px",
                      outline: "none",
                    }}
                  >
                    <option value="square">Square</option>
                    <option value="rectangle">Rectangle</option>
                    <option value="round">Round</option>
                  </select>
                </div>
              )}

              {/* 4. Occupancy */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <Compass size={12} /> Occupancy
                </span>
                {isEditing ? (
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as any)}
                    style={{
                      background: surface,
                      border: `1px solid ${border}`,
                      borderRadius: "6px",
                      color: foreground,
                      padding: "3px 6px",
                      fontSize: "8.5px",
                      outline: "none",
                    }}
                  >
                    <option value="Available">Available</option>
                    <option value="Occupied">Occupied</option>
                    <option value="Reserved">Reserved</option>
                  </select>
                ) : (
                  <span
                    style={{
                      fontWeight: 800,
                      color:
                        draftStatus === "Occupied"
                          ? "#f59e0b"
                          : draftStatus === "Reserved"
                          ? "#3b82f6"
                          : "#10b981",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <span
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background:
                          draftStatus === "Occupied"
                            ? "#f59e0b"
                            : draftStatus === "Reserved"
                            ? "#3b82f6"
                            : "#10b981",
                      }}
                    />
                    {draftStatus}
                  </span>
                )}
              </div>

              {/* 5. Active Orders */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <FileText size={12} /> Active Orders
                </span>
                <strong style={{ color: foreground }}>
                  {activeOrders.length} {activeOrders.length === 1 ? "order" : "orders"}
                </strong>
              </div>

              {/* 6. Assigned Robot */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <Bot size={12} /> Assigned Robot
                </span>
                <strong style={{ color: foreground }}>{assignedRobot}</strong>
              </div>

              {/* 7. Table Zone */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <MapPin size={12} /> Table Zone
                </span>
                {isEditing ? (
                  <input
                    type="text"
                    value={draftZone}
                    onChange={(e) => setDraftZone(e.target.value)}
                    style={{
                      background: surface,
                      border: `1px solid ${border}`,
                      borderRadius: "6px",
                      color: foreground,
                      padding: "3px 6px",
                      fontSize: "8.5px",
                      width: "110px",
                      textAlign: "right",
                    }}
                  />
                ) : (
                  <strong style={{ color: foreground }}>{draftZone}</strong>
                )}
              </div>

              {/* 8. Table Position */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <Target size={12} /> Table Position
                </span>
                <strong style={{ color: foreground }}>
                  X {posX} m / Y {posY} m
                </strong>
              </div>

              {/* 9. Accessibility */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                  borderBottom: `1px solid ${border}`,
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <Radio size={12} /> Accessibility
                </span>
                <span style={{ color: "#10b981", fontWeight: 800, display: "flex", alignItems: "center", gap: "4px" }}>
                  <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#10b981" }} />
                  {accessibility}
                </span>
              </div>

              {/* 10. Service Status */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 0",
                }}
              >
                <span style={{ color: muted, display: "flex", alignItems: "center", gap: "5px" }}>
                  <Settings size={12} /> Service Status
                </span>
                <span style={{ color: "#10b981", fontWeight: 800, display: "flex", alignItems: "center", gap: "4px" }}>
                  <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#10b981" }} />
                  {serviceStatus}
                </span>
              </div>
            </div>

            {/* ACTION BUTTONS (Edit Layout / Save Changes / Cancel) */}
            <div style={{ marginTop: "auto", paddingTop: "14px", display: "flex", gap: "8px" }}>
              {isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftCapacity(table.capacity);
                      setDraftShape(table.shape || "square");
                      setDraftStatus(table.status);
                      setDraftZone(table.zone || "Dining Area A");
                      setIsEditing(false);
                    }}
                    style={{
                      flex: 1,
                      minHeight: "32px",
                      borderRadius: "8px",
                      border: `1px solid ${border}`,
                      background: surface,
                      color: foreground,
                      fontSize: "9px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "5px",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    style={{
                      flex: 1.4,
                      minHeight: "32px",
                      borderRadius: "8px",
                      border: 0,
                      background: "#28704b",
                      color: "#ffffff",
                      fontSize: "9px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "5px",
                      boxShadow: "0 4px 12px rgba(40, 112, 75, 0.35)",
                    }}
                  >
                    <Save size={13} />
                    Save Changes
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    style={{
                      flex: 1,
                      minHeight: "32px",
                      borderRadius: "8px",
                      border: `1px solid ${border}`,
                      background: surface,
                      color: foreground,
                      fontSize: "9px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "5px",
                    }}
                  >
                    <Edit3 size={13} />
                    Edit Layout
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    style={{
                      flex: 1.2,
                      minHeight: "32px",
                      borderRadius: "8px",
                      border: 0,
                      background: "#28704b",
                      color: "#ffffff",
                      fontSize: "9px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "5px",
                    }}
                  >
                    <Check size={13} />
                    Done
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
