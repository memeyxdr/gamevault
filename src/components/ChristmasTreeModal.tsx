import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Plus, Trash2, Power, Sparkles, TreePine, CircleDot } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export const CHRISTMAS_TREE_STORAGE_KEY = 'gamevault_christmas_tree_v1';

type Pattern = 'steady' | 'twinkle' | 'chase' | 'wave' | 'pulse';

interface Bulb {
  id: string;
  t: number;
  angle: number;
  color: string;
}

interface Ornament {
  id: string;
  t: number;
  angle: number;
  color: string;
  size: number;
}

interface TreeState {
  bulbs: Bulb[];
  ornaments: Ornament[];
  star: boolean;
  lightsOn: boolean;
  brightness: number;
  pattern: Pattern;
}

type Selection = { type: 'bulb' | 'ornament'; id: string } | null;

const PATTERNS: { id: Pattern; label: string }[] = [
  { id: 'steady', label: 'Steady' },
  { id: 'twinkle', label: 'Twinkle' },
  { id: 'chase', label: 'Chase' },
  { id: 'wave', label: 'Wave' },
  { id: 'pulse', label: 'Pulse' },
];

const PALETTE: { name: string; hex: string }[] = [
  { name: 'Candy Red', hex: '#ef4444' },
  { name: 'Pine Green', hex: '#22c55e' },
  { name: 'Gold', hex: '#facc15' },
  { name: 'Ice Blue', hex: '#38bdf8' },
  { name: 'Purple', hex: '#a78bfa' },
  { name: 'Orange', hex: '#fb923c' },
  { name: 'Warm White', hex: '#fef3c7' },
];

const ORNAMENT_COLORS = ['#dc2626', '#f59e0b', '#e2e8f0', '#b91c1c', '#0ea5e9', '#be185d'];

const TREE_HEIGHT = 2;
const BASE_RADIUS = 0.8;
const GOLDEN_ANGLE = 2.399963;

const radiusAt = (t: number) => BASE_RADIUS * Math.pow(Math.max(0, 1 - t), 1.12) + 0.02;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function createDefaultTree(): TreeState {
  const bulbs: Bulb[] = Array.from({ length: 30 }, (_, i) => ({
    id: `bulb-${i}`,
    t: 0.07 + (i / 30) * 0.86,
    angle: i * GOLDEN_ANGLE,
    color: PALETTE[i % PALETTE.length].hex,
  }));
  const ornaments: Ornament[] = Array.from({ length: 12 }, (_, i) => ({
    id: `orn-${i}`,
    t: 0.12 + (i / 12) * 0.72,
    angle: i * GOLDEN_ANGLE + 1.1,
    color: ORNAMENT_COLORS[i % ORNAMENT_COLORS.length],
    size: i % 3 === 0 ? 0.065 : 0.05,
  }));
  return { bulbs, ornaments, star: true, lightsOn: true, brightness: 1, pattern: 'twinkle' };
}

function loadTree(): TreeState {
  const fallback = createDefaultTree();
  try {
    const raw = localStorage.getItem(CHRISTMAS_TREE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      bulbs: Array.isArray(parsed.bulbs) ? parsed.bulbs : fallback.bulbs,
      ornaments: Array.isArray(parsed.ornaments) ? parsed.ornaments : fallback.ornaments,
      star: typeof parsed.star === 'boolean' ? parsed.star : fallback.star,
      lightsOn: typeof parsed.lightsOn === 'boolean' ? parsed.lightsOn : fallback.lightsOn,
      brightness: typeof parsed.brightness === 'number' ? clamp(parsed.brightness, 0.2, 2) : 1,
      pattern: PATTERNS.some((p) => p.id === parsed.pattern) ? parsed.pattern : fallback.pattern,
    };
  } catch {
    return fallback;
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const value = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(value)) return { r: 255, g: 255, b: 255 };
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

/** Soft round glow sprite, made once per color and reused on every frame. */
function makeGlowSprite(hex: string): HTMLCanvasElement {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const { r, g, b } = hexToRgb(hex);
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, 0.85)`);
  gradient.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.3)`);
  gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: number,
  inner: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

interface ChristmasTreeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Full-screen Christmas tree. The tree stays still and faces forward; only the
 * bulbs twinkle and drift a little on the branches. A small floating toolbar
 * holds the decorating controls, and every change is saved on this device.
 */
export const ChristmasTreeModal: React.FC<ChristmasTreeModalProps> = ({ isOpen, onClose }) => {
  const { currentAccentHex, accentContrast, settings } = useSettings();

  const [tree, setTree] = useState<TreeState>(loadTree);
  const [selection, setSelection] = useState<Selection>(null);
  const [newBulbColor, setNewBulbColor] = useState(PALETTE[0].hex);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const treeRef = useRef(tree);
  const selectionRef = useRef(selection);
  const reduceMotionRef = useRef(settings.reduceMotion);

  treeRef.current = tree;
  selectionRef.current = selection;
  reduceMotionRef.current = settings.reduceMotion;

  const glowSprites = useMemo(() => {
    const map: Record<string, HTMLCanvasElement> = {};
    for (const hex of [...PALETTE.map((entry) => entry.hex), ...ORNAMENT_COLORS, '#fde68a']) {
      if (!map[hex]) map[hex] = makeGlowSprite(hex);
    }
    return map;
  }, []);

  // Save after every change, so a close never loses work
  useEffect(() => {
    try {
      localStorage.setItem(CHRISTMAS_TREE_STORAGE_KEY, JSON.stringify(tree));
    } catch {
      // storage unavailable: keep the tree for this session only
    }
  }, [tree]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      // Escape closes the tree, but never digs under a dialog such as What's New
      if (event.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]')) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Draw the tree once and keep only the bulbs moving
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(280, Math.floor(rect.width));
      height = Math.max(320, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    // Where each light and ornament landed on screen, for click picking
    const hits: { id: string; type: 'bulb' | 'ornament'; x: number; y: number; size: number }[] = [];

    let raf = 0;

    const draw = (time: number) => {
      const state = treeRef.current;
      const selected = selectionRef.current;
      const still = reduceMotionRef.current;

      // Fixed view: the tree never turns, so the scale only follows the window
      const scale = Math.min(height * 0.36, width * 0.44);
      const cx = width / 2;
      const cy = height * 0.47;
      const toY = (worldY: number) => cy - worldY * scale;
      const timeNow = still ? 0 : time;

      ctx.clearRect(0, 0, width, height);

      // Night sky backdrop with a soft glow behind the tree
      const backdrop = ctx.createRadialGradient(cx, cy * 0.8, scale * 0.1, cx, cy, scale * 2.2);
      backdrop.addColorStop(0, 'rgba(24, 68, 47, 0.95)');
      backdrop.addColorStop(0.55, 'rgba(10, 28, 21, 0.9)');
      backdrop.addColorStop(1, 'rgba(4, 10, 7, 1)');
      ctx.fillStyle = backdrop;
      ctx.fillRect(0, 0, width, height);

      // Stars in the sky, fixed in place
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 7919) % 1000) / 1000;
        const sy = ((i * 104729) % 1000) / 1000;
        const radius = 0.6 + ((i * 37) % 10) / 12;
        ctx.beginPath();
        ctx.arc(sx * width, sy * height * 0.55, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floor shadow
      ctx.beginPath();
      ctx.ellipse(cx, toY(-1.02), scale * 0.62, scale * 0.09, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fill();

      const bulbIntensity = (bulb: Bulb, index: number) => {
        if (!state.lightsOn) return 0;
        switch (state.pattern) {
          case 'twinkle':
            return 0.4 + 0.6 * Math.pow(Math.abs(Math.sin(timeNow * 1.8 + index * 1.7)), 1.5);
          case 'chase': {
            const phase = (((index / Math.max(1, state.bulbs.length) - timeNow * 0.22) % 1) + 1) % 1;
            return phase < 0.16 ? 1 : 0.32;
          }
          case 'wave': {
            const value = (Math.sin(timeNow * 2.4 - bulb.t * 9) + 1) / 2;
            return 0.3 + 0.7 * value;
          }
          case 'pulse':
            return 0.35 + 0.65 * ((Math.sin(timeNow * 2.2) + 1) / 2);
          default:
            return 1;
        }
      };

      // Bulbs keep their branch position, with a small independent drift
      const placedBulbs = state.bulbs.map((bulb, index) => {
        const radius = radiusAt(bulb.t) * 0.9;
        const phase = index * 1.37 + bulb.angle;
        const sway = still ? 0 : Math.sin(timeNow * 1.1 + phase) * 0.006;
        const bob = still ? 0 : Math.sin(timeNow * 1.6 + phase * 1.3) * 0.005;
        const depth = Math.sin(bulb.angle);
        return {
          bulb,
          index,
          x: cx + (Math.cos(bulb.angle) * radius + sway) * scale * (1 + depth * 0.05),
          y: toY((bulb.t - 0.5) * TREE_HEIGHT + bob) + depth * 0.05 * scale,
          depth,
        };
      });

      const placedOrnaments = state.ornaments.map((ornament) => {
        const radius = radiusAt(ornament.t) * 0.95;
        const phase = ornament.angle * 2.1;
        const sway = still ? 0 : Math.sin(timeNow * 0.9 + phase) * 0.005;
        const depth = Math.sin(ornament.angle);
        return {
          ornament,
          x: cx + (Math.cos(ornament.angle) * radius + sway) * scale * (1 + depth * 0.05),
          y: toY((ornament.t - 0.5) * TREE_HEIGHT - ornament.size * 0.6) + depth * 0.05 * scale,
          depth,
          size: Math.max(3, ornament.size * scale),
        };
      });

      const drawBulb = (item: (typeof placedBulbs)[number], dimmed: boolean) => {
        const { bulb, index, x, y } = item;
        const intensity = bulbIntensity(bulb, index);
        const isSelected = selected?.type === 'bulb' && selected.id === bulb.id;
        const glow = glowSprites[bulb.color] ?? glowSprites['#fef3c7'];
        const strength = clamp(intensity * state.brightness, 0, 2);
        const core = Math.max(2.2, scale * 0.016);

        if (strength > 0.02 && glow) {
          const glowSize = core * (5.5 + strength * 4);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = clamp((0.34 + strength * 0.5) * (dimmed ? 0.4 : 1), 0, 1);
          ctx.drawImage(glow, x - glowSize / 2, y - glowSize / 2, glowSize, glowSize);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }

        ctx.beginPath();
        ctx.arc(x, y, core, 0, Math.PI * 2);
        if (strength > 0.02) {
          const { r, g, b } = hexToRgb(bulb.color);
          const mix = clamp(strength, 0, 1) * 0.45;
          ctx.fillStyle = `rgb(${Math.round(r + (255 - r) * mix)}, ${Math.round(
            g + (255 - g) * mix
          )}, ${Math.round(b + (255 - b) * mix)})`;
        } else {
          ctx.fillStyle = '#233029';
        }
        ctx.fill();

        // Little cap on the bulb
        ctx.beginPath();
        ctx.arc(x, y - core * 0.9, core * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = '#8a6a3a';
        ctx.fill();

        if (isSelected) {
          ctx.beginPath();
          ctx.arc(x, y, core + 4, 0, Math.PI * 2);
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      };

      const drawOrnament = (item: (typeof placedOrnaments)[number]) => {
        const { ornament, x, y, size } = item;
        const isSelected = selected?.type === 'ornament' && selected.id === ornament.id;
        const { r, g, b } = hexToRgb(ornament.color);

        // Thread up to the branch
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x, y - size * 1.9);
        ctx.strokeStyle = 'rgba(200, 200, 200, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const sphere = ctx.createRadialGradient(
          x - size * 0.32,
          y - size * 0.36,
          size * 0.1,
          x,
          y,
          size
        );
        sphere.addColorStop(
          0,
          `rgba(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)}, 1)`
        );
        sphere.addColorStop(0.55, `rgb(${r}, ${g}, ${b})`);
        sphere.addColorStop(
          1,
          `rgb(${Math.round(r * 0.35)}, ${Math.round(g * 0.35)}, ${Math.round(b * 0.35)})`
        );
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fillStyle = sphere;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x - size * 0.3, y - size * 0.34, size * 0.16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fill();

        if (isSelected) {
          ctx.beginPath();
          ctx.arc(x, y, size + 4, 0, Math.PI * 2);
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      };

      // Items behind the tree, so the branches can cover them
      placedOrnaments
        .filter((item) => item.depth < -0.1)
        .sort((a, b) => a.depth - b.depth)
        .forEach(drawOrnament);
      placedBulbs
        .filter((item) => item.depth < -0.1)
        .forEach((item) => drawBulb(item, true));

      // Trunk
      const trunkHalf = Math.max(3, scale * 0.055);
      const trunkTopY = toY(-0.92);
      const trunkBottomY = toY(-1.06);
      ctx.beginPath();
      ctx.moveTo(cx - trunkHalf * 0.6, trunkTopY);
      ctx.lineTo(cx + trunkHalf * 0.6, trunkTopY);
      ctx.lineTo(cx + trunkHalf, trunkBottomY);
      ctx.lineTo(cx - trunkHalf, trunkBottomY);
      ctx.closePath();
      ctx.fillStyle = '#4a2c16';
      ctx.fill();

      // Layered branch skirts: the tree is fixed and always faces forward
      const tiers = 7;
      for (let tier = 0; tier < tiers; tier++) {
        const tTop = (tier + 1) / tiers;
        const tBottom = tier / tiers;
        const topY = toY((tTop - 0.5) * TREE_HEIGHT);
        const bottomY = toY((tBottom - 0.5) * TREE_HEIGHT);
        const halfTop = Math.max(1, radiusAt(tTop) * 0.7 * scale);
        const halfBottom = Math.max(2, radiusAt(tBottom) * 1.05 * scale);
        const dip = halfBottom * 0.13;

        ctx.beginPath();
        ctx.moveTo(cx - halfTop, topY);
        ctx.quadraticCurveTo(cx - halfBottom * 0.9, topY + (bottomY - topY) * 0.62, cx - halfBottom, bottomY);
        const scallops = 5;
        for (let index = 1; index <= scallops; index++) {
          const x1 = cx - halfBottom + (2 * halfBottom * index) / scallops;
          ctx.quadraticCurveTo(
            cx - halfBottom + (2 * halfBottom * (index - 0.5)) / scallops,
            bottomY + dip,
            x1,
            bottomY
          );
        }
        ctx.quadraticCurveTo(cx + halfBottom * 0.9, topY + (bottomY - topY) * 0.62, cx + halfTop, topY);
        ctx.closePath();

        const skirt = ctx.createLinearGradient(cx - halfBottom, 0, cx + halfBottom, 0);
        skirt.addColorStop(0, '#0c3421');
        skirt.addColorStop(0.3, '#1f6642');
        skirt.addColorStop(0.5, '#2c8052');
        skirt.addColorStop(0.74, '#17512f');
        skirt.addColorStop(1, '#071c11');
        ctx.fillStyle = skirt;
        ctx.fill();

        // Rim light on the scalloped edge
        ctx.strokeStyle = 'rgba(126, 226, 168, 0.14)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Short needle fringe, so the edge is not a clean curve
        const fringeCount = Math.max(8, Math.round(26 - tier * 2));
        ctx.lineCap = 'round';
        for (let needle = 0; needle < fringeCount; needle++) {
          const wobble = (Math.sin(needle * 12.9898 + tier * 78.233) + 1) / 2;
          const spread = (needle / Math.max(1, fringeCount - 1)) * 2 - 1;
          const x = cx + spread * halfBottom * 0.95;
          const length = halfBottom * (0.05 + wobble * 0.06);
          ctx.beginPath();
          ctx.moveTo(x, bottomY + dip * 0.4);
          ctx.lineTo(x + spread * length * 0.75, bottomY + dip * 0.4 + length);
          ctx.strokeStyle = tier % 2 === 0 ? 'rgba(20, 74, 45, 0.9)' : 'rgba(32, 102, 62, 0.9)';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      }

      // Front items, over the branches
      placedOrnaments
        .filter((item) => item.depth >= -0.1)
        .sort((a, b) => a.depth - b.depth)
        .forEach(drawOrnament);
      placedBulbs.filter((item) => item.depth >= -0.1).forEach((item) => drawBulb(item, false));

      // Star on top, gently breathing
      if (state.star) {
        const starX = cx;
        const starY = toY(TREE_HEIGHT / 2 + 0.04);
        const size = Math.max(9, scale * 0.085);
        const twinkle = still ? 1 : 0.75 + 0.25 * Math.sin(timeNow * 2.2);
        const starGlow = glowSprites['#fde68a'];
        if (starGlow) {
          const glowSize = size * 6.5 * clamp(state.brightness, 0.4, 2);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.55 * twinkle;
          ctx.drawImage(starGlow, starX - glowSize / 2, starY - glowSize / 2, glowSize, glowSize);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }
        drawStar(ctx, starX, starY, size, size * 0.44);
        const starFill = ctx.createLinearGradient(starX, starY - size, starX, starY + size);
        starFill.addColorStop(0, '#fffbeb');
        starFill.addColorStop(1, '#f59e0b');
        ctx.fillStyle = starFill;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 240, 190, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      hits.length = 0;
      placedBulbs.forEach((item) => {
        hits.push({
          id: item.bulb.id,
          type: 'bulb',
          x: item.x,
          y: item.y,
          size: Math.max(9, scale * 0.016),
        });
      });
      placedOrnaments.forEach((item) => {
        hits.push({
          id: item.ornament.id,
          type: 'ornament',
          x: item.x,
          y: item.y,
          size: Math.max(10, item.size),
        });
      });
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      draw(now / 1000);
    };
    raf = requestAnimationFrame(frame);

    // Click a light or ornament to pick it. Nothing drags.
    // Clicking the empty sky turns the tree back to the main view
    const onPointerUp = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      let best: { id: string; type: 'bulb' | 'ornament'; distance: number } | null = null;
      for (const hit of hits) {
        const distance = Math.hypot(hit.x - x, hit.y - y);
        if (distance <= hit.size + 8 && (!best || distance < best.distance)) {
          best = { id: hit.id, type: hit.type, distance };
        }
      }
      setSelection(best ? { type: best.type, id: best.id } : null);
    };

    canvas.addEventListener('pointerup', onPointerUp);
    canvas.style.cursor = 'pointer';

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener('pointerup', onPointerUp);
    };
  }, [isOpen, glowSprites]);

  const selectedBulb =
    selection?.type === 'bulb' ? tree.bulbs.find((bulb) => bulb.id === selection.id) ?? null : null;
  const selectedOrnament =
    selection?.type === 'ornament'
      ? tree.ornaments.find((ornament) => ornament.id === selection.id) ?? null
      : null;

  const addBulb = useCallback(() => {
    const bulb: Bulb = {
      id: `bulb-${Date.now()}`,
      t: 0.1 + Math.random() * 0.8,
      angle: Math.random() * Math.PI * 2,
      color: newBulbColor,
    };
    setTree((prev) => ({ ...prev, bulbs: [...prev.bulbs, bulb] }));
    setSelection({ type: 'bulb', id: bulb.id });
  }, [newBulbColor]);

  const removeSelectedBulb = () => {
    if (!selectedBulb) return;
    setTree((prev) => ({ ...prev, bulbs: prev.bulbs.filter((bulb) => bulb.id !== selectedBulb.id) }));
    setSelection(null);
  };

  const addOrnament = () => {
    const ornament: Ornament = {
      id: `orn-${Date.now()}`,
      t: 0.1 + Math.random() * 0.75,
      angle: Math.random() * Math.PI * 2,
      color: ORNAMENT_COLORS[Math.floor(Math.random() * ORNAMENT_COLORS.length)],
      size: 0.048 + Math.random() * 0.028,
    };
    setTree((prev) => ({ ...prev, ornaments: [...prev.ornaments, ornament] }));
    setSelection({ type: 'ornament', id: ornament.id });
  };

  const removeSelectedOrnament = () => {
    if (!selectedOrnament) return;
    setTree((prev) => ({
      ...prev,
      ornaments: prev.ornaments.filter((ornament) => ornament.id !== selectedOrnament.id),
    }));
    setSelection(null);
  };

  const applyColor = (hex: string) => {
    setNewBulbColor(hex);
    if (selectedBulb) {
      setTree((prev) => ({
        ...prev,
        bulbs: prev.bulbs.map((bulb) => (bulb.id === selectedBulb.id ? { ...bulb, color: hex } : bulb)),
      }));
    }
    if (selectedOrnament) {
      setTree((prev) => ({
        ...prev,
        ornaments: prev.ornaments.map((ornament) =>
          ornament.id === selectedOrnament.id ? { ...ornament, color: hex } : ornament
        ),
      }));
    }
  };

  if (!isOpen) return null;

  const activeColor = selectedBulb?.color ?? selectedOrnament?.color ?? newBulbColor;

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#050d09] animate-fade-in"
      role="region"
      aria-labelledby="christmas-tree-title"
    >
      <div ref={wrapRef} className="absolute inset-0">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Title */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-700/50 bg-black/40 backdrop-blur-sm">
          <TreePine className="h-4 w-4 text-emerald-300" />
        </div>
        <div>
          <h2 id="christmas-tree-title" className="text-sm font-bold font-mono text-white drop-shadow">
            Christmas Tree
          </h2>
          <p className="text-[11px] text-neutral-400">Click a light to pick it</p>
        </div>
      </div>

      {/* Close */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close Christmas tree"
        className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/50 text-neutral-200 backdrop-blur-md transition-colors hover:bg-black/75 hover:text-white cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Floating toolbar */}
      <div className="absolute inset-x-2 bottom-3 z-20 flex justify-center">
        <div className="flex max-w-full items-center gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-neutral-950/85 px-2.5 py-2 shadow-2xl backdrop-blur-md [scrollbar-width:none] sm:gap-3 sm:px-3.5 [&::-webkit-scrollbar]:hidden">
          {/* Lights */}
          <button
            type="button"
            role="switch"
            aria-checked={tree.lightsOn}
            aria-label="Lights on"
            title={tree.lightsOn ? 'Turn lights off' : 'Turn lights on'}
            onClick={() => setTree((prev) => ({ ...prev, lightsOn: !prev.lightsOn }))}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
              tree.lightsOn
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-white/15 bg-white/5 text-neutral-400'
            }`}
          >
            <Power className="h-4 w-4" />
          </button>

          <div className="h-6 w-px shrink-0 bg-white/10" />

          {/* Colors */}
          <div className="flex shrink-0 items-center gap-1.5">
            {PALETTE.map((color) => {
              const isActive = activeColor.toLowerCase() === color.hex.toLowerCase();
              return (
                <button
                  key={color.hex}
                  type="button"
                  onClick={() => applyColor(color.hex)}
                  title={color.name}
                  aria-label={color.name}
                  aria-pressed={isActive}
                  className={`h-5 w-5 shrink-0 rounded-full border-2 transition-transform cursor-pointer hover:scale-110 ${
                    isActive ? 'border-white' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              );
            })}
          </div>

          <div className="h-6 w-px shrink-0 bg-white/10" />

          {/* Add and remove lights */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={addBulb}
              title="Add a light"
              aria-label="Add a light"
              className="flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold cursor-pointer"
              style={{ backgroundColor: currentAccentHex, color: accentContrast }}
            >
              <Plus className="h-3.5 w-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={removeSelectedBulb}
              disabled={!selectedBulb}
              title="Remove the picked light"
              aria-label="Remove the picked light"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-neutral-300 transition-colors hover:border-red-500/50 hover:text-red-300 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-6 w-px shrink-0 bg-white/10" />

          {/* Ornaments */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={addOrnament}
              title="Add an ornament"
              aria-label="Add an ornament"
              className="flex h-8 items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 text-[11px] font-semibold text-neutral-200 transition-colors hover:border-amber-400/50 hover:text-amber-200 cursor-pointer"
            >
              <CircleDot className="h-3.5 w-3.5" />
              Ornament
            </button>
            <button
              type="button"
              onClick={removeSelectedOrnament}
              disabled={!selectedOrnament}
              title="Remove the picked ornament"
              aria-label="Remove the picked ornament"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-neutral-300 transition-colors hover:border-red-500/50 hover:text-red-300 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={tree.star}
              aria-label="Star on top"
              title={tree.star ? 'Remove the star' : 'Add the star'}
              onClick={() => setTree((prev) => ({ ...prev, star: !prev.star }))}
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                tree.star
                  ? 'border-amber-400/60 bg-amber-400/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-neutral-400'
              }`}
            >
              <Sparkles className="h-4 w-4" />
            </button>
          </div>

          <div className="h-6 w-px shrink-0 bg-white/10" />

          {/* Brightness */}
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wide text-neutral-400">
              Bright
            </span>
            <input
              type="range"
              min={0.2}
              max={2}
              step={0.05}
              value={tree.brightness}
              onChange={(event) =>
                setTree((prev) => ({ ...prev, brightness: Number(event.target.value) }))
              }
              aria-label="Brightness"
              className="h-1 w-20 accent-emerald-400 sm:w-24"
            />
          </div>

          {/* Pattern */}
          <select
            value={tree.pattern}
            onChange={(event) =>
              setTree((prev) => ({ ...prev, pattern: event.target.value as Pattern }))
            }
            aria-label="Light pattern"
            title="Light pattern"
            className="h-8 shrink-0 rounded-full border border-white/10 bg-neutral-900 px-2 text-[11px] font-medium text-neutral-200 cursor-pointer focus:outline-none"
          >
            {PATTERNS.map((pattern) => (
              <option key={pattern.id} value={pattern.id}>
                {pattern.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
