import * as T from "three";

export function buildShowroom(scene: T.Scene, compact: boolean) {
  const aluminum = new T.MeshStandardMaterial({ color: 0x434950, roughness: .53, metalness: .46 });
  const plaster = new T.MeshStandardMaterial({ color: 0xd1d3d2, roughness: .86 });
  const concrete = new T.MeshStandardMaterial({ color: 0xa5a9ab, roughness: .84 });
  const sky = new T.MeshBasicMaterial({ color: 0xc5e2ee });
  const horizon = new T.MeshBasicMaterial({ color: 0xadbec1 });
  const landscape = new T.MeshBasicMaterial({ color: 0x8ea49c });
  const led = new T.MeshBasicMaterial({ color: 0xfff4e4 });
  const inset = new T.MeshBasicMaterial({ color: 0x8d959a });
  const ceiling = new T.MeshBasicMaterial({ color: 0xd3d6d5 });
  const wood = new T.MeshStandardMaterial({ color: 0x806d59, roughness: .68 });
  const leaves = new T.MeshStandardMaterial({ color: 0x577369, roughness: .93 });
  const finishes = [
    [aluminum, 0x454c58], [plaster, 0x292b30], [concrete, 0x303239],
    [sky, 0x35424e], [horizon, 0x222b34], [landscape, 0x30373c],
    [led, 0xf0f5ff], [inset, 0x252932], [ceiling, 0x262a30],
    [wood, 0x493d36], [leaves, 0x34413c],
  ] as const;
  const colors = finishes.map(([material, graphite]) => ({
    material,
    daylight: material.color.clone(),
    graphite: new T.Color(graphite),
  }));

  const hall = new T.Group();
  function box(w: number, h: number, d: number, x: number, y: number, z: number, material: T.Material, parent = hall) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
  }
  // Put all opaque walls beyond the camera orbit so it never crosses the facade.
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const bay = new T.Group();
    bay.rotation.y = yaw;
    if (yaw === 0 || yaw === Math.PI / 2) {
      box(27.8, 5.35, .08, 0, 2.8, -15.65, sky, bay);
      box(27.8, 1.5, .08, 0, .86, -15.55, horizon, bay);
      box(27.8, .35, .08, 0, .42, -15.45, landscape, bay);
      box(28.1, .16, .28, 0, .10, -14.3, concrete, bay);
      box(28.1, .31, .32, 0, 5.36, -14.3, plaster, bay);
      for (let i = -6; i <= 6; i++) {
        box(i % 3 === 0 ? .26 : .075, 5.12, .20, i * 2.15, 2.72, -14.4, aluminum, bay);
      }
      box(28.1, .07, .11, 0, 3.98, -14.38, aluminum, bay);
    } else {
      box(29, 5.5, .24, 0, 2.75, -14.5, plaster, bay);
      box(12.5, .12, .04, 3.6, 4.65, -14.34, led, bay);
      if (!compact) for (let i = 0; i < 11; i++) box(.14, 3.5, .09, -9.5 + i * .29, 2.1, -14.33, wood, bay);
      box(4.9, .9, .78, -3.1, .45, -13.1, wood, bay);
      box(5.1, .08, .90, -3.1, .92, -13.1, concrete, bay);
    }
    hall.add(bay);
  }

  // The roof is visible from beneath; its back faces stay clear for an overhead view.
  function ceilingPanel(width: number, depth: number, x: number, y: number, z: number, material: T.Material) {
    const panel = new T.Mesh(new T.PlaneGeometry(width, depth), material);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(x, y, z);
    hall.add(panel);
  }
  ceilingPanel(29, 29, 0, 5.6, 0, ceiling);
  for (const x of [-10, -5, 0, 5, 10]) {
    ceilingPanel(.66, 27.5, x, 5.53, 0, inset);
    ceilingPanel(.15, 24.3, x, 5.49, 0, led);
  }
  for (const z of [-9, 0, 9]) ceilingPanel(27, .19, 0, 5.44, z, concrete);

  for (const [x,z] of compact ? [] : [[-12.5,-11.8], [12.5,11.8], [12.5,-11.8], [-12.5,11.8]]) {
    const pot = new T.Mesh(new T.CylinderGeometry(.33,.24,.61,16), concrete);
    pot.position.set(x,.305,z);
    hall.add(pot);
    for (let i=0;i<5;i++) {
      const crown = new T.Mesh(new T.SphereGeometry(.28,8,6), leaves);
      crown.scale.set(.75,1.65,.68);
      crown.position.set(x + Math.cos(i*2.4)*.24, 1.05+(i%3)*.14, z + Math.sin(i*2.4)*.23);
      hall.add(crown);
    }
  }
  scene.add(hall);

  const size = 64;
  const rgba = new Uint8Array(size * size * 4);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const radius = Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1);
    rgba[(y * size + x) * 4 + 3] = Math.round(116 * Math.max(0, 1 - radius * radius) ** 2);
  }
  const texture = new T.DataTexture(rgba, size, size);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  const contact = new T.Mesh(new T.PlaneGeometry(3.2, 5.65), new T.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = .012;
  scene.add(contact);

  return (night: number) => {
    for (const { material, daylight, graphite } of colors) {
      material.color.lerpColors(daylight, graphite, night);
    }
  };
}
