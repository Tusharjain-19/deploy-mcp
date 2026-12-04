import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { playClickSound } from '../utils/soundEffects';
import { IconMapPin, IconBolt, IconActivity, IconCheckCircle } from './CustomIcons';
import { PlatformLogo } from './SvgLogos';
import { PLATFORMS_DATA, type PlatformSpec } from '../data/platformsData';

export type HostingProviderId = PlatformSpec['id'];

export interface GlobalEdgeServer {
  id: string;
  platform: HostingProviderId;
  platformLabel: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  latency: string;
  edgeType: string;
}

export type VercelServer = GlobalEdgeServer;

export const GLOBAL_SERVERS: GlobalEdgeServer[] = [
  // Vercel
  { id: 'sfo1', platform: 'vercel', platformLabel: 'Vercel', name: 'San Francisco', country: 'United States', lat: 37.7749, lon: -122.4194, latency: '2ms', edgeType: 'Vercel Anycast Edge' },
  { id: 'iad1', platform: 'vercel', platformLabel: 'Vercel', name: 'Washington D.C.', country: 'United States', lat: 38.9072, lon: -77.0369, latency: '1ms', edgeType: 'Vercel US-East Core' },
  { id: 'fra1', platform: 'vercel', platformLabel: 'Vercel', name: 'Frankfurt', country: 'Germany', lat: 50.1109, lon: 8.6821, latency: '3ms', edgeType: 'Vercel EU Central' },
  { id: 'bom1', platform: 'vercel', platformLabel: 'Vercel', name: 'Mumbai', country: 'India', lat: 19.0760, lon: 72.8777, latency: '6ms', edgeType: 'Vercel India Hub' },

  // Cloudflare Pages
  { id: 'cf-lax', platform: 'cloudflare-pages', platformLabel: 'Cloudflare Pages', name: 'Los Angeles', country: 'United States', lat: 34.0522, lon: -118.2437, latency: '2ms', edgeType: 'Cloudflare Anycast PoP' },
  { id: 'cf-lhr', platform: 'cloudflare-pages', platformLabel: 'Cloudflare Pages', name: 'London', country: 'United Kingdom', lat: 51.5074, lon: -0.1278, latency: '2ms', edgeType: 'Cloudflare Europe Hub' },
  { id: 'cf-sin', platform: 'cloudflare-pages', platformLabel: 'Cloudflare Pages', name: 'Singapore', country: 'Singapore', lat: 1.3521, lon: 103.8198, latency: '3ms', edgeType: 'Cloudflare APAC PoP' },
  { id: 'cf-gru', platform: 'cloudflare-pages', platformLabel: 'Cloudflare Pages', name: 'São Paulo', country: 'Brazil', lat: -23.5505, lon: -46.6333, latency: '9ms', edgeType: 'Cloudflare LATAM PoP' },
  { id: 'cf-syd', platform: 'cloudflare-pages', platformLabel: 'Cloudflare Pages', name: 'Sydney', country: 'Australia', lat: -33.8688, lon: 151.2093, latency: '7ms', edgeType: 'Cloudflare Oceania PoP' },

  // GitHub Pages
  { id: 'gh-iad', platform: 'github-pages', platformLabel: 'GitHub Pages', name: 'Virginia CDN', country: 'United States', lat: 39.0438, lon: -77.4874, latency: '4ms', edgeType: 'GitHub Fastly Edge' },
  { id: 'gh-ams', platform: 'github-pages', platformLabel: 'GitHub Pages', name: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lon: 4.9041, latency: '4ms', edgeType: 'GitHub EU CDN Node' },
  { id: 'gh-hnd', platform: 'github-pages', platformLabel: 'GitHub Pages', name: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503, latency: '5ms', edgeType: 'GitHub APAC CDN' },

  // Netlify
  { id: 'nl-sjc', platform: 'netlify', platformLabel: 'Netlify', name: 'San Jose', country: 'United States', lat: 37.3382, lon: -121.8863, latency: '3ms', edgeType: 'Netlify Edge Node' },
  { id: 'nl-cdg', platform: 'netlify', platformLabel: 'Netlify', name: 'Paris', country: 'France', lat: 48.8566, lon: 2.3522, latency: '3ms', edgeType: 'Netlify EU Gateway' },
  { id: 'nl-arn', platform: 'netlify', platformLabel: 'Netlify', name: 'Stockholm', country: 'Sweden', lat: 59.3293, lon: 18.0686, latency: '4ms', edgeType: 'Netlify Nordics Edge' },

  // Railway
  { id: 'rw-usw', platform: 'railway', platformLabel: 'Railway', name: 'Oregon US-West', country: 'United States', lat: 45.5152, lon: -122.6784, latency: '5ms', edgeType: 'Railway Compute Region' },
  { id: 'rw-eu', platform: 'railway', platformLabel: 'Railway', name: 'Amsterdam EU-West', country: 'Netherlands', lat: 52.3702, lon: 4.8952, latency: '5ms', edgeType: 'Railway EU Cluster' },
  { id: 'rw-ap', platform: 'railway', platformLabel: 'Railway', name: 'Singapore APAC', country: 'Singapore', lat: 1.2903, lon: 103.8520, latency: '6ms', edgeType: 'Railway APAC Cluster' },

  // Render
  { id: 'rn-or', platform: 'render', platformLabel: 'Render', name: 'Oregon', country: 'United States', lat: 44.0582, lon: -121.3153, latency: '6ms', edgeType: 'Render US-West Region' },
  { id: 'rn-oh', platform: 'render', platformLabel: 'Render', name: 'Ohio', country: 'United States', lat: 40.4173, lon: -82.9071, latency: '4ms', edgeType: 'Render US-East Region' },
  { id: 'rn-fra', platform: 'render', platformLabel: 'Render', name: 'Frankfurt', country: 'Germany', lat: 50.1109, lon: 8.6821, latency: '5ms', edgeType: 'Render EU Region' },
  { id: 'rn-sin', platform: 'render', platformLabel: 'Render', name: 'Singapore', country: 'Singapore', lat: 1.3521, lon: 103.8198, latency: '7ms', edgeType: 'Render APAC Region' },
  { id: 'rn-cpt', platform: 'render', platformLabel: 'Render', name: 'Cape Town', country: 'South Africa', lat: -33.9249, lon: 18.4241, latency: '12ms', edgeType: 'Africa Edge Relay' },
];

export const VERCEL_SERVERS = GLOBAL_SERVERS;

function latLongToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function createCurveArc(v1: THREE.Vector3, v2: THREE.Vector3, radius: number): THREE.BufferGeometry {
  const distance = v1.distanceTo(v2);
  const mid = v1.clone().add(v2).multiplyScalar(0.5);
  const altitude = radius + distance * 0.22;
  mid.normalize().multiplyScalar(altitude);

  const curve = new THREE.QuadraticBezierCurve3(v1, mid, v2);
  return new THREE.BufferGeometry().setFromPoints(curve.getPoints(36));
}

export interface GlobeServerControlsProps {
  activeFilter: 'all' | HostingProviderId;
  selectedServer: GlobalEdgeServer;
  onFilterChange: (filter: 'all' | HostingProviderId) => void;
  onSelectServer: (server: GlobalEdgeServer) => void;
  className?: string;
}

export const GlobeServerControls: React.FC<GlobeServerControlsProps> = ({
  activeFilter,
  selectedServer,
  onFilterChange,
  onSelectServer,
  className = '',
}) => {
  const [isPingTesting, setIsPingTesting] = useState(false);

  const visibleServers =
    activeFilter === 'all'
      ? GLOBAL_SERVERS
      : GLOBAL_SERVERS.filter((s) => s.platform === activeFilter);

  const handleSimulatePing = () => {
    playClickSound();
    setIsPingTesting(true);
    setTimeout(() => setIsPingTesting(false), 900);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Host Platform Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => {
            playClickSound();
            onFilterChange('all');
          }}
          className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase transition-all cursor-pointer border ${
            activeFilter === 'all'
              ? 'bg-[#E7BA05] text-[#000000] border-[#E7BA05]'
              : 'bg-[#000000] text-[#F6E3B8]/75 border-[#F6E3B8]/20 hover:border-[#E7BA05]'
          }`}
        >
          ALL ({GLOBAL_SERVERS.length})
        </button>
        {PLATFORMS_DATA.map((plat) => {
          const isActive = activeFilter === plat.id;
          return (
            <button
              key={plat.id}
              onClick={() => {
                playClickSound();
                onFilterChange(plat.id);
              }}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                isActive
                  ? 'bg-[#E7BA05] text-[#000000] border-[#E7BA05]'
                  : 'bg-[#000000] text-[#F6E3B8]/75 border-[#F6E3B8]/20 hover:border-[#E7BA05]'
              }`}
            >
              <PlatformLogo platformId={plat.id} className="w-3 h-3 shrink-0" />
              <span>{plat.name.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Server Region Quick-Select Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {visibleServers.map((server) => {
          const isSelected = selectedServer.id === server.id;
          return (
            <button
              key={server.id}
              onClick={() => {
                playClickSound();
                onSelectServer(server);
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-all flex items-center gap-1 cursor-pointer ${
                isSelected
                  ? 'bg-[#E7BA05] text-[#000000] border border-[#000000] shadow-[2px_2px_0px_#000000] scale-105'
                  : 'bg-[#000000] text-[#F6E3B8]/70 border border-[#F6E3B8]/15 hover:border-[#E7BA05] hover:text-[#F6E3B8]'
              }`}
              title={`${server.platformLabel}: ${server.name} (${server.country})`}
            >
              <PlatformLogo platformId={server.platform} className="w-2.5 h-2.5 shrink-0" />
              <span>{server.id}</span>
            </button>
          );
        })}
      </div>

      {/* Multi-Host Server Telemetry Inspector Card */}
      <div className="p-4 rounded-2xl bg-[#050505] border border-[#F6E3B8]/20 shadow-xl text-left font-mono relative overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-[#F6E3B8]/15 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PlatformLogo platformId={selectedServer.platform} className="w-4 h-4 text-[#E7BA05] shrink-0" />
            <span className="font-syne font-black text-sm text-[#F6E3B8] uppercase shrink-0">
              {selectedServer.id}
            </span>
            <span className="text-[#F6E3B8]/30">/</span>
            <span className="text-xs text-[#F6E3B8] font-bold truncate">{selectedServer.name}</span>
          </div>

          <span className="text-[10px] bg-[#000000] text-[#E7BA05] px-2.5 py-1 rounded-full border border-[#E7BA05]/30 font-bold flex items-center gap-1 shrink-0">
            <IconBolt className="w-3 h-3 text-[#E7BA05]" />
            <span>{isPingTesting ? '< 1ms' : selectedServer.latency}</span>
          </span>
        </div>

        <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[11px]">
          <div className="flex items-center justify-between text-[#F6E3B8]/80">
            <span className="text-[#F6E3B8]/45">Provider:</span>
            <span className="font-bold text-[#E7BA05]">{selectedServer.platformLabel}</span>
          </div>

          <div className="flex items-center justify-between text-[#F6E3B8]/80">
            <span className="text-[#F6E3B8]/45">Country:</span>
            <span className="font-bold text-[#F6E3B8]">{selectedServer.country}</span>
          </div>

          <div className="flex items-center justify-between text-[#F6E3B8]/80">
            <span className="text-[#F6E3B8]/45">Coords:</span>
            <span className="text-[#F6E3B8]">
              {selectedServer.lat.toFixed(2)}°N, {selectedServer.lon.toFixed(2)}°E
            </span>
          </div>

          <div className="flex items-center justify-between text-[#F6E3B8]/80">
            <span className="text-[#F6E3B8]/45">Role:</span>
            <span className="text-[#6B9E5A] font-bold truncate ml-2">{selectedServer.edgeType}</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-[#F6E3B8]/10 text-[10px]">
          <span className="text-[#6B9E5A] flex items-center gap-1 font-bold">
            <IconCheckCircle className="w-3 h-3" />
            <span>STATUS: NOMINAL</span>
          </span>
          <button
            onClick={handleSimulatePing}
            className="text-[#E7BA05] hover:text-[#F6E3B8] underline cursor-pointer font-bold flex items-center gap-1"
          >
            <IconActivity className="w-3 h-3" />
            <span>{isPingTesting ? 'PROBING...' : 'TEST PING'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ThreeGlobe3DProps {
  className?: string;
  size?: number;
  activeFilter?: 'all' | HostingProviderId;
  selectedServer?: GlobalEdgeServer;
  onSelectServer?: (server: GlobalEdgeServer) => void;
  onFilterChange?: (filter: 'all' | HostingProviderId) => void;
  showControls?: boolean;
}

export const ThreeGlobe3D: React.FC<ThreeGlobe3DProps> = ({
  className = '',
  size = 460,
  activeFilter: controlledFilter,
  selectedServer: controlledServer,
  onSelectServer,
  onFilterChange,
  showControls = true,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [internalFilter, setInternalFilter] = useState<'all' | HostingProviderId>('all');
  const [internalServer, setInternalServer] = useState<GlobalEdgeServer>(GLOBAL_SERVERS[0]);

  const activeFilter = controlledFilter ?? internalFilter;
  const selectedServer = controlledServer ?? internalServer;

  const targetRotationRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.25,
    y: -1.2,
    active: false,
  });
  const pauseAutoRotateUntilRef = useRef<number>(0);

  const rotateToServer = useCallback((server: GlobalEdgeServer) => {
    const latRad = (server.lat * Math.PI) / 180;
    const lonRad = (server.lon * Math.PI) / 180;
    targetRotationRef.current = {
      x: latRad * 0.75,
      y: -lonRad - Math.PI / 2,
      active: true,
    };
    pauseAutoRotateUntilRef.current = Date.now() + 5500;
  }, []);

  const focusOnServer = useCallback(
    (server: GlobalEdgeServer) => {
      if (!controlledServer) setInternalServer(server);
      onSelectServer?.(server);
      rotateToServer(server);
    },
    [controlledServer, onSelectServer, rotateToServer]
  );

  // Rotate smoothly when controlled selectedServer changes from outside (left-column click)
  useEffect(() => {
    if (controlledServer) {
      rotateToServer(controlledServer);
    }
  }, [controlledServer, rotateToServer]);

  const handleFilterSelect = (filter: 'all' | HostingProviderId) => {
    if (!controlledFilter) setInternalFilter(filter);
    onFilterChange?.(filter);
    if (filter !== 'all') {
      const firstMatch = GLOBAL_SERVERS.find((s) => s.platform === filter);
      if (firstMatch) focusOnServer(firstMatch);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1000);
    camera.position.set(0, 0, 13.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    globeGroup.rotation.x = 0.25;
    globeGroup.rotation.y = -1.2;

    const globeRadius = 4.6;

    const textureLoader = new THREE.TextureLoader();
    const earthMap = textureLoader.load('/textures/earth_atmos.jpg');
    earthMap.colorSpace = THREE.SRGBColorSpace;

    const earthLightsMap = textureLoader.load('/textures/earth_lights.png');
    earthLightsMap.colorSpace = THREE.SRGBColorSpace;

    const earthGeometry = new THREE.SphereGeometry(globeRadius, 64, 64);
    const earthMaterial = new THREE.MeshStandardMaterial({
      map: earthMap,
      roughness: 0.72,
      metalness: 0.12,
    });
    const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
    globeGroup.add(earthMesh);

    const nightMaterial = new THREE.MeshBasicMaterial({
      map: earthLightsMap,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.95,
    });
    const nightMesh = new THREE.Mesh(new THREE.SphereGeometry(globeRadius + 0.015, 64, 64), nightMaterial);
    globeGroup.add(nightMesh);

    // Subtle golden orbital telemetry ring
    const orbitGeo = new THREE.TorusGeometry(globeRadius + 0.55, 0.014, 16, 128);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0xe7ba05,
      transparent: true,
      opacity: 0.25,
    });
    const orbitMesh = new THREE.Mesh(orbitGeo, orbitMat);
    orbitMesh.rotation.x = Math.PI / 2.35;
    orbitMesh.rotation.y = 0.25;
    globeGroup.add(orbitMesh);

    const atmosGeometry = new THREE.SphereGeometry(globeRadius + 0.28, 48, 48);
    const atmosMaterial = new THREE.MeshBasicMaterial({
      color: 0xf6e3b8,
      transparent: true,
      opacity: 0.11,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });
    const atmosMesh = new THREE.Mesh(atmosGeometry, atmosMaterial);
    scene.add(atmosMesh);

    // Upgraded lighting for higher continent/city readability
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.95);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff8ee, 2.8);
    sunLight.position.set(12, 6, 10);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xe7ba05, 0.85);
    rimLight.position.set(-10, -4, -9);
    scene.add(rimLight);

    // Multi-Platform Server Pin Markers & Clickable Hitboxes
    const markerGroup = new THREE.Group();
    globeGroup.add(markerGroup);

    const pinGeometry = new THREE.CylinderGeometry(0.045, 0.02, 0.62, 8);
    pinGeometry.rotateX(Math.PI / 2);

    const pinMaterialYellow = new THREE.MeshBasicMaterial({ color: 0xe7ba05 });
    const pinMaterialLeaf = new THREE.MeshBasicMaterial({ color: 0x6b9e5a });
    const pinMaterialButter = new THREE.MeshBasicMaterial({ color: 0xf6e3b8 });

    const serverVectors: { [key: string]: THREE.Vector3 } = {};
    const clickableObjects: THREE.Object3D[] = [];

    GLOBAL_SERVERS.forEach((server) => {
      const surfacePos = latLongToVector3(server.lat, server.lon, globeRadius);
      serverVectors[server.id] = surfacePos;

      const isActivePlatform = activeFilter === 'all' || server.platform === activeFilter;
      const isSelectedNode = server.id === selectedServer.id;
      const pinMat = isSelectedNode
        ? pinMaterialYellow
        : isActivePlatform
        ? pinMaterialLeaf
        : pinMaterialButter;

      const baseMesh = new THREE.Mesh(
        new THREE.SphereGeometry(isSelectedNode ? 0.16 : 0.11, 12, 12),
        pinMat
      );
      baseMesh.position.copy(surfacePos);
      baseMesh.userData = { serverId: server.id };
      markerGroup.add(baseMesh);
      clickableObjects.push(baseMesh);

      const pinMesh = new THREE.Mesh(pinGeometry, pinMat);
      const tipPos = surfacePos.clone().multiplyScalar(isSelectedNode ? 1.08 : 1.055);
      pinMesh.position.copy(tipPos);
      pinMesh.lookAt(surfacePos.clone().multiplyScalar(2));
      pinMesh.userData = { serverId: server.id };
      markerGroup.add(pinMesh);
      clickableObjects.push(pinMesh);

      const tipCap = new THREE.Mesh(
        new THREE.SphereGeometry(isSelectedNode ? 0.095 : 0.06, 10, 10),
        pinMat
      );
      tipCap.position.copy(surfacePos.clone().multiplyScalar(isSelectedNode ? 1.14 : 1.11));
      tipCap.userData = { serverId: server.id };
      markerGroup.add(tipCap);
      clickableObjects.push(tipCap);

      const ringGeo = new THREE.RingGeometry(0.12, isSelectedNode ? 0.36 : 0.25, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isSelectedNode ? 0xe7ba05 : isActivePlatform ? 0x6b9e5a : 0xf6e3b8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isActivePlatform ? 0.8 : 0.28,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(surfacePos.clone().multiplyScalar(1.003));
      ringMesh.lookAt(surfacePos.clone().multiplyScalar(2));
      ringMesh.userData = { serverId: server.id };
      markerGroup.add(ringMesh);
      clickableObjects.push(ringMesh);

      const hitboxGeo = new THREE.SphereGeometry(0.5, 8, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitboxMesh = new THREE.Mesh(hitboxGeo, hitboxMat);
      hitboxMesh.position.copy(surfacePos);
      hitboxMesh.userData = { serverId: server.id };
      markerGroup.add(hitboxMesh);
      clickableObjects.push(hitboxMesh);
    });

    const routes = [
      ['sfo1', 'iad1'],
      ['iad1', 'cf-lhr'],
      ['cf-lhr', 'fra1'],
      ['fra1', 'bom1'],
      ['bom1', 'cf-sin'],
      ['cf-sin', 'gh-hnd'],
      ['gh-hnd', 'cf-syd'],
      ['cf-lax', 'gh-hnd'],
      ['iad1', 'cf-gru'],
      ['nl-sjc', 'nl-cdg'],
      ['rw-usw', 'rw-eu'],
      ['rw-eu', 'rw-ap'],
      ['rn-or', 'rn-oh'],
      ['rn-fra', 'rn-cpt'],
    ];

    const arcMaterial = new THREE.LineBasicMaterial({
      color: 0xe7ba05,
      transparent: true,
      opacity: 0.38,
    });

    routes.forEach(([src, dst]) => {
      if (serverVectors[src] && serverVectors[dst]) {
        const arcGeo = createCurveArc(serverVectors[src], serverVectors[dst], globeRadius);
        const arcLine = new THREE.Line(arcGeo, arcMaterial);
        globeGroup.add(arcLine);
      }
    });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let prevPointerX = 0;
    let prevPointerY = 0;
    let resumeTimeout: ReturnType<typeof setTimeout> | null = null;

    const onPointerDown = (clientX: number, clientY: number) => {
      isDragging = true;
      targetRotationRef.current.active = false;
      if (resumeTimeout) clearTimeout(resumeTimeout);
      pointerDownX = clientX;
      pointerDownY = clientY;
      prevPointerX = clientX;
      prevPointerY = clientY;
    };

    const onPointerMove = (clientX: number, clientY: number) => {
      if (!isDragging) return;
      const deltaX = clientX - prevPointerX;
      const deltaY = clientY - prevPointerY;
      prevPointerX = clientX;
      prevPointerY = clientY;

      globeGroup.rotation.y += deltaX * 0.007;
      globeGroup.rotation.x += deltaY * 0.007;
    };

    const onPointerUp = (clientX: number, clientY: number) => {
      if (!isDragging) return;
      isDragging = false;

      const moveDistance = Math.hypot(clientX - pointerDownX, clientY - pointerDownY);
      if (moveDistance < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(clickableObjects, true);

        if (intersects.length > 0) {
          const hit = intersects.find((i) => i.object.userData?.serverId);
          if (hit) {
            const serverId = hit.object.userData.serverId;
            const target = GLOBAL_SERVERS.find((s) => s.id === serverId);
            if (target) {
              playClickSound();
              focusOnServer(target);
              return;
            }
          }
        }
      }

      resumeTimeout = setTimeout(() => {
        pauseAutoRotateUntilRef.current = 0;
      }, 1500);
    };

    const domElement = renderer.domElement;
    domElement.style.cursor = 'grab';

    const handleMouseDown = (e: MouseEvent) => {
      domElement.style.cursor = 'grabbing';
      onPointerDown(e.clientX, e.clientY);
    };
    const handleMouseMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);
    const handleMouseUp = (e: MouseEvent) => {
      domElement.style.cursor = 'grab';
      onPointerUp(e.clientX, e.clientY);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const handleTouchEnd = (e: TouchEvent) => {
      if (e.changedTouches.length === 1) onPointerUp(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    };

    domElement.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    domElement.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    let animId: number;
    let lastTime = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const now = performance.now();
      const delta = Math.min(0.1, (now - lastTime) * 0.001);
      lastTime = now;

      if (targetRotationRef.current.active && !isDragging) {
        const targetX = targetRotationRef.current.x;
        const targetY = targetRotationRef.current.y;
        globeGroup.rotation.x += (targetX - globeGroup.rotation.x) * 0.08;
        globeGroup.rotation.y += (targetY - globeGroup.rotation.y) * 0.08;

        if (
          Math.abs(targetX - globeGroup.rotation.x) < 0.005 &&
          Math.abs(targetY - globeGroup.rotation.y) < 0.005
        ) {
          targetRotationRef.current.active = false;
        }
      } else if (!isDragging && Date.now() > pauseAutoRotateUntilRef.current) {
        globeGroup.rotation.y += 0.22 * delta;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      if (resumeTimeout) clearTimeout(resumeTimeout);
      domElement.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      domElement.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);

      if (container.contains(domElement)) {
        container.removeChild(domElement);
      }
      renderer.dispose();
      earthGeometry.dispose();
      earthMaterial.dispose();
      earthMap.dispose();
      earthLightsMap.dispose();
    };
  }, [size, focusOnServer, activeFilter, selectedServer.id]);

  return (
    <div className={`flex flex-col items-center select-none w-full ${className}`}>
      <div className="relative flex items-center justify-center w-full">
        <div
          ref={mountRef}
          className="relative flex items-center justify-center overflow-visible w-full max-w-[460px] aspect-square"
          style={{ maxWidth: size, maxHeight: size }}
          title="Interactive 3D Earth: Drag to rotate, CLICK any pin to inspect host server"
        />

        <div className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none bg-[#000000]/90 backdrop-blur-md px-3.5 py-1 rounded-full border border-[#F6E3B8]/25 text-[10px] font-mono text-[#F6E3B8] flex items-center gap-1.5 shadow-lg whitespace-nowrap">
          <IconMapPin className="w-3 h-3 text-[#E7BA05]" />
          <span>{GLOBAL_SERVERS.length} GLOBAL SERVERS • DRAG OR CLICK PIN</span>
        </div>
      </div>

      {showControls && (
        <GlobeServerControls
          activeFilter={activeFilter}
          selectedServer={selectedServer}
          onFilterChange={handleFilterSelect}
          onSelectServer={focusOnServer}
          className="mt-3 w-full max-w-md"
        />
      )}
    </div>
  );
};
