// human-rig.js — بناء شخصية بشرية بمنحنيات عضوية وتخصيص مستقل (بدون كور أو أسطوانات)
(function () {
  const CUSTOM = window.HASTERA_CUSTOM || {
    tops: [],
    pants: [],
    trims: [],
    hairs: [],
    hairColors: [],
    hats: []
  };

  function createHeadShape(THREE) {
    // بروفيل جانبي منحني للرأس والفك والرقبة عبر LatheGeometry
    const pts = [
      new THREE.Vector2(0.001, -0.46),
      new THREE.Vector2(0.14, -0.44),
      new THREE.Vector2(0.16, -0.30),
      new THREE.Vector2(0.24, -0.18),
      new THREE.Vector2(0.27, -0.02),
      new THREE.Vector2(0.25, 0.16),
      new THREE.Vector2(0.18, 0.29),
      new THREE.Vector2(0.001, 0.34)
    ];
    const geo = new THREE.LatheGeometry(pts, 28);
    geo.scale(0.92, 1.06, 1.04);
    geo.computeVertexNormals();
    return geo;
  }

  function createTorsoShape(THREE) {
    // جذع منحني بأكتاف أعرض وخصر أضيق
    const shape = new THREE.Shape();
    shape.moveTo(-0.24, -0.42);
    shape.bezierCurveTo(-0.34, -0.15, -0.44, 0.18, -0.38, 0.38);
    shape.quadraticCurveTo(0, 0.46, 0.38, 0.38);
    shape.bezierCurveTo(0.44, 0.18, 0.34, -0.15, 0.24, -0.42);
    shape.quadraticCurveTo(0, -0.48, -0.24, -0.42);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 5,
      curveSegments: 16
    });
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }

  function createLimbGeometry(THREE, topW, midW, botW, len) {
    // ذراع أو ساق منحنية بدون مظهر أسطواني حاد
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -len * 0.48, 0.03),
      new THREE.Vector3(0, -len, -0.02)
    ]);
    const geo = new THREE.TubeGeometry(curve, 14, 1, 14, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = Math.min(1, Math.max(0, -y / len));
      const profile = t < 0.5
        ? topW + (midW - topW) * (t * 2)
        : midW + (botW - midW) * ((t - 0.5) * 2);
      pos.setX(i, pos.getX(i) * profile);
      pos.setZ(i, pos.getZ(i) * profile * 1.12);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createHairStrands(THREE, hairId, mat) {
    const group = new THREE.Group();
    group.name = "human_hair_group";
    if (!hairId || hairId === "none") return group;

    const specs = hairId === "spiky"
      ? [
          [[-0.14, 0.24, 0.06], [-0.22, 0.36, 0.14], [-0.26, 0.46, 0.18]],
          [[0.0, 0.28, 0.08], [0.0, 0.42, 0.16], [0.02, 0.53, 0.2]],
          [[0.14, 0.24, 0.06], [0.22, 0.36, 0.14], [0.26, 0.46, 0.18]],
          [[-0.16, 0.2, -0.08], [-0.24, 0.32, -0.14], [-0.28, 0.42, -0.18]],
          [[0.16, 0.2, -0.08], [0.24, 0.32, -0.14], [0.28, 0.42, -0.18]]
        ]
      : hairId === "curly"
      ? [
          [[-0.2, 0.18, 0.1], [-0.27, 0.29, 0.12], [-0.21, 0.38, 0.05]],
          [[-0.06, 0.25, 0.14], [-0.08, 0.39, 0.16], [0.02, 0.44, 0.08]],
          [[0.14, 0.22, 0.12], [0.24, 0.34, 0.12], [0.2, 0.42, 0.02]],
          [[-0.18, 0.14, -0.14], [-0.24, 0.28, -0.18], [-0.12, 0.38, -0.16]],
          [[0.12, 0.16, -0.15], [0.2, 0.3, -0.18], [0.08, 0.39, -0.15]]
        ]
      : [
          [[-0.18, 0.18, 0.08], [-0.2, 0.29, 0.02], [-0.14, 0.33, -0.12]],
          [[0.0, 0.24, 0.12], [0.0, 0.34, 0.0], [0.0, 0.35, -0.16]],
          [[0.18, 0.18, 0.08], [0.2, 0.29, 0.02], [0.14, 0.33, -0.12]]
        ];

    const radius = hairId === "buzz" ? 0.045 : hairId === "curly" ? 0.085 : 0.065;
    specs.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      const geo = new THREE.TubeGeometry(curve, 10, radius, 10, false);
      group.add(new THREE.Mesh(geo, mat));
    });
    return group;
  }

  function createHatMesh(THREE, hatId, topColor, trimColor) {
    const group = new THREE.Group();
    group.name = "human_hat_group";
    if (!hatId || hatId === "none") return group;

    if (hatId === "cap") {
      const mat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.62 });
      const dome = new THREE.Mesh(createHeadShape(THREE), mat);
      dome.scale.set(1.04, 0.56, 1.05);
      dome.position.set(0, 0.19, -0.02);

      const brimShape = new THREE.Shape();
      brimShape.moveTo(-0.18, 0);
      brimShape.quadraticCurveTo(0, 0.08, 0.18, 0);
      brimShape.lineTo(0.14, 0.24);
      brimShape.quadraticCurveTo(0, 0.29, -0.14, 0.24);
      brimShape.closePath();

      const brim = new THREE.Mesh(
        new THREE.ExtrudeGeometry(brimShape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 }),
        mat
      );
      brim.rotation.x = Math.PI / 2 + 0.12;
      brim.position.set(0, 0.14, 0.22);
      group.add(dome, brim);
    } else if (hatId === "beanie") {
      const mat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.92 });
      const dome = new THREE.Mesh(createHeadShape(THREE), mat);
      dome.scale.set(1.08, 0.72, 1.08);
      dome.position.set(0, 0.16, -0.01);
      group.add(dome);
    } else if (hatId === "ghutra") {
      const mat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.86 });
      const shape = new THREE.Shape();
      shape.moveTo(-0.34, 0.22);
      shape.quadraticCurveTo(0, 0.36, 0.34, 0.22);
      shape.lineTo(0.42, -0.34);
      shape.quadraticCurveTo(0, -0.44, -0.42, -0.34);
      shape.closePath();
      const cloth = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }),
        mat
      );
      cloth.position.set(0, 0.02, -0.25);
      group.add(cloth);
    } else if (hatId === "visor") {
      const mat = new THREE.MeshStandardMaterial({ color: "#0f172a", metalness: 0.55, roughness: 0.25 });
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.24, 0.05, 0.16),
        new THREE.Vector3(0, 0.08, 0.29),
        new THREE.Vector3(0.24, 0.05, 0.16)
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.045, 10, false), mat));
    } else if (hatId === "bandana") {
      const mat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.72 });
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.25, 0.15, 0.02),
        new THREE.Vector3(0, 0.17, 0.25),
        new THREE.Vector3(0.25, 0.15, 0.02),
        new THREE.Vector3(0, 0.14, -0.25),
        new THREE.Vector3(-0.25, 0.15, 0.02)
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.05, 10, true), mat));
    }

    return group;
  }

  function buildHumanRig(THREE, cfg = {}) {
    const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinColor || "#d4a373", roughness: 0.68 });
    const topObj = CUSTOM.tops.find((t) => t.id === cfg.topId) || CUSTOM.tops[0] || { color: "#18181b", emissive: "#09090b" };
    const pantsObj = CUSTOM.pants.find((p) => p.id === cfg.pantsId) || CUSTOM.pants[0] || { color: "#27272a" };
    const trimColor = cfg.trimColor || CUSTOM.trims[0] || "#facc15";

    const outfitMat = new THREE.MeshStandardMaterial({
      color: topObj.color,
      emissive: topObj.emissive || "#09090b",
      roughness: 0.62
    });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsObj.color, roughness: 0.78 });

    const root = new THREE.Group();
    const torso = new THREE.Mesh(createTorsoShape(THREE), outfitMat);
    torso.position.set(0, 1.18, 0);
    torso.castShadow = true;
    root.add(torso);

    const neck = new THREE.Mesh(createLimbGeometry(THREE, 0.11, 0.1, 0.12, 0.18), skinMat);
    neck.position.set(0, 1.66, 0);
    root.add(neck);

    const head = new THREE.Group();
    head.position.set(0, 1.98, 0);
    const headMesh = new THREE.Mesh(createHeadShape(THREE), skinMat);
    headMesh.castShadow = true;
    head.add(headMesh);
    root.add(head);

    function makeArm(side) {
      const g = new THREE.Group();
      g.position.set(side * 0.48, 1.52, 0);
      const upper = new THREE.Mesh(createLimbGeometry(THREE, 0.11, 0.095, 0.085, 0.34), outfitMat);
      const forearm = new THREE.Mesh(createLimbGeometry(THREE, 0.085, 0.075, 0.06, 0.32), skinMat);
      forearm.position.set(0, -0.34, 0);
      g.add(upper, forearm);
      root.add(g);
      return g;
    }

    function makeLeg(side) {
      const g = new THREE.Group();
      g.position.set(side * 0.17, 0.78, 0);
      const thigh = new THREE.Mesh(createLimbGeometry(THREE, 0.145, 0.125, 0.11, 0.4), pantsMat);
      const calf = new THREE.Mesh(createLimbGeometry(THREE, 0.11, 0.09, 0.075, 0.38), pantsMat);
      calf.position.set(0, -0.4, 0);
      g.add(thigh, calf);
      root.add(g);
      return g;
    }

    const armL = makeArm(-1);
    const armR = makeArm(1);
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    const rig = { root, torso, head, armL, armR, legL, legR, outfitMat, pantsMat, trimMeshes: [] };
    applyHumanCustomization(rig, THREE, cfg);
    return rig;
  }

  function applyHumanCustomization(rig, THREE, cfg = {}) {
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
    if (rig.pantsMat) {
      rig.pantsMat.color.set(pants.color);
    }

    const head = rig.head || rig.root;
    if (!head) return;

    ["hastera_custom_gear", "human_hair_group", "human_hat_group"].forEach((name) => {
      const old = head.getObjectByName(name);
      if (old) head.remove(old);
    });

    const coversHair = hatId === "ghutra" || hatId === "beanie";
    if (!coversHair && hairId !== "none") {
      const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.86 });
      head.add(createHairStrands(THREE, hairId, hairMat));
    }
    if (hatId !== "none") {
      head.add(createHatMesh(THREE, hatId, top.color, trimColor));
    }
  }

  window.HasteraHumanRig = {
    buildHumanRig,
    applyHumanCustomization
  };

  if (window.HasteraArena) {
    window.HasteraArena.buildHumanRig = buildHumanRig;
    window.HasteraArena.applyFighterCustomization = applyHumanCustomization;
  }
})();
