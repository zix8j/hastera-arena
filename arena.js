// arena.js — لوحات الحلبة، التخصيص المتقدم، الإعدادات، والبوت الهادئ
(function () {
  const ROSTER = window.HASTERA_ROSTER || [];
  const CUSTOM = window.HASTERA_CUSTOM || { tops: [], pants: [], trims: [], hairs: [], hairColors: [], hats: [] };

  const STORAGE_KEYS = {
    brightness: "hastera_brightness_v1",
    layout: "hastera_layout_v1",
    custom: "hastera_custom_v1"
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  // 1) طبقة السطوع ونافذة الإعدادات
  function initBrightnessAndSettings() {
    let overlay = document.getElementById("brightnessOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "brightnessOverlay";
      document.body.appendChild(overlay);
    }

    const savedBrightness = Number(localStorage.getItem(STORAGE_KEYS.brightness) ?? 1);
    applyBrightness(savedBrightness);

    let modal = document.getElementById("settingsModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "settingsModal";
      modal.className = "settings-modal";
      modal.innerHTML = `
        <div class="settings-card">
          <div class="settings-row">
            <strong>الإعدادات</strong>
            <button type="button" class="settings-btn" id="closeSettingsBtn">إغلاق</button>
          </div>
          <div class="settings-row">
            <label for="brightnessRange">السطوع</label>
            <input id="brightnessRange" type="range" min="0.45" max="1.15" step="0.05" value="${savedBrightness}">
          </div>
          <div class="settings-row">
            <button type="button" class="settings-btn" id="toggleLayoutEditBtn">تعديل أماكن الأزرار</button>
            <button type="button" class="settings-btn" id="resetLayoutBtn">إعادة ضبط الأزرار</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    let banner = document.getElementById("layoutEditBanner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "layoutEditBanner";
      banner.className = "layout-edit-banner";
      banner.innerHTML = `
        <span>اسحب الأزرار والقير</span>
        <button type="button" class="settings-btn" id="doneLayoutEditBtn">حفظ وإنهاء</button>
      `;
      document.body.appendChild(banner);
    }

    const range = document.getElementById("brightnessRange");
    range?.addEventListener("input", () => {
      const val = Number(range.value);
      applyBrightness(val);
      localStorage.setItem(STORAGE_KEYS.brightness, String(val));
    });

    document.getElementById("closeSettingsBtn")?.addEventListener("click", () => {
      modal.classList.remove("open");
    });

    document.getElementById("toggleLayoutEditBtn")?.addEventListener("click", () => {
      modal.classList.remove("open");
      setLayoutEditMode(true);
    });

    document.getElementById("doneLayoutEditBtn")?.addEventListener("click", () => {
      setLayoutEditMode(false);
      saveCurrentLayout();
    });

    document.getElementById("resetLayoutBtn")?.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.layout);
      document.querySelectorAll(".draggable-ctrl").forEach((el) => {
        el.style.left = "";
        el.style.top = "";
        el.style.right = "";
        el.style.bottom = "";
        el.style.position = "";
      });
    });

    window.HasteraSettings = {
      open: () => modal.classList.add("open"),
      close: () => modal.classList.remove("open")
    };
  }

  function applyBrightness(val) {
    const clamped = Math.max(0.45, Math.min(1.15, val));
    const darkness = clamped < 1 ? Math.min(0.58, (1 - clamped) * 0.95) : 0;
    const overlay = document.getElementById("brightnessOverlay");
    if (overlay) {
      overlay.style.background = darkness > 0 ? `rgba(0, 0, 0, ${darkness.toFixed(2)})` : "rgba(0, 0, 0, 0)";
    }
    if (window.renderer) {
      window.renderer.toneMappingExposure = clamped;
    }
  }

  // 2) سحب الأزرار والقير وحفظ الإحداثيات
  let dragState = null;

  function setLayoutEditMode(enabled) {
    document.body.classList.toggle("layout-edit-mode", enabled);
    const targets = document.querySelectorAll("#joyBase, #joyStick, .ctrl-btn, .action-btn, [data-draggable='true']");
    targets.forEach((el) => el.classList.add("draggable-ctrl"));
  }

  function saveCurrentLayout() {
    const data = {};
    document.querySelectorAll(".draggable-ctrl").forEach((el, idx) => {
      const key = el.id || el.dataset.ctrlKey || `ctrl_${idx}`;
      const rect = el.getBoundingClientRect();
      data[key] = { left: Math.round(rect.left), top: Math.round(rect.top) };
    });
    saveJson(STORAGE_KEYS.layout, data);
  }

  function applySavedLayout() {
    const saved = loadJson(STORAGE_KEYS.layout, null);
    if (!saved) return;
    document.querySelectorAll(".draggable-ctrl").forEach((el, idx) => {
      const key = el.id || el.dataset.ctrlKey || `ctrl_${idx}`;
      const pos = saved[key];
      if (!pos) return;
      el.style.position = "fixed";
      el.style.left = `${pos.left}px`;
      el.style.top = `${pos.top}px`;
      el.style.right = "auto";
      el.style.bottom = "auto";
    });
  }

  document.addEventListener("pointerdown", (e) => {
    if (!document.body.classList.contains("layout-edit-mode")) return;
    const el = e.target.closest(".draggable-ctrl");
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.position = "fixed";
    el.style.right = "auto";
    el.style.bottom = "auto";
    dragState = {
      el,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top
    };
    el.setPointerCapture?.(e.pointerId);
  });

  document.addEventListener("pointermove", (e) => {
    if (!dragState) return;
    const x = Math.max(6, Math.min(window.innerWidth - 56, e.clientX - dragState.offsetX));
    const y = Math.max(6, Math.min(window.innerHeight - 56, e.clientY - dragState.offsetY));
    dragState.el.style.left = `${x}px`;
    dragState.el.style.top = `${y}px`;
  });

  document.addEventListener("pointerup", () => {
    if (!dragState) return;
    dragState = null;
    saveCurrentLayout();
  });

  // 3) لوحات صور المقاتلين داخل مشهد Three.js
  function buildArenaPosters(scene, THREE) {
    if (!scene || !THREE || !ROSTER.length) return [];
    const loader = new THREE.TextureLoader();
    const group = new THREE.Group();
    group.name = "hastera_posters";

    const radius = 14.5;
    const count = ROSTER.length;

    ROSTER.forEach((fighter, i) => {
      const angle = (i / count) * Math.PI * 2;
      const panel = new THREE.Group();

      const frameGeo = new THREE.BoxGeometry(3.4, 2.2, 0.16);
      const frameMat = new THREE.MeshStandardMaterial({
        color: fighter.accent || "#f59e0b",
        roughness: 0.45,
        metalness: 0.25
      });
      const frame = new THREE.Mesh(frameGeo, frameMat);
      panel.add(frame);

      const artMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
      const art = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.9), artMat);
      art.position.z = 0.095;
      panel.add(art);

      loader.load(
        fighter.src,
        (tex) => {
          if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
          artMat.map = tex;
          artMat.color.setHex(0xffffff);
          artMat.needsUpdate = true;
        },
        undefined,
        () => {
          artMat.color.set(fighter.accent || "#334155");
        }
      );

      panel.position.set(Math.cos(angle) * radius, 2.8, Math.sin(angle) * radius);
      panel.lookAt(0, 2.8, 0);
      group.add(panel);
    });

    scene.add(group);
    return group;
  }

  // 4) تطبيق الشعر، السروال المستقل، الملابس، والتطريز على Rig الشخصية
  function applyFighterCustomization(rig, THREE, cfg = {}) {
    if (!rig || !THREE) return;
    const top = CUSTOM.tops.find((t) => t.id === cfg.topId) || CUSTOM.tops[0] || { color: "#18181b", emissive: "#09090b" };
    const pants = CUSTOM.pants.find((p) => p.id === cfg.pantsId) || CUSTOM.pants[0] || { color: "#27272a" };
    const trimColor = cfg.trimColor || CUSTOM.trims[0] || "#facc15";
    const hairId = cfg.hairId || "none";
    const hairColor = cfg.hairColor || CUSTOM.hairColors[0] || "#111827";
    const hatId = cfg.hatId || "none";

    if (rig.outfitMat) {
      rig.outfitMat.color.set(top.color);
      if (rig.outfitMat.emissive && top.emissive) rig.outfitMat.emissive.set(top.emissive);
    }

    const pantsMat = new THREE.MeshStandardMaterial({ color: pants.color, roughness: 0.78 });
    [rig.legL, rig.legR].forEach((leg) => {
      if (!leg) return;
      leg.traverse((child) => {
        if (child.isMesh && child.userData?.isPants !== false) {
          child.material = pantsMat;
        }
      });
    });

    if (rig.trimMeshes) {
      rig.trimMeshes.forEach((m) => m.material?.color?.set(trimColor));
    }

    const head = rig.head || rig.root;
    if (!head) return;

    const oldGear = head.getObjectByName("hastera_custom_gear");
    if (oldGear) head.remove(oldGear);

    const gear = new THREE.Group();
    gear.name = "hastera_custom_gear";

    // الشعر (يُخفى إذا كانت الطاقية شماغ/غترة أو شتوية تغطي الرأس بالكامل)
    const coversHair = hatId === "ghutra" || hatId === "beanie";
    if (!coversHair && hairId !== "none") {
      const hMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
      if (hairId === "buzz") {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hMat);
        m.position.set(0, 0.06, 0);
        gear.add(m);
      } else if (hairId === "spiky") {
        for (let i = 0; i < 6; i++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), hMat);
          const a = (i / 6) * Math.PI * 2;
          spike.position.set(Math.cos(a) * 0.16, 0.34, Math.sin(a) * 0.16);
          spike.rotation.z = -Math.cos(a) * 0.45;
          spike.rotation.x = Math.sin(a) * 0.45;
          gear.add(spike);
        }
      } else if (hairId === "curly") {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), hMat);
        puff.position.set(0, 0.16, -0.02);
        gear.add(puff);
      } else if (hairId === "fade") {
        const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.26, 0.18, 14), hMat);
        topCap.position.set(0, 0.27, 0);
        gear.add(topCap);
      }
    }

    // الطواقي وأغطية الرأس
    if (hatId === "cap") {
      const mat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.65 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
      dome.position.set(0, 0.08, 0);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.24), mat);
      brim.position.set(0, 0.11, 0.32);
      gear.add(dome, brim);
    } else if (hatId === "beanie") {
      const mat = new THREE.MeshStandardMaterial({ color: top.color, roughness: 0.9 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), mat);
      dome.scale.set(1, 0.85, 1);
      dome.position.set(0, 0.12, 0);
      gear.add(dome);
    } else if (hatId === "ghutra") {
      const mat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.85 });
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.72), mat);
      cloth.position.set(0, 0.02, -0.05);
      gear.add(cloth);
    } else if (hatId === "visor") {
      const mat = new THREE.MeshStandardMaterial({ color: "#0f172a", metalness: 0.6, roughness: 0.25 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.12), mat);
      bar.position.set(0, 0.04, 0.31);
      gear.add(bar);
    } else if (hatId === "bandana") {
      const mat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.7 });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.11, 16, 1, true), mat);
      band.position.set(0, 0.14, 0);
      gear.add(band);
    }

    head.add(gear);
  }

  // 5) بوت هادئ بدون ركض وبسرعة مشي مخففة
  window.botInput = function botInput(bot, target) {
    if (!bot || !target) {
      return { joyX: 0, joyY: 0, sprint: false, block: false };
    }
    const dx = target.x - bot.x;
    const dz = target.z - bot.z;
    const dist = Math.hypot(dx, dz) || 1;
    const enemyAttacking = Boolean(target.atkTimer && target.atkTimer > 12 && dist < 1.9);
    const ctrl = {
      joyX: (dx / dist) * 0.35,
      joyY: (dz / dist) * 0.35,
      sprint: false,
      block: enemyAttacking && Math.random() < 0.1
    };
    if (dist < 1.8) {
      ctrl.joyX = 0;
      ctrl.joyY = 0;
    }
    if (!ctrl.block && dist < 1.8 && bot.cd === 0 && Math.random() < 0.015 && typeof window.attack === "function") {
      bot.yaw = Math.atan2(dx, dz);
      window.attack(bot, Math.random() < 0.75 ? "punch" : "push");
    }
    return ctrl;
  };

  window.HasteraArena = {
    buildArenaPosters,
    applyFighterCustomization,
    loadCustom: () => loadJson(STORAGE_KEYS.custom, {}),
    saveCustom: (val) => saveJson(STORAGE_KEYS.custom, val)
  };

  window.addEventListener("DOMContentLoaded", () => {
    initBrightnessAndSettings();
    applySavedLayout();
  });
})();
