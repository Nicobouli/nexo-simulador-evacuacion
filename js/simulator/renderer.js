import { CELL } from './grid.js';
import { STATE } from '../entities/person.js';
import { findGroups } from '../entities/exit.js';

const COLOR = {
  floorA: '#0b1824',
  floorB: '#0d1c2a',
  line: '#162d42',
  slabNS: '#475569',
  slabEW: '#334155',
  wall2d: '#64748B',
  door: '#FACC15',
  exit: '#22C55E',
  obstacle: '#EF4444',
  wallTop: '#CBD5E1',
  wallCap: '#E2E8F0',
  wallNS: '#7C90A6',
  wallNSBase: '#5B6E84',
  wallEW: '#435366',
  wallEWBase: '#2C3847',
  obsTopA: '#FCA5A5',
  obsNS: '#EF4444',
  obsEW: '#B91C1C',
  waiting: '#FACC15',
  evacuating: '#38BDF8',
  trapped: '#EF4444',
  path: 'rgba(56, 189, 248, 0.65)',
  preview: 'rgba(250, 204, 21, 0.9)'
};

const FONT = '"JetBrains Mono", "Cascadia Mono", "Fira Code", Consolas, monospace';

export class Renderer {
  constructor(canvas, grid, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.grid = grid;
    this.engine = engine;
    this.mode = 'iso';
    this.showPaths = false;
    this.showHeat = true;
    this.preview = null;
    this.showLabels = true;
    this.labelCache = { version: -1, doors: [] };

    this.lockedTarget = null;
    this.smoothRadar = null;
    this.lastTargetSwitch = 0;

    this.defaultYaw = Math.PI / 4;
    this.defaultPitch = 0.55;
    this.yaw = this.defaultYaw;
    this.pitch = this.defaultPitch;
    this.targetYaw = this.defaultYaw;
    this.targetPitch = this.defaultPitch;
    this.minPitch = 0.22;
    this.maxPitch = 1.48;

    this.orbitMode = false;
    this.panMode = false;
    this.isOrbiting = false;
    this.isPanning = false;
    this.dragStart = { x: 0, y: 0, yaw: 0, pitch: 0, camX: 0, camY: 0 };
    this.gizmoCenter = { x: 54, y: 54, r: 34 };

    this.zoom = 1;
    this.minZoom = 0.5;
    this.maxZoom = 3.0;
    this.camX = 0;
    this.camY = 0;

    this.cellSize = 24;
    this.tw = 16;
    this.wallH = 18;
    this.originX = 0;
    this.originY = 0;

    this.initCameraControls();
    this.fit();
    window.addEventListener('resize', () => this.fit());
  }

  updateCursor() {
    if (this.isPanning) {
      this.canvas.style.cursor = 'grabbing';
    } else if (this.panMode) {
      this.canvas.style.cursor = 'move';
    } else if (this.isOrbiting) {
      this.canvas.style.cursor = 'grabbing';
    } else if (this.orbitMode) {
      this.canvas.style.cursor = 'grab';
    } else {
      this.canvas.style.cursor = 'crosshair';
    }
  }

  initCameraControls() {
    const stage = this.canvas.parentElement;
    if (stage) {
      let hud = document.getElementById('zoomHud');
      if (!hud) {
        hud = document.createElement('div');
        hud.id = 'zoomHud';
        hud.className = 'zoom-hud';
        stage.appendChild(hud);
      }
      hud.innerHTML = `
        <button type="button" id="panToggleBtn" title="Mover el mapa con clic izquierdo (o mantén Shift + Clic en cualquier momento)">✋ Mover</button>
        <button type="button" id="orbitToggleBtn" title="Girar en 3D con clic izquierdo (o usa Clic Derecho y arrastrar)">🕹 Orbitar</button>
        <span class="hud-sep"></span>
        <button type="button" id="rotLeftBtn" title="Girar a la izquierda (Tecla Q)">↶</button>
        <button type="button" id="tiltUpBtn" title="Mirar desde más arriba (Tecla W)">↑</button>
        <button type="button" id="tiltDownBtn" title="Mirar más a ras de suelo (Tecla S)">↓</button>
        <button type="button" id="rotRightBtn" title="Girar a la derecha (Tecla E)">↷</button>
        <button type="button" id="rotAngleBtn" class="zoom-pct" title="Ángulo actual (clic para vista inicial)">45°</button>
        <span class="hud-sep"></span>
        <button type="button" id="zoomOutBtn" title="Alejar (Rueda abajo)">−</button>
        <button type="button" id="zoomResetBtn" class="zoom-pct" title="Restablecer cámara">100%</button>
        <button type="button" id="zoomInBtn" title="Acercar (Rueda arriba)">+</button>
        <button type="button" id="zoomCenterBtn" title="Restablecer vista y centrar mapa">⟲</button>
      `;

      const panBtn = hud.querySelector('#panToggleBtn');
      const orbitBtn = hud.querySelector('#orbitToggleBtn');

      panBtn.addEventListener('click', () => {
        this.panMode = !this.panMode;
        if (this.panMode) {
          this.orbitMode = false;
          orbitBtn.classList.remove('active');
        }
        panBtn.classList.toggle('active', this.panMode);
        this.updateCursor();
      });

      orbitBtn.addEventListener('click', () => {
        this.orbitMode = !this.orbitMode;
        if (this.orbitMode) {
          this.panMode = false;
          panBtn.classList.remove('active');
        }
        orbitBtn.classList.toggle('active', this.orbitMode);
        this.updateCursor();
      });

      hud.querySelector('#rotLeftBtn').addEventListener('click', () => { this.targetYaw -= Math.PI / 6; });
      hud.querySelector('#rotRightBtn').addEventListener('click', () => { this.targetYaw += Math.PI / 6; });
      hud.querySelector('#tiltUpBtn').addEventListener('click', () => {
        this.targetPitch = Math.min(this.maxPitch, this.targetPitch + 0.18);
      });
      hud.querySelector('#tiltDownBtn').addEventListener('click', () => {
        this.targetPitch = Math.max(this.minPitch, this.targetPitch - 0.18);
      });
      hud.querySelector('#rotAngleBtn').addEventListener('click', () => this.resetView());
      hud.querySelector('#zoomInBtn').addEventListener('click', () => this.zoomBy(1.2));
      hud.querySelector('#zoomOutBtn').addEventListener('click', () => this.zoomBy(1 / 1.2));
      hud.querySelector('#zoomResetBtn').addEventListener('click', () => this.resetView());
      hud.querySelector('#zoomCenterBtn').addEventListener('click', () => this.resetView());
    }

    window.addEventListener('keydown', e => {
      if (e.key === 'Shift' && !this.isOrbiting && !this.isPanning) {
        this.canvas.style.cursor = 'move';
      }
      if (e.target.matches('input, select, textarea') || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === 'q') { e.preventDefault(); this.targetYaw -= Math.PI / 8; }
      else if (k === 'e') { e.preventDefault(); this.targetYaw += Math.PI / 8; }
      else if (k === 'w') { e.preventDefault(); this.targetPitch = Math.min(this.maxPitch, this.targetPitch + 0.12); }
      else if (k === 's') { e.preventDefault(); this.targetPitch = Math.max(this.minPitch, this.targetPitch - 0.12); }
    });

    window.addEventListener('keyup', e => {
      if (e.key === 'Shift' && !this.isPanning) {
        this.updateCursor();
      }
    });

    this.canvas.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const rect = this.canvas.getBoundingClientRect();
        const rawX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
        const rawY = (e.clientY - rect.top) * (this.canvas.height / rect.height);
        this.zoomBy(factor, rawX, rawY);
      },
      { passive: false }
    );

    this.canvas.addEventListener('contextmenu', e => e.preventDefault());

    this.canvas.addEventListener(
      'pointerdown',
      e => {
        if (
          (e.shiftKey && (e.button === 0 || e.button === 2)) ||
          e.button === 1 ||
          (e.button === 0 && this.panMode)
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.isPanning = true;
          this.preview = null;
          this.dragStart = {
            x: e.clientX,
            y: e.clientY,
            camX: this.camX,
            camY: this.camY
          };
          this.canvas.style.cursor = 'grabbing';
          this.canvas.setPointerCapture(e.pointerId);
          return;
        }

        const rect = this.canvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
        const sy = (e.clientY - rect.top) * (this.canvas.height / rect.height);
        const onGizmo =
          this.mode === 'iso' &&
          Math.hypot(sx - this.gizmoCenter.x, sy - this.gizmoCenter.y) <= this.gizmoCenter.r + 6;
        const editOff = document.getElementById('editModeToggle')?.checked === false;

        if (
          this.mode === 'iso' &&
          (e.button === 2 || onGizmo || (e.button === 0 && (this.orbitMode || e.altKey || editOff)))
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.isOrbiting = true;
          this.preview = null;
          this.dragStart = { x: e.clientX, y: e.clientY, yaw: this.targetYaw, pitch: this.targetPitch };
          this.canvas.style.cursor = 'grabbing';
          this.canvas.setPointerCapture(e.pointerId);
        }
      },
      { capture: true }
    );

    window.addEventListener('pointermove', e => {
      if (this.isPanning) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        this.camX = this.dragStart.camX + (e.clientX - this.dragStart.x) * scaleX;
        this.camY = this.dragStart.camY + (e.clientY - this.dragStart.y) * scaleY;
        this.clampCamera();
        return;
      }
      if (this.isOrbiting) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        this.targetYaw = this.dragStart.yaw - dx * 0.0085;
        this.targetPitch = Math.max(
          this.minPitch,
          Math.min(this.maxPitch, this.dragStart.pitch + dy * 0.007)
        );
      }
    });

    window.addEventListener('pointerup', e => {
      if (this.isPanning) {
        this.isPanning = false;
        this.canvas.style.cursor = e.shiftKey ? 'move' : '';
        if (!e.shiftKey) this.updateCursor();
      }
      if (this.isOrbiting) {
        this.isOrbiting = false;
        this.updateCursor();
      }
    });
  }

  zoomBy(factor, pivotX = this.canvas.width / 2, pivotY = this.canvas.height / 2) {
    const oldZoom = this.zoom;
    const newZoom = Math.min(this.maxZoom, Math.max(this.minZoom, +(oldZoom * factor).toFixed(3)));
    if (newZoom === oldZoom) return;

    const cx = this.canvas.width / 2;
    const cy = this.canvas.height / 2;
    const wx = (pivotX - cx - this.camX) / oldZoom + cx;
    const wy = (pivotY - cy - this.camY) / oldZoom + cy;

    this.zoom = newZoom;
    this.camX = pivotX - cx - (wx - cx) * newZoom;
    this.camY = pivotY - cy - (wy - cy) * newZoom;
    this.clampCamera();
    this.updateHudLabels();
  }

  resetView() {
    this.targetYaw = this.defaultYaw;
    this.targetPitch = this.defaultPitch;
    this.zoom = 1;
    this.camX = 0;
    this.camY = 0;
    this.updateHudLabels();
  }

  clampCamera() {
    const maxShiftX = this.canvas.width * 0.75 * this.zoom;
    const maxShiftY = this.canvas.height * 0.75 * this.zoom;
    this.camX = Math.max(-maxShiftX, Math.min(maxShiftX, this.camX));
    this.camY = Math.max(-maxShiftY, Math.min(maxShiftY, this.camY));
  }

  updateHudLabels() {
    const zoomBtn = document.getElementById('zoomResetBtn');
    if (zoomBtn) zoomBtn.textContent = `${Math.round(this.zoom * 100)}%`;
    const angleBtn = document.getElementById('rotAngleBtn');
    if (angleBtn) {
      const deg = (((Math.round((this.yaw * 180) / Math.PI) % 360) + 360) % 360);
      angleBtn.textContent = `${deg}°`;
    }
  }

  setMode(mode) {
    this.mode = mode;
    this.resetView();
    this.fit();
  }

  fit() {
    const box = this.canvas.parentElement;
    const boxW = Math.max(320, box.clientWidth - 8);
    const boxH = Math.max(240, box.clientHeight - 8);
    const { cols, rows } = this.grid;

    if (this.mode === '2d') {
      this.cellSize = Math.max(8, Math.floor(Math.min((boxW - 24) / cols, (boxH - 24) / rows)));
      this.canvas.width = cols * this.cellSize;
      this.canvas.height = rows * this.cellSize;
    } else {
      this.canvas.width = boxW;
      this.canvas.height = boxH;
      const diag = Math.hypot(cols, rows);
      this.tw = Math.max(
        5,
        Math.min((boxW - 120) / (diag * 1.42), (boxH - 120) / (diag * 0.92))
      );
      this.wallH = this.tw * 1.38;
      this.originX = boxW / 2;
      this.originY = boxH / 2 + this.wallH * 0.35;
      this.gizmoCenter = { x: boxW - 54, y: 54, r: 34 };
    }
  }

  P(gx, gy, gz = 0) {
    const cx = this.grid.cols / 2;
    const cy = this.grid.rows / 2;
    const dx = gx - cx;
    const dy = gy - cy;

    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const sinP = Math.sin(this.pitch);
    const cosP = Math.cos(this.pitch);
    const unit = this.tw * Math.SQRT2;

    const rx = dx * cosY - dy * sinY;
    const ry = dx * sinY + dy * cosY;

    return [
      this.originX + rx * unit,
      this.originY + ry * unit * sinP - gz * cosP
    ];
  }

  depthOf(gx, gy) {
    const cx = this.grid.cols / 2;
    const cy = this.grid.rows / 2;
    return (gx - cx) * Math.sin(this.yaw) + (gy - cy) * Math.cos(this.yaw);
  }

  toCell(event) {
    const rect = this.canvas.getBoundingClientRect();
    const rawX = (event.clientX - rect.left) * (this.canvas.width / rect.width);
    const rawY = (event.clientY - rect.top) * (this.canvas.height / rect.height);
    const scx = this.canvas.width / 2;
    const scy = this.canvas.height / 2;
    const sx = (rawX - scx - this.camX) / this.zoom + scx;
    const sy = (rawY - scy - this.camY) / this.zoom + scy;

    if (this.mode === '2d') {
      return { x: Math.floor(sx / this.cellSize), y: Math.floor(sy / this.cellSize) };
    }

    const unit = this.tw * Math.SQRT2;
    const sinP = Math.max(0.15, Math.sin(this.pitch));
    const rx = (sx - this.originX) / unit;
    const ry = (sy - this.originY) / (unit * sinP);

    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const dx = rx * cosY + ry * sinY;
    const dy = -rx * sinY + ry * cosY;

    return {
      x: Math.floor(dx + this.grid.cols / 2),
      y: Math.floor(dy + this.grid.rows / 2)
    };
  }

  computeVisualPositions() {
    const active = [];
    const persons = this.engine.persons;
    for (let i = 0; i < persons.length; i++) {
      const p = persons[i];
      if (p.state === STATE.EVACUATED) continue;

      let sameCellCount = 0;
      let firstMatchIdx = -1;
      for (let j = 0; j < active.length; j++) {
        const other = active[j].person;
        if (Math.hypot(other.drawX - p.drawX, other.drawY - p.drawY) < 0.22) {
          sameCellCount++;
          if (firstMatchIdx === -1) firstMatchIdx = j;
        }
      }

      if (sameCellCount === 0) {
        active.push({ person: p, vx: p.drawX, vy: p.drawY });
      } else {
        const shift = 0.17;
        if (sameCellCount === 1 && firstMatchIdx !== -1) {
          active[firstMatchIdx].vx = active[firstMatchIdx].person.drawX - shift;
          active[firstMatchIdx].vy = active[firstMatchIdx].person.drawY + shift * 0.5;
        }
        const dir = sameCellCount % 2 === 1 ? 1 : -1;
        active.push({
          person: p,
          vx: p.drawX + shift * dir,
          vy: p.drawY - shift * 0.5 * dir
        });
      }
    }
    this.visualPersons = active;
  }

  draw(preview) {
    if (preview !== undefined) this.preview = preview;
    const { ctx, canvas } = this;

    const dYaw = this.targetYaw - this.yaw;
    const dPitch = this.targetPitch - this.pitch;
    if (Math.abs(dYaw) > 0.0004 || Math.abs(dPitch) > 0.0004) {
      const speed = this.isOrbiting ? 0.42 : 0.18;
      this.yaw += dYaw * speed;
      this.pitch += dPitch * speed;
      this.updateHudLabels();
    } else {
      this.yaw = this.targetYaw;
      this.pitch = this.targetPitch;
    }

    this.computeVisualPositions();

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    ctx.translate(cx + this.camX, cy + this.camY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-cx, -cy);

    if (this.mode === '2d') {
      ctx.fillStyle = COLOR.floorA;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      this.draw2D();
    } else {
      this.drawIso();
      if (this.isOrbiting) this.drawWorldSphereGuide();
    }

    this.drawCrowdRadar();
    this.drawLabels();
    ctx.restore();

    if (this.mode === 'iso') {
      this.drawOrbitGizmo();
    }
  }

  drawWorldSphereGuide() {
    const { ctx, grid } = this;
    const cx = grid.cols / 2;
    const cy = grid.rows / 2;
    const r = Math.hypot(grid.cols, grid.rows) * 0.54 * this.tw * Math.SQRT2;
    const [sx, sy] = this.P(cx, cy, this.wallH * 0.4);

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, r, r * Math.sin(this.pitch), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawOrbitGizmo() {
    const { ctx } = this;
    const { x: gx, y: gy, r } = this.gizmoCenter;
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const sinP = Math.sin(this.pitch);
    const cosP = Math.cos(this.pitch);

    ctx.save();
    ctx.fillStyle = 'rgba(7, 20, 32, 0.86)';
    ctx.strokeStyle = this.isOrbiting ? '#FACC15' : '#2b5c84';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(gx, gy, r * 0.88, r * 0.88 * sinP, 0, 0, Math.PI * 2);
    ctx.stroke();

    const axes = [
      { label: 'X', dx: 1, dy: 0, dz: 0, color: '#EF4444' },
      { label: 'Y', dx: 0, dy: 1, dz: 0, color: '#22C55E' },
      { label: 'Z', dx: 0, dy: 0, dz: 1, color: '#38BDF8' }
    ];

    for (const ax of axes) {
      const rx = ax.dx * cosY - ax.dy * sinY;
      const ry = ax.dx * sinY + ax.dy * cosY;
      const ex = gx + rx * (r * 0.72);
      const ey = gy + (ry * sinP - ax.dz * cosP) * (r * 0.72);

      ctx.strokeStyle = ax.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.fillStyle = ax.color;
      ctx.font = `800 9px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ax.label, ex + (ex - gx) * 0.22, ey + (ey - gy) * 0.22);
    }

    ctx.fillStyle = '#8aa0b4';
    ctx.font = `700 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('CLIC DER: GIRAR | SHIFT: MOVER', gx - 18, gy + r + 12);
    ctx.restore();
  }

  personColor(p) {
    return p.state === STATE.WAITING ? COLOR.waiting : (!p.path ? COLOR.trapped : COLOR.evacuating);
  }

  heatColor(heat) {
    const alpha = Math.min(0.75, heat * 0.14);
    return heat < 4 ? `rgba(250, 204, 21, ${alpha})` : `rgba(239, 68, 68, ${alpha})`;
  }

  centralCell(cells) {
    const mx = cells.reduce((sum, c) => sum + c.x, 0) / cells.length;
    const my = cells.reduce((sum, c) => sum + c.y, 0) / cells.length;
    return cells.reduce((best, c) =>
      Math.hypot(c.x - mx, c.y - my) < Math.hypot(best.x - mx, best.y - my) ? c : best
    );
  }

  doorLabels() {
    if (this.labelCache.version !== this.grid.version) {
      this.labelCache = {
        version: this.grid.version,
        doors: findGroups(this.grid, CELL.DOOR).map((group, i) => ({
          text: `P${i + 1}`,
          ...this.centralCell(group.cells)
        }))
      };
    }
    return this.labelCache.doors;
  }

  drawLabels() {
    if (!this.showLabels) return;
    for (const exit of this.engine.exits) {
      const c = this.centralCell(exit.cells);
      this.pill(c.x, c.y, `S${exit.id + 1}`, COLOR.exit, true);
    }
    for (const door of this.doorLabels()) {
      this.pill(door.x, door.y, door.text, COLOR.door, false);
    }
  }

  pill(gx, gy, text, color, isExit = false) {
    const { ctx } = this;
    const iso = this.mode === 'iso';
    const size = iso ? Math.max(10, Math.round(this.tw * 0.76)) : Math.max(10, Math.round(this.cellSize * 0.5));
    const [baseX, baseY] = iso
      ? this.P(gx + 0.5, gy + 0.5, this.tw * 0.25)
      : [(gx + 0.5) * this.cellSize, (gy + 0.5) * this.cellSize];
    const [x, y] = iso
      ? this.P(gx + 0.5, gy + 0.5, this.tw * 1.95)
      : [baseX, baseY];

    ctx.save();
    ctx.font = `700 ${size}px ${FONT}`;
    const w = Math.max(size * 1.85, ctx.measureText(text).width + size * 0.9);
    const h = size * 1.55;
    const cut = 4;

    if (iso) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(x, y + h / 2);
      ctx.stroke();
    }

    const x0 = x - w / 2, y0 = y - h / 2, x1 = x + w / 2, y1 = y + h / 2;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.beginPath();
    ctx.moveTo(x0 + cut + 3, y0 + 3);
    ctx.lineTo(x1 + 3, y0 + 3);
    ctx.lineTo(x1 + 3, y1 - cut + 3);
    ctx.lineTo(x1 - cut + 3, y1 + 3);
    ctx.lineTo(x0 + 3, y1 + 3);
    ctx.lineTo(x0 + 3, y0 + cut + 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isExit ? '#082e1a' : '#332405';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0 + cut, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x1, y1 - cut);
    ctx.lineTo(x1 - cut, y1);
    ctx.lineTo(x0, y1);
    ctx.lineTo(x0, y0 + cut);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  isoPolygonRing(cx, cy, rx, ry, sides = 8, rotation = 0) {
    const { ctx } = this;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rotation + (i * Math.PI * 2) / sides;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  worldPolygonRing(cx, cy, radiusCells, sides = 8, rotation = 0) {
    const { ctx } = this;
    const r = radiusCells / Math.cos(Math.PI / sides);
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rotation + (i * Math.PI * 2) / sides;
      const [px, py] = this.P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.5);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  drawCrowdRadar() {
    const { ctx, engine, canvas } = this;

    if (engine.state !== 'running' && engine.state !== 'paused') {
      this.lockedTarget = null;
      this.smoothRadar = null;
      return;
    }

    const active = this.visualPersons || [];
    if (active.length < 3) {
      this.lockedTarget = null;
      this.smoothRadar = null;
      return;
    }

    const radiusCells = 1.65;
    const now = performance.now();

    let bestCluster = null;
    let bestScore = -1;

    for (let i = 0; i < active.length; i++) {
      const p = active[i];
      let count = 0;
      let sumX = 0;
      let sumY = 0;
      let slowCount = 0;

      for (let j = 0; j < active.length; j++) {
        const q = active[j];
        if (Math.hypot(q.vx - p.vx, q.vy - p.vy) <= radiusCells) {
          count++;
          sumX += q.vx;
          sumY += q.vy;
          if (!q.person.moving || q.person.state === STATE.WAITING) slowCount++;
        }
      }

      if (count >= 3) {
        const score = count + slowCount * 0.45;
        if (score > bestScore) {
          bestScore = score;
          bestCluster = { x: sumX / count, y: sumY / count, count, score };
        }
      }
    }

    if (!bestCluster) {
      this.lockedTarget = null;
      this.smoothRadar = null;
      return;
    }

    if (!this.lockedTarget) {
      this.lockedTarget = bestCluster;
      this.lastTargetSwitch = now;
    } else {
      let currentCount = 0;
      let curSumX = 0;
      let curSumY = 0;
      for (const q of active) {
        if (Math.hypot(q.vx - this.lockedTarget.x, q.vy - this.lockedTarget.y) <= radiusCells) {
          currentCount++;
          curSumX += q.vx;
          curSumY += q.vy;
        }
      }

      const distToBest = Math.hypot(bestCluster.x - this.lockedTarget.x, bestCluster.y - this.lockedTarget.y);

      if (distToBest < 2.2 && currentCount >= 3) {
        this.lockedTarget = { x: curSumX / currentCount, y: curSumY / currentCount, count: currentCount };
      } else if (
        currentCount < 3 ||
        (bestCluster.count >= currentCount + 2 && now - this.lastTargetSwitch > 320)
      ) {
        this.lockedTarget = bestCluster;
        this.lastTargetSwitch = now;
      } else {
        this.lockedTarget.count = currentCount;
      }
    }

    if (!this.smoothRadar) {
      this.smoothRadar = { x: this.lockedTarget.x, y: this.lockedTarget.y };
    } else {
      const dx = this.lockedTarget.x - this.smoothRadar.x;
      const dy = this.lockedTarget.y - this.smoothRadar.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.08) {
        this.smoothRadar.x = this.lockedTarget.x;
        this.smoothRadar.y = this.lockedTarget.y;
      } else {
        const step = Math.max(0.22, dist * 0.38);
        this.smoothRadar.x += (dx / dist) * Math.min(dist, step);
        this.smoothRadar.y += (dy / dist) * Math.min(dist, step);
      }
    }

    const cx = this.smoothRadar.x;
    const cy = this.smoothRadar.y;

    let exactCount = 0;
    for (const q of active) {
      if (Math.hypot(q.vx - cx, q.vy - cy) <= radiusCells) {
        exactCount++;
      }
    }
    if (exactCount < 2) return;

    let zoneTag = '';
    for (const d of this.doorLabels()) {
      if (Math.hypot(cx - (d.x + 0.5), cy - (d.y + 0.5)) <= 2.2) {
        zoneTag = `[${d.text}] `;
        break;
      }
    }
    if (!zoneTag) {
      for (const ex of engine.exits) {
        const c = this.centralCell(ex.cells);
        if (Math.hypot(cx - (c.x + 0.5), cy - (c.y + 0.5)) <= 2.2) {
          zoneTag = `[S${ex.id + 1}] `;
          break;
        }
      }
    }

    ctx.save();
    if (this.mode === 'iso') {
      const [sx, sy] = this.P(cx, cy, 0.5);
      const rot = (now / 1400) % (Math.PI * 2);

      this.worldPolygonRing(cx, cy, radiusCells, 8, rot);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.stroke();

      this.worldPolygonRing(cx, cy, radiusCells * 0.72, 8, -rot);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const screenRy = radiusCells * this.tw * Math.SQRT2 * Math.sin(this.pitch);
      const labelText = `${zoneTag}PERSONAS: ${exactCount}`;
      ctx.font = `700 11px ${FONT}`;
      const textW = ctx.measureText(labelText).width;
      const boxW = textW + 22;
      const boxH = 24;

      const rawBx = sx - boxW / 2;
      const rawBy = sy - screenRy - 34;
      const bx = Math.max(8, Math.min(canvas.width - boxW - 8, rawBx));
      const by = Math.max(8, Math.min(canvas.height - boxH - 8, rawBy));

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy - screenRy);
      ctx.lineTo(bx + boxW / 2, by + boxH);
      ctx.stroke();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(bx + 3, by + 3, boxW, boxH);

      ctx.fillStyle = '#061522';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, bx + boxW / 2, by + boxH / 2 + 0.5);
    }
    ctx.restore();
  }

  draw2D() {
    const { ctx, grid, engine, cellSize: s } = this;
    ctx.strokeStyle = COLOR.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= grid.cols; x++) {
      ctx.moveTo(x * s + 0.5, 0);
      ctx.lineTo(x * s + 0.5, grid.rows * s);
    }
    for (let y = 0; y <= grid.rows; y++) {
      ctx.moveTo(0, y * s + 0.5);
      ctx.lineTo(grid.cols * s, y * s + 0.5);
    }
    ctx.stroke();

    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const type = grid.getCell(x, y);
        const heat = engine.heat[y * grid.cols + x];
        if (this.showHeat && heat > 0.05) {
          ctx.fillStyle = this.heatColor(heat);
          ctx.fillRect(x * s, y * s, s, s);
        }
        if (type === CELL.EMPTY) continue;
        ctx.fillStyle =
          type === CELL.WALL ? COLOR.wall2d :
          type === CELL.DOOR ? COLOR.door :
          type === CELL.EXIT ? COLOR.exit : COLOR.obstacle;
        if (type === CELL.OBSTACLE) ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
        else ctx.fillRect(x * s + 1, y * s + 1, s - 1, s - 1);
      }
    }

    if (this.showPaths) {
      ctx.strokeStyle = COLOR.path;
      ctx.lineWidth = 1.5;
      for (const p of engine.persons) {
        if (p.state !== STATE.EVACUATING || !p.path) continue;
        ctx.beginPath();
        ctx.moveTo(p.drawX * s, p.drawY * s);
        for (let i = p.pathIndex; i < p.path.length; i++) {
          ctx.lineTo((p.path[i].x + 0.5) * s, (p.path[i].y + 0.5) * s);
        }
        ctx.stroke();
      }
    }

    for (const item of this.visualPersons || []) {
      const p = item.person;
      const px = item.vx * s, py = item.vy * s, r = s * 0.32;
      ctx.fillStyle = this.personColor(p);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py - r);
      ctx.lineTo(px + r, py);
      ctx.lineTo(px, py + r);
      ctx.lineTo(px - r, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (this.preview && !this.isPanning) {
      const r = this.preview;
      const x1 = Math.min(r.x1, r.x2), x2 = Math.max(r.x1, r.x2);
      const y1 = Math.min(r.y1, r.y2), y2 = Math.max(r.y1, r.y2);
      ctx.strokeStyle = COLOR.preview;
      ctx.lineWidth = 2;
      ctx.strokeRect(x1 * s + 1.5, y1 * s + 1.5, (x2 - x1 + 1) * s - 3, (y2 - y1 + 1) * s - 3);
    }
  }

  polygon(points, fill, stroke, lineWidth = 1) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  floorTile(x, y, fill, stroke, inset = 0) {
    const p0 = this.P(x + inset, y + inset);
    const p1 = this.P(x + 1 - inset, y + inset);
    const p2 = this.P(x + 1 - inset, y + 1 - inset);
    const p3 = this.P(x + inset, y + 1 - inset);
    this.polygon([p0, p1, p2, p3], fill, stroke, 0.8);
  }

  drawBaseSlab() {
    const { cols, rows } = this.grid;
    const slabDepth = -Math.max(9, Math.round(this.tw * 0.6));
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);

    this.polygon(
      [
        this.P(0, 0, slabDepth - 4),
        this.P(cols, 0, slabDepth - 4),
        this.P(cols, rows, slabDepth - 4),
        this.P(0, rows, slabDepth - 4)
      ],
      'rgba(0, 0, 0, 0.58)',
      null
    );

    if (cosY >= 0) {
      this.polygon(
        [this.P(0, rows, 0), this.P(cols, rows, 0), this.P(cols, rows, slabDepth), this.P(0, rows, slabDepth)],
        COLOR.slabNS,
        '#09131c',
        1
      );
    } else {
      this.polygon(
        [this.P(0, 0, 0), this.P(cols, 0, 0), this.P(cols, 0, slabDepth), this.P(0, 0, slabDepth)],
        COLOR.slabNS,
        '#09131c',
        1
      );
    }

    if (sinY >= 0) {
      this.polygon(
        [this.P(cols, 0, 0), this.P(cols, rows, 0), this.P(cols, rows, slabDepth), this.P(cols, 0, slabDepth)],
        COLOR.slabEW,
        '#09131c',
        1
      );
    } else {
      this.polygon(
        [this.P(0, 0, 0), this.P(0, rows, 0), this.P(0, rows, slabDepth), this.P(0, 0, slabDepth)],
        COLOR.slabEW,
        '#09131c',
        1
      );
    }
  }

  drawWall3D(x, y, height) {
    const { grid } = this;
    const hasN = grid.inBounds(x, y - 1) && grid.getCell(x, y - 1) === CELL.WALL;
    const hasS = grid.inBounds(x, y + 1) && grid.getCell(x, y + 1) === CELL.WALL;
    const hasW = grid.inBounds(x - 1, y) && grid.getCell(x - 1, y) === CELL.WALL;
    const hasE = grid.inBounds(x + 1, y) && grid.getCell(x + 1, y) === CELL.WALL;

    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const plinthH = height * 0.26;
    const capH = height + Math.max(2, this.tw * 0.14);

    if (cosY >= 0 && !hasS) {
      const b0 = this.P(x, y + 1, 0), b1 = this.P(x + 1, y + 1, 0);
      const m0 = this.P(x, y + 1, plinthH), m1 = this.P(x + 1, y + 1, plinthH);
      const t0 = this.P(x, y + 1, height), t1 = this.P(x + 1, y + 1, height);
      this.polygon([b0, b1, m1, m0], COLOR.wallNSBase, 'rgba(9,19,28,0.5)', 0.8);
      this.polygon([m0, m1, t1, t0], COLOR.wallNS, 'rgba(9,19,28,0.5)', 0.8);
    } else if (cosY < 0 && !hasN) {
      const b0 = this.P(x, y, 0), b1 = this.P(x + 1, y, 0);
      const m0 = this.P(x, y, plinthH), m1 = this.P(x + 1, y, plinthH);
      const t0 = this.P(x, y, height), t1 = this.P(x + 1, y, height);
      this.polygon([b0, b1, m1, m0], COLOR.wallNSBase, 'rgba(9,19,28,0.5)', 0.8);
      this.polygon([m0, m1, t1, t0], COLOR.wallNS, 'rgba(9,19,28,0.5)', 0.8);
    }

    if (sinY >= 0 && !hasE) {
      const b0 = this.P(x + 1, y, 0), b1 = this.P(x + 1, y + 1, 0);
      const m0 = this.P(x + 1, y, plinthH), m1 = this.P(x + 1, y + 1, plinthH);
      const t0 = this.P(x + 1, y, height), t1 = this.P(x + 1, y + 1, height);
      this.polygon([b0, b1, m1, m0], COLOR.wallEWBase, 'rgba(9,19,28,0.6)', 0.8);
      this.polygon([m0, m1, t1, t0], COLOR.wallEW, 'rgba(9,19,28,0.6)', 0.8);
    } else if (sinY < 0 && !hasW) {
      const b0 = this.P(x, y, 0), b1 = this.P(x, y + 1, 0);
      const m0 = this.P(x, y, plinthH), m1 = this.P(x, y + 1, plinthH);
      const t0 = this.P(x, y, height), t1 = this.P(x, y + 1, height);
      this.polygon([b0, b1, m1, m0], COLOR.wallEWBase, 'rgba(9,19,28,0.6)', 0.8);
      this.polygon([m0, m1, t1, t0], COLOR.wallEW, 'rgba(9,19,28,0.6)', 0.8);
    }

    const t00 = this.P(x, y, height);
    const t10 = this.P(x + 1, y, height);
    const t11 = this.P(x + 1, y + 1, height);
    const t01 = this.P(x, y + 1, height);
    this.polygon([t00, t10, t11, t01], COLOR.wallTop, 'rgba(100, 116, 139, 0.3)', 0.6);

    const inN = hasN ? 0 : 0.16;
    const inS = hasS ? 0 : 0.16;
    const inW = hasW ? 0 : 0.16;
    const inE = hasE ? 0 : 0.16;

    const x0 = x + inW, x1 = x + 1 - inE;
    const y0 = y + inN, y1 = y + 1 - inS;

    const c00 = this.P(x0, y0, capH), c10 = this.P(x1, y0, capH);
    const c11 = this.P(x1, y1, capH), c01 = this.P(x0, y1, capH);
    const b00 = this.P(x0, y0, height), b10 = this.P(x1, y0, height);
    const b11 = this.P(x1, y1, height), b01 = this.P(x0, y1, height);

    if (cosY >= 0) this.polygon([b01, b11, c11, c01], '#94A3B8', null);
    else this.polygon([b00, b10, c10, c00], '#94A3B8', null);

    if (sinY >= 0) this.polygon([b10, b11, c11, c10], '#64748B', null);
    else this.polygon([b00, b01, c01, c00], '#64748B', null);

    this.polygon([c00, c10, c11, c01], COLOR.wallCap, 'rgba(255,255,255,0.45)', 0.7);
  }

  lowStepBlock(x, y, height, c, inset = 0) {
    const x0 = x + inset, y0 = y + inset, x1 = x + 1 - inset, y1 = y + 1 - inset;
    const edge = 'rgba(9, 19, 28, 0.6)';
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);

    if (cosY >= 0) {
      this.polygon([this.P(x0, y1, 0), this.P(x1, y1, 0), this.P(x1, y1, height), this.P(x0, y1, height)], c.left, edge, 0.8);
    } else {
      this.polygon([this.P(x0, y0, 0), this.P(x1, y0, 0), this.P(x1, y0, height), this.P(x0, y0, height)], c.left, edge, 0.8);
    }

    if (sinY >= 0) {
      this.polygon([this.P(x1, y0, 0), this.P(x1, y1, 0), this.P(x1, y1, height), this.P(x1, y0, height)], c.right, edge, 0.8);
    } else {
      this.polygon([this.P(x0, y0, 0), this.P(x0, y1, 0), this.P(x0, y1, height), this.P(x0, y0, height)], c.right, edge, 0.8);
    }

    this.polygon(
      [this.P(x0, y0, height), this.P(x1, y0, height), this.P(x1, y1, height), this.P(x0, y1, height)],
      c.top,
      edge,
      0.8
    );
  }

  lowPolyObstacle(x, y, height) {
    const pad = 0.12;
    const topPad = 0.26;
    const edge = 'rgba(20, 5, 5, 0.75)';
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);

    const b00 = this.P(x + pad, y + pad, 0);
    const b10 = this.P(x + 1 - pad, y + pad, 0);
    const b11 = this.P(x + 1 - pad, y + 1 - pad, 0);
    const b01 = this.P(x + pad, y + 1 - pad, 0);

    const t00 = this.P(x + topPad, y + topPad, height);
    const t10 = this.P(x + 1 - topPad, y + topPad, height);
    const t11 = this.P(x + 1 - topPad, y + 1 - topPad, height);
    const t01 = this.P(x + topPad, y + 1 - topPad, height);

    if (cosY >= 0) this.polygon([b01, b11, t11, t01], COLOR.obsNS, edge, 0.9);
    else this.polygon([b00, b10, t10, t00], COLOR.obsNS, edge, 0.9);

    if (sinY >= 0) this.polygon([b10, b11, t11, t10], COLOR.obsEW, edge, 0.9);
    else this.polygon([b00, b01, t01, t00], COLOR.obsEW, edge, 0.9);

    this.polygon([t00, t10, t11, t01], COLOR.obsTopA, edge, 0.9);
  }

  drawLowPolyGlow(x, y, hexColor, scale = 1.6, alpha = 0.35) {
    const { ctx, tw } = this;
    const [sx, sy] = this.P(x + 0.5, y + 0.5);
    const rx = tw * scale;
    const ry = rx * Math.sin(this.pitch);

    ctx.save();
    ctx.fillStyle = hexColor;
    ctx.globalAlpha = alpha * 0.45;
    this.isoPolygonRing(sx, sy, rx, ry, 8, this.yaw);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.85;
    this.isoPolygonRing(sx, sy, rx * 0.62, ry * 0.62, 8, this.yaw);
    ctx.fill();
    ctx.restore();
  }

  drawPersonIso(p, vx = p.drawX, vy = p.drawY) {
    const { ctx, tw } = this;
    const [sx, sy] = this.P(vx, vy);
    const stride = p.moving ? Math.sin(p.distance * Math.PI * 3.2) * tw * 0.14 : 0;
    const bob = p.moving ? Math.abs(Math.cos(p.distance * Math.PI * 3.2)) * tw * 0.08 : 0;

    let cLight, cMid, cDark, headLight, headMid;
    if (p.state === STATE.WAITING) {
      cLight = '#FEF08A'; cMid = '#FACC15'; cDark = '#CA8A04';
      headLight = '#FFFBEB'; headMid = '#FDE68A';
    } else if (!p.path) {
      cLight = '#FCA5A5'; cMid = '#EF4444'; cDark = '#991B1B';
      headLight = '#FEE2E2'; headMid = '#FCA5A5';
    } else {
      cLight = '#7DD3FC'; cMid = '#38BDF8'; cDark = '#0284C7';
      headLight = '#E0F2FE'; headMid = '#BAE6FD';
    }

    const stroke = 'rgba(5, 12, 20, 0.85)';

    ctx.save();
    this.isoPolygonRing(sx, sy, tw * 0.36, tw * 0.36 * Math.sin(this.pitch), 6, 0);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fill();

    const legW = Math.max(2, tw * 0.13);
    const legH = Math.max(3, tw * 0.32);
    ctx.fillStyle = cDark;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.8;
    ctx.fillRect(sx - legW - 0.5, sy - legH + stride * 0.5, legW, legH);
    ctx.strokeRect(sx - legW - 0.5, sy - legH + stride * 0.5, legW, legH);

    ctx.fillStyle = cMid;
    ctx.fillRect(sx + 0.5, sy - legH - stride * 0.5, legW, legH);
    ctx.strokeRect(sx + 0.5, sy - legH - stride * 0.5, legW, legH);

    const waistY = sy - tw * 0.26 - bob;
    const shoulderY = sy - tw * 0.78 - bob;
    const wWaist = tw * 0.22;
    const wShoulder = tw * 0.30;

    this.polygon(
      [
        [sx - wShoulder, shoulderY],
        [sx, shoulderY + tw * 0.08],
        [sx, waistY + tw * 0.06],
        [sx - wWaist, waistY]
      ],
      cMid,
      stroke,
      0.85
    );
    this.polygon(
      [
        [sx, shoulderY + tw * 0.08],
        [sx + wShoulder, shoulderY],
        [sx + wWaist, waistY],
        [sx, waistY + tw * 0.06]
      ],
      cDark,
      stroke,
      0.85
    );
    this.polygon(
      [
        [sx, shoulderY - tw * 0.07],
        [sx + wShoulder, shoulderY],
        [sx, shoulderY + tw * 0.08],
        [sx - wShoulder, shoulderY]
      ],
      cLight,
      stroke,
      0.85
    );

    const headY = sy - tw * 1.06 - bob;
    const hr = tw * 0.22;
    this.polygon(
      [
        [sx, headY - hr],
        [sx + hr, headY - hr * 0.2],
        [sx, headY + hr * 0.3],
        [sx - hr, headY - hr * 0.2]
      ],
      headLight,
      stroke,
      0.85
    );
    this.polygon(
      [
        [sx - hr, headY - hr * 0.2],
        [sx, headY + hr * 0.3],
        [sx, headY + hr * 1.05],
        [sx - hr * 0.85, headY + hr * 0.6]
      ],
      headMid,
      stroke,
      0.85
    );
    this.polygon(
      [
        [sx, headY + hr * 0.3],
        [sx + hr, headY - hr * 0.2],
        [sx + hr * 0.85, headY + hr * 0.6],
        [sx, headY + hr * 1.05]
      ],
      cLight,
      stroke,
      0.85
    );
    ctx.restore();
  }

  drawIso() {
    const { ctx, grid, engine } = this;
    const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 280);
    const depthItems = [];

    this.drawBaseSlab();

    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const fill = (x + y) % 2 === 0 ? COLOR.floorA : COLOR.floorB;
        this.floorTile(x, y, fill, COLOR.line);
      }
    }

    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const type = grid.getCell(x, y);
        const heat = engine.heat[y * grid.cols + x];
        if (this.showHeat && heat > 0.05) {
          this.floorTile(x, y, this.heatColor(heat), null);
        }

        if (type === CELL.WALL || type === CELL.OBSTACLE) {
          depthItems.push({ d: this.depthOf(x + 0.5, y + 0.5), x, y, type });
          continue;
        }

        if (type === CELL.DOOR) {
          this.drawLowPolyGlow(x, y, '#FACC15', 1.7, 0.38);
          this.lowStepBlock(
            x, y, Math.max(2, this.wallH * 0.14),
            { top: '#FDE047', left: '#EAB308', right: '#CA8A04' },
            0.06
          );
        } else if (type === CELL.EXIT) {
          this.drawLowPolyGlow(x, y, '#22C55E', 1.95, 0.45 * pulse);
          this.lowStepBlock(
            x, y, Math.max(3, this.wallH * 0.16),
            { top: '#4ADE80', left: '#22C55E', right: '#15803D' },
            0.04
          );
        }
      }
    }

    if (this.showPaths) {
      ctx.strokeStyle = COLOR.path;
      ctx.lineWidth = 1.8;
      for (const p of engine.persons) {
        if (p.state !== STATE.EVACUATING || !p.path) continue;
        ctx.beginPath();
        ctx.moveTo(...this.P(p.drawX, p.drawY));
        for (let i = p.pathIndex; i < p.path.length; i++) {
          ctx.lineTo(...this.P(p.path[i].x + 0.5, p.path[i].y + 0.5));
        }
        ctx.stroke();
      }
    }

    if (this.preview && engine.state === 'idle' && !this.isOrbiting && !this.isPanning) {
      const r = this.preview;
      const x1 = Math.min(r.x1, r.x2), x2 = Math.max(r.x1, r.x2) + 1;
      const y1 = Math.min(r.y1, r.y2), y2 = Math.max(r.y1, r.y2) + 1;
      this.polygon(
        [this.P(x1, y1), this.P(x2, y1), this.P(x2, y2), this.P(x1, y2)],
        'rgba(250, 204, 21, 0.18)',
        COLOR.preview,
        2
      );
    }

    for (const item of this.visualPersons || []) {
      depthItems.push({
        d: this.depthOf(item.vx, item.vy),
        person: item.person,
        vx: item.vx,
        vy: item.vy
      });
    }
    depthItems.sort((a, b) => a.d - b.d);

    for (const item of depthItems) {
      if (item.person) {
        this.drawPersonIso(item.person, item.vx, item.vy);
      } else if (item.type === CELL.WALL) {
        this.drawWall3D(item.x, item.y, this.wallH);
      } else if (item.type === CELL.OBSTACLE) {
        this.lowPolyObstacle(item.x, item.y, this.wallH * 0.48);
      }
    }
  }
}
