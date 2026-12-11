import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Baby,
  Bone,
  Brain,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Ear,
  Eye,
  HeartPulse,
  Layers,
  MapPin,
  Microscope,
  Moon,
  ScanLine,
  Scissors,
  Siren,
  Smile,
  Stethoscope,
  Sun,
  X,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useHospital } from '../contexts/HospitalContext';
import { DepartmentIcon, MedicalImage } from './IconRegistry';
import { RevealUp, useGsapStagger } from './MotionEffects';
import emergencyImg from '../assets/images/elite_emergency_department.png';
import receptionImg from '../assets/images/elite_hospital_reception.png';
import diagnosticImg from '../assets/images/facility_diagnostic_lab_1794588343814.jpg';
import surgicalImg from '../assets/images/facility_surgical_suite_1794588343224.jpg';

interface WingMeta {
  id: string;
  deptId: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  camPos: [number, number, number];
  target: [number, number, number];
}

interface FloorHighlightBadge {
  labelAr: string;
  labelEn: string;
  iconKey: 'siren' | 'lab' | 'radiology' | 'dental' | 'clinic' | 'pediatrics' | 'ent' | 'eye' | 'cardio' | 'ortho' | 'neuro' | 'obgyn' | 'surgery';
}

interface FloorMeta {
  id: string;
  code: string;
  wingId: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  imageUrl: string;
  matchKeywords: string[];
  highlights: FloorHighlightBadge[];
}

function renderFloorHighlightIcon(key: FloorHighlightBadge['iconKey']) {
  switch (key) {
    case 'siren':
      return <Siren className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />;
    case 'lab':
      return <Microscope className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />;
    case 'radiology':
      return <ScanLine className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />;
    case 'dental':
      return <Smile className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />;
    case 'pediatrics':
      return <Baby className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />;
    case 'ent':
      return <Ear className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />;
    case 'eye':
      return <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />;
    case 'cardio':
      return <HeartPulse className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />;
    case 'ortho':
      return <Bone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />;
    case 'neuro':
      return <Brain className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />;
    case 'obgyn':
      return <Activity className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400 shrink-0" />;
    case 'surgery':
      return <Scissors className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    default:
      return <Stethoscope className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" />;
  }
}

export const HOSPITAL_FLOORS: FloorMeta[] = [
  {
    id: 'ground',
    code: 'G',
    wingId: 'emergency-er',
    nameAr: 'الطابق الأرضي',
    nameEn: 'Ground Floor',
    descAr: 'يضم الاستقبال الرئيسي، وحدة الطوارئ والإسعاف 24/7، المركز التشخيصي والمختبرات، وعيادات الأسنان.',
    descEn: 'Houses Main Reception, 24/7 Emergency & Triage, Diagnostics & Lab Hub, and Dental Clinics.',
    imageUrl: emergencyImg,
    matchKeywords: ['الطابق الأرضي', 'Ground Floor'],
    highlights: [
      { labelAr: 'الطوارئ 24/7', labelEn: '24/7 Emergency', iconKey: 'siren' },
      { labelAr: 'المختبرات', labelEn: 'Pathology Lab', iconKey: 'lab' },
      { labelAr: 'الأشعة التشخيصية', labelEn: 'Radiology', iconKey: 'radiology' },
      { labelAr: 'طب الأسنان', labelEn: 'Dental Clinics', iconKey: 'dental' },
    ],
  },
  {
    id: 'floor-1',
    code: '1F',
    wingId: 'main-tower',
    nameAr: 'الطابق الأول',
    nameEn: 'First Floor',
    descAr: 'يضم عيادات الباطنية، طب الأطفال، الأنف والأذن والحنجرة، وطب العيون.',
    descEn: 'Houses Internal Medicine, Pediatrics, ENT, and Ophthalmology outpatient clinics.',
    imageUrl: receptionImg,
    matchKeywords: ['الطابق الأول', 'Floor 1'],
    highlights: [
      { labelAr: 'الطب الباطني', labelEn: 'Internal Medicine', iconKey: 'clinic' },
      { labelAr: 'طب الأطفال', labelEn: 'Pediatrics', iconKey: 'pediatrics' },
      { labelAr: 'الأنف والأذن', labelEn: 'ENT Clinic', iconKey: 'ent' },
      { labelAr: 'طب العيون', labelEn: 'Ophthalmology', iconKey: 'eye' },
    ],
  },
  {
    id: 'floor-2',
    code: '2F',
    wingId: 'main-tower',
    nameAr: 'الطابق الثاني',
    nameEn: 'Second Floor',
    descAr: 'يضم مركز أمراض القلب والأوعية الدموية، جراحة العظام، وعيادات المخ والأعصاب.',
    descEn: 'Houses Cardiology & Vascular Care, Orthopedics, and Neurology specialty clinics.',
    imageUrl: diagnosticImg,
    matchKeywords: ['الطابق الثاني', 'Floor 2'],
    highlights: [
      { labelAr: 'مركز القلب', labelEn: 'Cardiology', iconKey: 'cardio' },
      { labelAr: 'جراحة العظام', labelEn: 'Orthopedics', iconKey: 'ortho' },
      { labelAr: 'المخ والأعصاب', labelEn: 'Neurology', iconKey: 'neuro' },
    ],
  },
  {
    id: 'floor-3',
    code: '3F+',
    wingId: 'surgical-pavilion',
    nameAr: 'الطابق الثالث والأجنحة الجراحية',
    nameEn: 'Third Floor & Surgical Suites',
    descAr: 'يضم قسم النساء والولادة، وأجنحة العمليات والجراحة العامة والمناظير المتقدمة.',
    descEn: 'Houses Obstetrics & Gynecology, General Surgery, and advanced laparoscopic operating suites.',
    imageUrl: surgicalImg,
    matchKeywords: ['الطابق الثالث', 'الطابق الرابع', 'Floor 3', 'Floor 4'],
    highlights: [
      { labelAr: 'النساء والولادة', labelEn: 'OB/GYN', iconKey: 'obgyn' },
      { labelAr: 'أجنحة العمليات', labelEn: 'Surgical Suites', iconKey: 'surgery' },
    ],
  },
];

const WINGS: WingMeta[] = [
  {
    id: 'main-tower',
    deptId: 'dept-cardiology',
    nameAr: 'البرج الرئيسي وعيادات القلب والباطنية',
    nameEn: 'Main Clinical Tower (Cardiology & Internal)',
    descAr: 'يضم العيادات التخصصية، القلب، الباطنية، وصالة الاستقبال الزجاجية.',
    descEn: 'Houses Cardiology, Internal Medicine, specialty clinics, and the sunlit reception atrium.',
    camPos: [16, 12, 18],
    target: [0, 3, 0],
  },
  {
    id: 'surgical-pavilion',
    deptId: 'dept-surgery',
    nameAr: 'جناح العمليات والجراحة والعظام',
    nameEn: 'Surgical & Orthopedic Pavilion',
    descAr: 'غرف عمليات معقمة، جراحة المناظير، ووحدة العظام والمهبط الإسعافي.',
    descEn: 'Equipped operating suites, laparoscopic wing, orthopedics, and rooftop helipad.',
    camPos: [-14, 11, 14],
    target: [-6.5, 2.5, 1.5],
  },
  {
    id: 'diagnostics-lab',
    deptId: 'dept-lab',
    nameAr: 'المركز التشخيصي والمختبرات والأشعة',
    nameEn: 'Diagnostics, Lab & Radiology Hub',
    descAr: 'وحدة الرنين المغناطيسي، الأشعة المقطعية، ومختبر الباثولوجي الآلي.',
    descEn: 'MRI, multi-slice CT imaging, and automated clinical pathology laboratories.',
    camPos: [15, 9, -12],
    target: [6.5, 2, -2],
  },
  {
    id: 'emergency-er',
    deptId: 'dept-emergency',
    nameAr: 'وحدة الطوارئ والرعاية العاجلة',
    nameEn: 'Emergency & Urgent Care Wing',
    descAr: 'مدخل إسعافي مباشر مع مسار فرز سريع متاح 24 ساعة.',
    descEn: 'Dedicated ambulance access bay and 24/7 rapid clinical triage.',
    camPos: [10, 8, 15],
    target: [4.5, 1.5, 6.2],
  },
];

function createFacadeTexture(isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isNight ? '#10233d' : '#e6eff8';
  ctx.fillRect(0, 0, 256, 256);

  const cols = 8;
  const rows = 8;
  const pad = 4;
  const w = 256 / cols;
  const h = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = isNight
        ? (r + c) % 3 === 0
          ? '#38bdf8'
          : '#1e3a5f'
        : '#0284c7';
      ctx.fillRect(c * w + pad, r * h + pad, w - pad * 2, h - pad * 2);
      ctx.fillStyle = isNight ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.35)';
      ctx.fillRect(c * w + pad, r * h + pad, (w - pad * 2) * 0.35, h - pad * 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGroundTexture(isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isNight ? '#0a1628' : '#e2e8f0';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = isNight ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

export const Campus3DViewer: React.FC<{
  onBookWing?: (deptId: string) => void;
  onSelectDepartment?: (deptId: string) => void;
}> = ({ onBookWing, onSelectDepartment }) => {
  const { lang, dir, t, formatNumber } = useI18n();
  const { approvedDepartments, approvedServices } = useHospital();
  const mountRef = useRef<HTMLDivElement>(null);
  const floorDeptsGridRef = useRef<HTMLDivElement | null>(null);

  const [selectedWing, setSelectedWing] = useState<WingMeta>(WINGS[0]);
  const [selectedFloorId, setSelectedFloorId] = useState<string>(HOSPITAL_FLOORS[0].id);
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [nightMode, setNightMode] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  useGsapStagger(floorDeptsGridRef, '[data-stagger-item]', [selectedFloorId, lang]);

  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const activeFloor =
    HOSPITAL_FLOORS.find((f) => f.id === selectedFloorId) || HOSPITAL_FLOORS[0];

  const floorDepartments = approvedDepartments.filter((dept) =>
    activeFloor.matchKeywords.some(
      (kw) =>
        dept.floorLabelAr?.includes(kw) || dept.floorLabelEn?.includes(kw)
    )
  );
  const floorDeptIds = new Set(floorDepartments.map((d) => d.id));
  const floorServices = approvedServices.filter((s) =>
    floorDeptIds.has(s.departmentId)
  );
  const selectedDepartment =
    floorDepartments.find((d) => d.id === selectedDeptId) || null;
  const selectedDeptServices = selectedDepartment
    ? floorServices.filter((s) => s.departmentId === selectedDepartment.id)
    : [];

  const targetCamPosRef = useRef(new THREE.Vector3(16, 12, 18));
  const targetLookAtRef = useRef(new THREE.Vector3(0, 2.5, 0));
  const transitioningRef = useRef(false);
  const sceneMaterialsRef = useRef<{
    scene?: THREE.Scene;
    facadeMat?: THREE.MeshStandardMaterial;
    groundMat?: THREE.MeshStandardMaterial;
    hemi?: THREE.HemisphereLight;
    keyLight?: THREE.DirectionalLight;
    requestRender?: () => void;
  }>({});

  const focusWing = (wing: WingMeta) => {
    setSelectedWing(wing);
    targetCamPosRef.current.set(...wing.camPos);
    targetLookAtRef.current.set(...wing.target);
    transitioningRef.current = true;
    sceneMaterialsRef.current.requestRender?.();
  };

  const handleSelectFloor = (floor: FloorMeta) => {
    setSelectedFloorId(floor.id);
    setSelectedDeptId(null);
    const matchingWing = WINGS.find((w) => w.id === floor.wingId);
    if (matchingWing) {
      focusWing(matchingWing);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeafe);
    scene.fog = new THREE.FogExp2(0xdbeafe, 0.014);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(16, 12, 18);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 8;
    controls.maxDistance = 42;
    controls.target.set(0, 2.5, 0);

    // 3-Point Studio + Outdoor Rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x94a3b8, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
    keyLight.position.set(18, 24, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -20;
    keyLight.shadow.camera.right = 20;
    keyLight.shadow.camera.top = 20;
    keyLight.shadow.camera.bottom = -20;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-14, 10, -16);
    scene.add(rimLight);

    // Ground & Plaza
    const groundTex = createGroundTexture(false);
    groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.88,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Shared architectural materials
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.72,
      metalness: 0.05,
    });
    const facadeTex = createFacadeTexture(false);
    facadeTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const facadeMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.18,
      metalness: 0.45,
    });
    const navyTrimMat = new THREE.MeshStandardMaterial({
      color: 0x0a192f,
      roughness: 0.35,
      metalness: 0.65,
    });
    const tealAccentMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.3,
      metalness: 0.25,
    });
    const emergencyRedMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.4,
      metalness: 0.2,
    });

    const clickables: THREE.Object3D[] = [];

    const registerWing = (group: THREE.Group, wingId: string) => {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.layers.enable(1);
          child.userData.wingId = wingId;
        }
      });
      clickables.push(group);
      scene.add(group);
    };

    // 1. Main Clinical Tower (Composite 6-part Group)
    const mainTower = new THREE.Group();
    const podium = new THREE.Mesh(new THREE.BoxGeometry(9, 1.6, 7), stoneMat);
    podium.position.set(0, 0.8, 0);
    const upperTower = new THREE.Mesh(new THREE.BoxGeometry(7.6, 5.2, 5.4), facadeMat);
    upperTower.position.set(0, 4.2, -0.4);
    const stoneFrame = new THREE.Mesh(new THREE.BoxGeometry(8.1, 5.5, 1.1), stoneMat);
    stoneFrame.position.set(0, 4.2, -2.7);
    const glassAtrium = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 3.2), facadeMat);
    glassAtrium.position.set(0, 1.6, 3.6);
    const roofCanopy = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.35, 6.2), navyTrimMat);
    roofCanopy.position.set(0, 6.95, -0.4);
    const medicalCrossH = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.2), tealAccentMat);
    medicalCrossH.position.set(0, 6.2, 2.35);
    const medicalCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 0.2), tealAccentMat);
    medicalCrossV.position.set(0, 6.2, 2.35);
    mainTower.add(podium, upperTower, stoneFrame, glassAtrium, roofCanopy, medicalCrossH, medicalCrossV);
    registerWing(mainTower, 'main-tower');

    // 2. Surgical Pavilion + Helipad (Composite 5-part Group)
    const surgicalGroup = new THREE.Group();
    surgicalGroup.position.set(-7.5, 0, 1.2);
    const surgBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.8, 6.2), stoneMat);
    surgBase.position.y = 1.9;
    const surgBand = new THREE.Mesh(new THREE.BoxGeometry(5.3, 1.3, 6.3), facadeMat);
    surgBand.position.y = 2.4;
    const skybridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.6), facadeMat);
    skybridge.position.set(3.5, 2.8, -0.5);
    const heliPadBase = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 0.3, 24), navyTrimMat);
    heliPadBase.position.set(0, 3.95, 0);
    const heliRing = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.45, 24), tealAccentMat);
    heliRing.rotation.x = -Math.PI / 2;
    heliRing.position.set(0, 4.12, 0);
    surgicalGroup.add(surgBase, surgBand, skybridge, heliPadBase, heliRing);
    registerWing(surgicalGroup, 'surgical-pavilion');

    // 3. Diagnostics & Lab Hub (Composite 4-part Group)
    const diagGroup = new THREE.Group();
    diagGroup.position.set(7.2, 0, -2.0);
    const diagBody = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.0, 5.2), stoneMat);
    diagBody.position.y = 1.5;
    const diagWindows = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.2, 4.2), facadeMat);
    diagWindows.position.y = 1.8;
    const diagRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.25, 5.4), tealAccentMat);
    diagRoof.position.y = 3.12;
    const diagBridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 1.6), facadeMat);
    diagBridge.position.set(-3.2, 1.5, 0.5);
    diagGroup.add(diagBody, diagWindows, diagRoof, diagBridge);
    registerWing(diagGroup, 'diagnostics-lab');

    // 4. Emergency Entrance Wing (Composite 4-part Group)
    const erGroup = new THREE.Group();
    erGroup.position.set(5.4, 0, 5.8);
    const erBody = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.1, 3.6), stoneMat);
    erBody.position.y = 1.05;
    const erCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.3, 2.2), navyTrimMat);
    erCanopy.position.set(0, 2.25, 1.4);
    const erBeacon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.25), emergencyRedMat);
    erBeacon.position.set(0, 2.25, 2.52);
    const erPillars = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.1, 12), navyTrimMat);
    erPillars.position.set(1.8, 1.05, 2.1);
    erGroup.add(erBody, erCanopy, erBeacon, erPillars);
    registerWing(erGroup, 'emergency-er');

    // Courtyard Reflecting Pool
    const pool = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.12, 2.2),
      new THREE.MeshPhysicalMaterial({
        color: 0x0284c7,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1,
      })
    );
    pool.position.set(0, 0.06, 7.2);
    scene.add(pool);

    // Instanced Courtyard Trees (>20 trees)
    const treeCount = 26;
    const trunkGeo = new THREE.CylinderGeometry(0.1, 0.15, 1.1, 8);
    const crownGeo = new THREE.ConeGeometry(0.65, 1.7, 10);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    trunks.castShadow = !isSoftwareGl;
    crowns.castShadow = !isSoftwareGl;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2;
      const radius = 12.5 + (i % 3) * 1.6;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const s = 0.85 + (i % 4) * 0.12;
      dummy.position.set(x, 0.55 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.6 * s, z);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    scene.add(trunks, crowns);

    // Raycasting on layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();

    const onPointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, true);
      if (hits.length > 0) {
        const wingId = hits[0].object.userData.wingId;
        const found = WINGS.find((w) => w.id === wingId);
        if (found) focusWing(found);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    controls.addEventListener('start', () => {
      transitioningRef.current = false;
    });

    // On-demand render scheduler with Software-GL safety
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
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
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (transitioningRef.current) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPosRef.current.x, 5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPosRef.current.y, 5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPosRef.current.z, 5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAtRef.current.x, 5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAtRef.current.y, 5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAtRef.current.z, 5, dt);
          if (camera.position.distanceTo(targetCamPosRef.current) < 0.08) {
            transitioningRef.current = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    sceneMaterialsRef.current = {
      scene,
      facadeMat,
      groundMat,
      hemi: hemiLight,
      keyLight,
      requestRender,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();
    setSceneReady(true);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      groundTex.dispose();
      facadeTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const refs = sceneMaterialsRef.current;
    if (!refs.scene || !refs.facadeMat || !refs.groundMat || !refs.hemi || !refs.keyLight) return;

    const bgHex = nightMode ? 0x07111e : 0xdbeafe;
    refs.scene.background = new THREE.Color(bgHex);
    refs.scene.fog = new THREE.FogExp2(bgHex, 0.014);
    refs.hemi.intensity = nightMode ? 0.35 : 0.9;
    refs.keyLight.intensity = nightMode ? 0.75 : 1.8;

    const nextFacade = createFacadeTexture(nightMode);
    refs.facadeMat.map?.dispose();
    refs.facadeMat.map = nextFacade;
    refs.facadeMat.needsUpdate = true;

    const nextGround = createGroundTexture(nightMode);
    refs.groundMat.map?.dispose();
    refs.groundMat.map = nextGround;
    refs.groundMat.needsUpdate = true;

    refs.requestRender?.();
  }, [nightMode]);

  return (
    <div className="space-y-6">
      <div className="relative w-full h-[540px] sm:h-[620px] rounded-2xl border border-[var(--border-subtle)] overflow-hidden bg-[#dbeafe] dark:bg-[#07111e]">
        {/* Isolated WebGL Canvas Container */}
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {!sceneReady && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 elite-skeleton flex items-center justify-center"
          />
        )}

        {/* Top-Start Selected Wing Info Card (Solid rgba, no backdrop-filter over WebGL) */}
        <div className="absolute top-4 start-4 z-10 max-w-xs sm:max-w-sm rounded-2xl elite-card bg-white/95 dark:bg-[#0b1728]/95 p-4 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300 mb-1">
            <Building2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>{t('campus3d.selectedWing')}</span>
          </div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
            {lang === 'ar' ? selectedWing.nameAr : selectedWing.nameEn}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
            {lang === 'ar' ? selectedWing.descAr : selectedWing.descEn}
          </p>
          {onBookWing && (
            <button
              type="button"
              onClick={() => onBookWing(selectedWing.deptId)}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 active:scale-95 transition-all shadow-xs cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{t('campus3d.bookWing')}</span>
            </button>
          )}
        </div>

        {/* Collapsible Bottom Control Dock (No backdrop-filter over WebGL) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 max-w-[94vw] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setControlsCollapsed((v) => !v)}
            className="mb-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-900 dark:bg-slate-800/90 dark:hover:bg-slate-800 text-white text-xs font-medium shadow-md border border-white/10 transition-all cursor-pointer active:scale-95"
          >
            {controlsCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>{t('campus3d.showControls')}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>{t('campus3d.hideControls')}</span>
              </>
            )}
          </button>

          {!controlsCollapsed && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 p-2 sm:px-3 sm:py-2.5 rounded-2xl bg-white/95 dark:bg-[#0b1728]/95 border border-slate-200/90 dark:border-slate-700/90 shadow-xl max-w-full overflow-x-auto">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {WINGS.map((wing) => {
                  const isSelected = selectedWing.id === wing.id;
                  return (
                    <button
                      key={wing.id}
                      type="button"
                      onClick={() => focusWing(wing)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer active:scale-95 ${
                        isSelected
                          ? 'bg-teal-600 text-white shadow-xs font-bold ring-2 ring-teal-500/30'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      {lang === 'ar' ? wing.nameAr.split(' ')[0] + ' ' + wing.nameAr.split(' ')[1] : wing.nameEn.split(' (')[0]}
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setNightMode((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold transition-all duration-150 active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  {nightMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-500" />}
                  <span>{nightMode ? t('campus3d.dayView') : t('campus3d.nightView')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hospital Floors Selector & Info Card */}
      <RevealUp className="elite-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--accent-teal)]">
              <Layers className="w-4 h-4 shrink-0" />
              <span>{t('campus3d.floorsTitle')}</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {t('campus3d.floorsSubtitle')}
            </p>
          </div>

          {/* Floor Selector Bar */}
          <div
            role="tablist"
            aria-label={t('campus3d.floorsTitle')}
            className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
          >
            {HOSPITAL_FLOORS.map((floor) => {
              const isActive = floor.id === activeFloor.id;
              return (
                <button
                  key={floor.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectFloor(floor)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <span
                    className={`font-mono-num px-1.5 py-0.5 rounded text-[10px] ${
                      isActive
                        ? 'bg-white/20 dark:bg-slate-950/20'
                        : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {floor.code}
                  </span>
                  <span>{lang === 'ar' ? floor.nameAr : floor.nameEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Floor Details Card */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pb-5 border-b border-[var(--border-subtle)]">
            <div className="lg:col-span-4">
              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-xs">
                <MedicalImage
                  key={activeFloor.id}
                  src={activeFloor.imageUrl}
                  alt={lang === 'ar' ? activeFloor.nameAr : activeFloor.nameEn}
                  fallbackTitle={lang === 'ar' ? activeFloor.nameAr : activeFloor.nameEn}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-2.5 start-2.5 px-2.5 py-1 rounded-full bg-[#0A192F]/80 text-white text-[11px] font-semibold backdrop-blur-sm">
                  {t('campus3d.floorPreviewLabel')}
                </span>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] font-mono-num font-extrabold text-sm flex items-center justify-center shrink-0 border border-teal-500/20">
                  {activeFloor.code}
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                    {lang === 'ar' ? activeFloor.nameAr : activeFloor.nameEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {lang === 'ar' ? activeFloor.descAr : activeFloor.descEn}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeFloor.highlights.map((badge) => (
                  <span
                    key={badge.labelEn}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]"
                  >
                    {renderFloorHighlightIcon(badge.iconKey)}
                    <span>{lang === 'ar' ? badge.labelAr : badge.labelEn}</span>
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]">
                  <Building2 className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                  <span className="font-mono-num">{formatNumber(floorDepartments.length)}</span>
                  <span className="text-[var(--text-muted)]">{t('nav.departments')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)]">
                  <Stethoscope className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                  <span className="font-mono-num">{formatNumber(floorServices.length)}</span>
                  <span className="text-[var(--text-muted)]">{t('campus3d.servicesOnFloor')}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                {t('campus3d.departmentsOnFloor')}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {t('campus3d.clickDeptHint')}
              </div>
            </div>

            {floorDepartments.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-2">
                {t('campus3d.noDeptsOnFloor')}
              </p>
            ) : (
              <div
                ref={floorDeptsGridRef}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                {floorDepartments.map((dept) => {
                  const deptServices = floorServices.filter(
                    (s) => s.departmentId === dept.id
                  );
                  const isDeptSelected = selectedDepartment?.id === dept.id;
                  return (
                    <div
                      key={dept.id}
                      data-stagger-item
                      role="button"
                      tabIndex={0}
                      aria-pressed={isDeptSelected}
                      onClick={() =>
                        setSelectedDeptId((prev) => (prev === dept.id ? null : dept.id))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedDeptId((prev) => (prev === dept.id ? null : dept.id));
                        }
                      }}
                      className={`elite-card rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all text-start ${
                        isDeptSelected
                          ? 'ring-2 ring-[var(--accent-teal)] border-[var(--accent-teal)]'
                          : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center shrink-0 border border-teal-500/20">
                          <DepartmentIcon iconKey={dept.iconKey} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                            {lang === 'ar' ? dept.nameAr : dept.nameEn}
                          </h4>
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-blue)] truncate mt-0.5">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {lang === 'ar' ? dept.floorLabelAr : dept.floorLabelEn}
                            </span>
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                        {lang === 'ar' ? dept.descriptionAr : dept.descriptionEn}
                      </p>

                      {deptServices.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {deptServices.slice(0, 2).map((srv) => (
                            <span
                              key={srv.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] max-w-full"
                            >
                              <CheckCircle2 className="w-3 h-3 text-[var(--accent-teal)] shrink-0" />
                              <span className="truncate">
                                {lang === 'ar' ? srv.titleAr : srv.titleEn}
                              </span>
                            </span>
                          ))}
                          {deptServices.length > 2 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] text-[11px] font-mono-num font-bold">
                              +{formatNumber(deptServices.length - 2)}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                        {onSelectDepartment ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectDepartment(dept.id);
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
                          >
                            <span>{t('campus3d.viewDepartment')}</span>
                            <DirectionalArrow className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-[var(--text-muted)] font-mono-num">
                            {formatNumber(deptServices.length)} {t('departments.servicesCount')}
                          </span>
                        )}

                        {onBookWing && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onBookWing(dept.id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-[11px] font-bold hover:opacity-90 transition-all cursor-pointer"
                          >
                            {t('nav.book')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Selected Department Details Card */}
            {selectedDepartment && (
              <div className="elite-card rounded-2xl p-5 border-teal-500/40 bg-[var(--bg-surface)] space-y-4 mt-4">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center shrink-0 border border-teal-500/20">
                      <DepartmentIcon
                        iconKey={selectedDepartment.iconKey}
                        className="w-5 h-5"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-[var(--accent-teal)] block">
                        {t('campus3d.selectedDeptBadge')}
                      </span>
                      <h4 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                        {lang === 'ar'
                          ? selectedDepartment.nameAr
                          : selectedDepartment.nameEn}
                      </h4>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-blue)] mt-0.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? selectedDepartment.floorLabelAr
                            : selectedDepartment.floorLabelEn}
                        </span>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDeptId(null)}
                    aria-label={t('campus3d.closeDetails')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-teal)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t('campus3d.closeDetails')}</span>
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {lang === 'ar'
                    ? selectedDepartment.descriptionAr
                    : selectedDepartment.descriptionEn}
                </p>

                {selectedDeptServices.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {t('campus3d.servicesOnFloor')} (
                      <span className="font-mono-num">
                        {formatNumber(selectedDeptServices.length)}
                      </span>
                      )
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedDeptServices.map((srv) => (
                        <span
                          key={srv.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" />
                          <span>{lang === 'ar' ? srv.titleAr : srv.titleEn}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-end gap-2.5">
                  {onSelectDepartment && (
                    <button
                      type="button"
                      onClick={() => onSelectDepartment(selectedDepartment.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-canvas)] text-xs font-bold text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <span>{t('campus3d.viewDepartment')}</span>
                      <DirectionalArrow className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onBookWing && (
                    <button
                      type="button"
                      onClick={() => onBookWing(selectedDepartment.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 transition-all cursor-pointer shadow-xs"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{t('departments.bookDepartment')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </RevealUp>
    </div>
  );
};
