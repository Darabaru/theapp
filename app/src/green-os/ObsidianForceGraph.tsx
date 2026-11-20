import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCenter,
  forceCollide,
  forceX,
  forceY,
  SimulationNodeDatum,
  SimulationLinkDatum,
} from 'd3-force';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Play,
  Pause,
  Filter,
  Sparkles,
  Info,
  Radio,
  Sliders,
  RotateCcw
} from 'lucide-react';
import { NetworkEntity, EntityRelation } from './RelationshipGraphView';

interface ObsidianNode extends SimulationNodeDatum {
  id: string;
  name: string;
  titleOrRole: string;
  type: string;
  cityName: string;
  kecamatanName: string;
  votes: number;
  color: string;
  radius: number;
  isCentral?: boolean;
  oppositionThreat?: string;
  // d3-force adds x, y, vx, vy, fx, fy
}

interface ObsidianLink extends SimulationLinkDatum<ObsidianNode> {
  id: string;
  source: string | ObsidianNode;
  target: string | ObsidianNode;
  weight: number;
  type: string;
  particles: { progress: number; speed: number }[];
}

interface ObsidianForceGraphProps {
  entities: NetworkEntity[];
  relations: EntityRelation[];
  selectedEntityId: string | null;
  onSelectEntity: (entityId: string) => void;
}

export const ObsidianForceGraph: React.FC<ObsidianForceGraphProps> = ({
  entities,
  relations,
  selectedEntityId,
  onSelectEntity,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Obsidian Controls State
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPhysicsRunning, setIsPhysicsRunning] = useState<boolean>(true);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredNode, setHoveredNode] = useState<ObsidianNode | null>(null);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [chargeStrength, setChargeStrength] = useState<number>(-480);
  const [linkDistance, setLinkDistance] = useState<number>(135);

  // Dragging state
  const isDraggingCanvas = useRef<boolean>(false);
  const draggedNode = useRef<ObsidianNode | null>(null);
  const dragStartPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Transform graph data
  const { nodes, links } = useMemo(() => {
    // 1. Central Authority Node: Moh. Rano Alfath
    const centralNode: ObsidianNode = {
      id: 'CENTRAL_RANO',
      name: 'Moh. Rano Alfath, S.H.',
      titleOrRole: 'Komisi III DPR RI · Poros Sentral Banten III',
      type: 'CENTRAL',
      cityName: 'Semua Wilayah',
      kecamatanName: 'Pusat Komando',
      votes: 286556,
      color: '#064E3B',
      radius: 34,
      isCentral: true,
      x: 0,
      y: 0,
      fx: 0, // Pinned at center for stable gravitational hub
      fy: 0,
    };

    // 2. Peripheral nodes with balanced elliptical orbital spread
    const count = entities.length || 1;
    const graphNodes: ObsidianNode[] = [
      centralNode,
      ...entities.map((e, index) => {
        const isIndividu = e.type === 'INDIVIDU';
        const isOrmas = e.type === 'ORGANISASI';
        const nodeColor = isIndividu ? '#2563EB' : isOrmas ? '#D97706' : '#059669';
        const baseRadius = isIndividu ? 17 : isOrmas ? 23 : 20;
        const angle = (index / count) * 2 * Math.PI - Math.PI / 2;
        const orbitalDist = 140 + (index % 2) * 35;

        return {
          id: e.id,
          name: e.name,
          titleOrRole: e.titleOrRole,
          type: e.type,
          cityName: e.cityName,
          kecamatanName: e.kecamatanName,
          votes: e.estimatedVoteReach,
          color: nodeColor,
          radius: baseRadius,
          oppositionThreat: e.oppositionPressure?.threatLevel,
          x: Math.cos(angle) * orbitalDist * 1.35,
          y: Math.sin(angle) * orbitalDist * 0.8,
        };
      }),
    ];

    // 3. Links: Connect central node to primary actors + user defined relations
    const graphLinks: ObsidianLink[] = [];

    // Central hub spokes (gravitational anchors)
    entities.forEach((e) => {
      graphLinks.push({
        id: `link-center-${e.id}`,
        source: 'CENTRAL_RANO',
        target: e.id,
        weight: e.affinity === 'LOYAL_INTI' ? 5 : 3,
        type: 'POROS_KOMANDO',
        particles: [
          { progress: Math.random(), speed: 0.004 + Math.random() * 0.003 },
          { progress: Math.random(), speed: 0.004 + Math.random() * 0.003 },
        ],
      });
    });

    // Inter-entity relations
    relations.forEach((r) => {
      graphLinks.push({
        id: r.id,
        source: r.fromEntityId,
        target: r.toEntityId,
        weight: r.influenceWeight,
        type: r.relationType,
        particles: [
          { progress: Math.random(), speed: 0.005 },
          { progress: (Math.random() + 0.5) % 1, speed: 0.005 },
        ],
      });
    });

    return { nodes: graphNodes, links: graphLinks };
  }, [entities, relations]);

  // Active d3 force simulation instance
  const simulationRef = useRef<any>(null);

  useEffect(() => {
    // Initialize d3 force simulation
    const sim = forceSimulation<ObsidianNode>(nodes)
      .force(
        'link',
        forceLink<ObsidianNode, ObsidianLink>(links)
          .id((d) => d.id)
          .distance((d) => (d.type === 'POROS_KOMANDO' ? linkDistance : linkDistance * 0.78))
          .strength(0.5)
      )
      .force('charge', forceManyBody().strength(chargeStrength).distanceMax(620))
      .force('collide', forceCollide().radius((d: any) => (d.radius || 18) + 54).iterations(4))
      .force('x', forceX(0).strength(0.06))
      .force('y', forceY(0).strength(0.11))
      .force('center', forceCenter(0, 0).strength(0.06))
      .alpha(1)
      .alphaDecay(0.024);

    sim.on('tick', () => {
      const w = canvasRef.current?.width || 960;
      const h = canvasRef.current?.height || 540;
      const maxX = Math.max(180, w / 2 - 102);
      const minY = -Math.max(130, h / 2 - 56);
      const maxY = Math.max(120, h / 2 - 74);

      nodes.forEach((n) => {
        if (n.isCentral) return;
        if (typeof n.x === 'number') {
          n.x = Math.max(-maxX, Math.min(maxX, n.x));
        }
        if (typeof n.y === 'number') {
          n.y = Math.max(minY, Math.min(maxY, n.y));
        }
      });
    });

    simulationRef.current = sim;

    return () => {
      sim.stop();
    };
  }, [nodes, links, chargeStrength, linkDistance]);

  // Main Canvas Render Loop (60 FPS with Obsidian Aesthetic & Particles)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);
      ctx.save();

      // Pan & Zoom Coordinate Space (Centered)
      ctx.translate(width / 2 + pan.x, height / 2 + pan.y);
      ctx.scale(zoom, zoom);

      // 1. Draw Obsidian Subtle Radial Grid
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 120, 0, Math.PI * 2);
      ctx.arc(0, 0, 240, 0, Math.PI * 2);
      ctx.arc(0, 0, 380, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Map connected neighbors for hover/selection highlight
      const activeEntityId = selectedEntityId || (hoveredNode ? hoveredNode.id : null);
      const connectedNodeIds = new Set<string>();

      if (activeEntityId) {
        connectedNodeIds.add(activeEntityId);
        links.forEach((l) => {
          const sId = typeof l.source === 'object' ? (l.source as any).id : l.source;
          const tId = typeof l.target === 'object' ? (l.target as any).id : l.target;
          if (sId === activeEntityId) connectedNodeIds.add(tId);
          if (tId === activeEntityId) connectedNodeIds.add(sId);
        });
      }

      // 2. Render Links (Edges) with Obsidian Hairline & Particle Stream
      links.forEach((link) => {
        const source = link.source as ObsidianNode;
        const target = link.target as ObsidianNode;
        if (!source || !target || source.x === undefined || target.x === undefined) return;

        const isLinkActive =
          !activeEntityId ||
          connectedNodeIds.has(source.id) && connectedNodeIds.has(target.id);

        const isSpoke = link.type === 'POROS_KOMANDO';

        // Edge stroke
        ctx.strokeStyle = isLinkActive
          ? isSpoke
            ? 'rgba(10, 92, 54, 0.65)'
            : 'rgba(16, 185, 129, 0.85)'
          : 'rgba(203, 213, 225, 0.25)';
        ctx.lineWidth = isLinkActive ? (isSpoke ? 2 : 2.5) : 1;
        ctx.beginPath();
        ctx.moveTo(source.x!, source.y!);
        ctx.lineTo(target.x!, target.y!);
        ctx.stroke();

        // Animated Obsidian Particles along active lines
        if (isLinkActive && source.x !== undefined && target.x !== undefined) {
          link.particles.forEach((p) => {
            p.progress = (p.progress + p.speed) % 1;
            const px = source.x! + (target.x! - source.x!) * p.progress;
            const py = source.y! + (target.y! - source.y!) * p.progress;

            ctx.fillStyle = '#10B981';
            ctx.shadowColor = '#10B981';
            ctx.shadowBlur = 6;
            ctx.beginPath();
            ctx.arc(px, py, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          });
        }
      });

      // 3. Render Nodes
      nodes.forEach((node) => {
        if (node.x === undefined || node.y === undefined) return;

        const isFiltered =
          (filterType === 'INDIVIDU' && node.type !== 'INDIVIDU' && !node.isCentral) ||
          (filterType === 'ORGANISASI' && node.type !== 'ORGANISASI' && !node.isCentral) ||
          (filterType === 'LEMBAGA' && node.type !== 'LEMBAGA' && !node.isCentral);

        const isSearchMatch =
          !searchQuery ||
          node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          node.titleOrRole.toLowerCase().includes(searchQuery.toLowerCase());

        const isConnected = !activeEntityId || connectedNodeIds.has(node.id);
        const isSelected = selectedEntityId === node.id;
        const isHovered = hoveredNode?.id === node.id;

        // Opacity based on Obsidian focus
        ctx.globalAlpha = isFiltered || !isSearchMatch ? 0.08 : isConnected ? 1 : 0.2;

        // Central Node: Gravitational Pulse Halo & Text
        if (node.isCentral) {
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 16, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = '#0A5C36';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 8, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Selection / Hover Halo
        if (isSelected || isHovered) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 12, 0, Math.PI * 2);
          ctx.fill();
        }

        // Opposition Threat Ring
        if (node.oppositionThreat === 'KRITIS') {
          ctx.strokeStyle = '#DC2626';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Main Node Circle
        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fill();

        // White border ring
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Central Node Special Text Branding (Clean Title Case)
        if (node.isCentral) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Moh. Rano', node.x, node.y - 6);

          ctx.fillStyle = '#A7F3D0';
          ctx.font = '600 9.5px Plus Jakarta Sans, sans-serif';
          ctx.fillText('Alfath, S.H.', node.x, node.y + 7);

          // Poros sentral badge below
          const bW = 86;
          const bH = 16;
          ctx.fillStyle = '#064E3B';
          ctx.beginPath();
          ctx.roundRect(node.x - bW / 2, node.y + node.radius + 8, bW, bH, 8);
          ctx.fill();

          ctx.fillStyle = '#34D399';
          ctx.font = '700 7.5px Plus Jakarta Sans, sans-serif';
          ctx.fillText('Poros Sentral', node.x, node.y + node.radius + 16);
        } else {
          // Vote Metric Badge above node
          if (node.votes) {
            const label = node.votes >= 1000 ? `${(node.votes / 1000).toFixed(1)}k` : `${node.votes}`;
            ctx.fillStyle = '#064E3B';
            const badgeW = 36;
            const badgeH = 15;
            ctx.beginPath();
            ctx.roundRect(node.x - badgeW / 2, node.y - node.radius - badgeH - 3, badgeW, badgeH, 5);
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 9px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, node.x, node.y - node.radius - badgeH / 2 - 2);
          }

          // Node Label + Role with translucent white backdrop pill
          const shortName = node.name.length > 24 ? `${node.name.slice(0, 23)}…` : node.name;
          const shortRole = node.titleOrRole.length > 24 ? `${node.titleOrRole.slice(0, 23)}…` : node.titleOrRole;

          ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
          const nameW = ctx.measureText(shortName).width;
          ctx.font = '400 9px Plus Jakarta Sans, sans-serif';
          const roleW = ctx.measureText(shortRole).width;

          const pillW = Math.max(nameW, roleW) + 12;
          const pillH = 29;
          const pillX = node.x - pillW / 2;
          const pillY = node.y + node.radius + 4;

          ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.95)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(pillX, pillY, pillW, pillH, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isSelected ? '#0A5C36' : '#0F172A';
          ctx.font = '700 10.5px Plus Jakarta Sans, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(shortName, node.x, pillY + 3);

          ctx.fillStyle = '#64748B';
          ctx.font = '400 9px Plus Jakarta Sans, sans-serif';
          ctx.fillText(shortRole, node.x, pillY + 16);
        }

        ctx.globalAlpha = 1;
      });

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [nodes, links, zoom, pan, selectedEntityId, hoveredNode, filterType, searchQuery]);

  // Resize canvas to container
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        canvasRef.current.width = containerRef.current.clientWidth;
        canvasRef.current.height = 540;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Mouse Interactivity (Drag Node, Pan Canvas, Wheel Zoom)
  const getCanvasMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { graphX: 0, graphY: 0, mouseScreenX: 0, mouseScreenY: 0 };
    const rect = canvas.getBoundingClientRect();
    const mouseScreenX = e.clientX - rect.left;
    const mouseScreenY = e.clientY - rect.top;

    // Convert screen coord to graph coord (accounting for center, pan, zoom)
    const graphX = (mouseScreenX - (canvas.width / 2 + pan.x)) / zoom;
    const graphY = (mouseScreenY - (canvas.height / 2 + pan.y)) / zoom;

    return { graphX, graphY, mouseScreenX, mouseScreenY };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { graphX, graphY, mouseScreenX, mouseScreenY } = getCanvasMousePos(e);

    // Hit test nodes (nearest node)
    const clickedNode = nodes.find((n) => {
      if (n.x === undefined || n.y === undefined) return false;
      const dist = Math.hypot(n.x - graphX, n.y - graphY);
      return dist <= n.radius + 8;
    });

    if (clickedNode) {
      draggedNode.current = clickedNode;
      clickedNode.fx = clickedNode.x;
      clickedNode.fy = clickedNode.y;
      if (simulationRef.current) simulationRef.current.alphaTarget(0.3).restart();
    } else {
      isDraggingCanvas.current = true;
      dragStartPos.current = { x: mouseScreenX - pan.x, y: mouseScreenY - pan.y };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { graphX, graphY, mouseScreenX, mouseScreenY } = getCanvasMousePos(e);

    if (draggedNode.current) {
      // Drag node with mouse
      draggedNode.current.fx = graphX;
      draggedNode.current.fy = graphY;
      return;
    }

    if (isDraggingCanvas.current) {
      // Pan canvas
      setPan({
        x: mouseScreenX - dragStartPos.current.x,
        y: mouseScreenY - dragStartPos.current.y,
      });
      return;
    }

    // Hover detection
    const found = nodes.find((n) => {
      if (n.x === undefined || n.y === undefined) return false;
      return Math.hypot(n.x - graphX, n.y - graphY) <= n.radius + 8;
    });

    setHoveredNode(found || null);
    if (canvasRef.current) {
      canvasRef.current.style.cursor = found ? 'pointer' : 'grab';
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (draggedNode.current) {
      const node = draggedNode.current;
      if (!node.isCentral) {
        node.fx = null;
        node.fy = null;
      }
      draggedNode.current = null;
      if (simulationRef.current) simulationRef.current.alphaTarget(0);

      // Trigger selection if clicked on entity
      if (!node.isCentral) {
        onSelectEntity(node.id);
      }
    }
    isDraggingCanvas.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomDelta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom((prev) => Math.min(2.5, Math.max(0.4, prev * zoomDelta)));
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    if (simulationRef.current) {
      simulationRef.current.alpha(1).restart();
    }
  };

  const togglePhysics = () => {
    if (!simulationRef.current) return;
    if (isPhysicsRunning) {
      simulationRef.current.stop();
      setIsPhysicsRunning(false);
    } else {
      simulationRef.current.alpha(0.4).restart();
      setIsPhysicsRunning(true);
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        borderRadius: '18px',
        overflow: 'hidden',
        background: '#FFFFFF',
        border: '1px solid var(--mint-border)',
        boxShadow: 'var(--mint-shadow-card)',
      }}
    >
      {/* 1. Header Toolbar in Obsidian Style */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          left: '16px',
          right: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <div style={{ pointerEvents: 'auto', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(8px)',
              border: '1px solid var(--mint-border)',
              borderRadius: '10px',
              padding: '0.35rem 0.65rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
            }}
          >
            <Sparkles size={14} color="#0A5C36" />
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#064E3B' }}>
              Peta Jejaring Interaktif · Banten III
            </span>
          </div>

          {/* Quick Filter Pill */}
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(8px)',
              border: '1px solid var(--mint-border)',
              borderRadius: '10px',
              padding: '0.2rem',
              display: 'flex',
              gap: '2px',
            }}
          >
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'INDIVIDU', label: 'Individu' },
              { id: 'ORGANISASI', label: 'Organisasi' },
              { id: 'LEMBAGA', label: 'Lembaga' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterType(f.id)}
                style={{
                  background: filterType === f.id ? '#0A5C36' : 'transparent',
                  color: filterType === f.id ? '#FFFFFF' : '#64748B',
                  border: 'none',
                  borderRadius: '7px',
                  padding: '0.2rem 0.55rem',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Floating Control Tools */}
        <div style={{ pointerEvents: 'auto', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <button
            onClick={() => setZoom((z) => Math.min(2.5, z * 1.2))}
            title="Perbesar Graf (+)"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid var(--mint-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#334155',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
            }}
          >
            <ZoomIn size={15} />
          </button>

          <button
            onClick={() => setZoom((z) => Math.max(0.4, z / 1.2))}
            title="Perkecil Graf (-)"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid var(--mint-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#334155',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
            }}
          >
            <ZoomOut size={15} />
          </button>

          <button
            onClick={handleResetView}
            title="Reset Sudut Pandang"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid var(--mint-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#334155',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
            }}
          >
            <Maximize2 size={14} />
          </button>

          <button
            onClick={togglePhysics}
            title={isPhysicsRunning ? 'Bekukan Fisika (Freeze)' : 'Jalankan Simulasi Pegas'}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: isPhysicsRunning ? '#E8F5EE' : 'rgba(255, 255, 255, 0.92)',
              border: '1px solid var(--mint-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#0A5C36',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
            }}
          >
            {isPhysicsRunning ? <Pause size={14} /> : <Play size={14} />}
          </button>

          <button
            onClick={() => setShowSettings(!showSettings)}
            title="Parameter Simulasi"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: showSettings ? '#0A5C36' : 'rgba(255, 255, 255, 0.92)',
              border: '1px solid var(--mint-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: showSettings ? '#FFFFFF' : '#334155',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.05)',
            }}
          >
            <Sliders size={14} />
          </button>
        </div>
      </div>

      {/* Physics Settings Drawer (Obsidian-Style Slider Controls) */}
      {showSettings && (
        <div
          style={{
            position: 'absolute',
            top: '52px',
            right: '16px',
            width: '240px',
            background: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(10px)',
            border: '1px solid var(--mint-border)',
            borderRadius: '14px',
            padding: '1rem',
            zIndex: 20,
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0A5C36' }}>
            Parameter Fisika Graf
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748B' }}>
              <span>Daya Tolak Magnet:</span>
              <span className="num-mono">{Math.abs(chargeStrength)}</span>
            </div>
            <input
              type="range"
              min="150"
              max="800"
              value={Math.abs(chargeStrength)}
              onChange={(e) => setChargeStrength(-Number(e.target.value))}
              style={{ width: '100%', accentColor: '#0A5C36' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748B' }}>
              <span>Panjang Pegas Relasi:</span>
              <span className="num-mono">{linkDistance}px</span>
            </div>
            <input
              type="range"
              min="80"
              max="240"
              value={linkDistance}
              onChange={(e) => setLinkDistance(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#0A5C36' }}
            />
          </div>
        </div>
      )}

      {/* Interactive Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        style={{
          display: 'block',
          width: '100%',
          height: '540px',
          background: 'radial-gradient(circle at center, #FFFFFF 0%, #F8FAF9 100%)',
        }}
      />

      {/* Floating Obsidian Hover Tooltip */}
      {hoveredNode && (
        <div
          style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            background: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(8px)',
            color: '#FFFFFF',
            borderRadius: '12px',
            padding: '0.75rem 1rem',
            zIndex: 15,
            pointerEvents: 'none',
            maxWidth: '320px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: hoveredNode.color,
              }}
            />
            <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>{hoveredNode.name}</span>
            <span
              style={{
                fontSize: '0.625rem',
                padding: '0.15rem 0.4rem',
                borderRadius: '4px',
                background: 'rgba(255, 255, 255, 0.15)',
                color: '#A7F3D0',
                fontWeight: 700,
              }}
            >
              {hoveredNode.type === 'CENTRAL'
                ? 'Poros Sentral'
                : hoveredNode.type === 'INDIVIDU'
                ? 'Individu'
                : hoveredNode.type === 'ORGANISASI'
                ? 'Organisasi'
                : hoveredNode.type === 'LEMBAGA'
                ? 'Lembaga'
                : hoveredNode.type}
            </span>
          </div>

          <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '0.25rem' }}>
            {hoveredNode.titleOrRole}
          </div>

          <div style={{ display: 'flex', gap: '0.85rem', marginTop: '0.4rem', fontSize: '0.725rem', borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '0.35rem' }}>
            <span>
              Massa Suara: <strong className="num-mono" style={{ color: '#34D399' }}>{hoveredNode.votes.toLocaleString('id-ID')}</strong>
            </span>
            <span>Wilayah: <strong>{hoveredNode.cityName}</strong></span>
          </div>
        </div>
      )}

      {/* Interactive Helper Hint */}
      <div
        style={{
          position: 'absolute',
          bottom: '12px',
          right: '16px',
          fontSize: '0.675rem',
          color: '#94A3B8',
          pointerEvents: 'none',
          background: 'rgba(255, 255, 255, 0.85)',
          padding: '0.2rem 0.5rem',
          borderRadius: '6px',
        }}
      >
        💡 Geser node untuk menguji pegas fisika · Scroll untuk Zoom · Drag background untuk Pan
      </div>
    </div>
  );
};
