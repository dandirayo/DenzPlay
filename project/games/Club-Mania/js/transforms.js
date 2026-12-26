// Unified local-space transforms for furniture footprints, dining seats, facing, and table/plate anchors.

export function getEffectiveFootprint(def, rotation = 0) {
  const rot = ((Number(rotation) || 0) % 4 + 4) % 4;
  const swapped = rot % 2 === 1;
  return {
    rotation: rot,
    swapped,
    w: swapped ? def.h : def.w,
    h: swapped ? def.w : def.h,
  };
}

export function getDiningLayout(item) {
  const { gx, gy, w, h, id, uid } = item;
  const rot = ((Number(item.rotation) || 0) % 4 + 4) % 4;

  if (id === 'dining_set_classic') {
    const alongX = rot % 2 === 0;
    const tableCenter = { gx: gx + w / 2, gy: gy + h / 2 };
    const seats = alongX
      ? [
          { seatId: `${uid}:0`, gx: gx + 0.28, gy: gy + 0.5, facing: 'E' },
          { seatId: `${uid}:1`, gx: gx + w - 0.28, gy: gy + 0.5, facing: 'W' },
        ]
      : [
          { seatId: `${uid}:0`, gx: gx + 0.5, gy: gy + 0.28, facing: 'S' },
          { seatId: `${uid}:1`, gx: gx + 0.5, gy: gy + h - 0.28, facing: 'N' },
        ];
    const plateAnchors = alongX
      ? [
          { gx: tableCenter.gx - 0.28, gy: tableCenter.gy },
          { gx: tableCenter.gx + 0.28, gy: tableCenter.gy },
        ]
      : [
          { gx: tableCenter.gx, gy: tableCenter.gy - 0.28 },
          { gx: tableCenter.gx, gy: tableCenter.gy + 0.28 },
        ];
    return { seats, tableCenter, plateAnchors, tableTopY: 22 };
  }

  if (id === 'dining_booth_luxe') {
    const tOff = [
      [0.14, 0.14],
      [0.14, -0.14],
      [-0.14, -0.14],
      [-0.14, 0.14],
    ][rot];
    const tableCenter = { gx: gx + w / 2 + tOff[0], gy: gy + h / 2 + tOff[1] };
    const seats = [
      { seatId: `${uid}:0`, gx: gx + 0.35, gy: gy + 0.35, facing: 'E' },
      { seatId: `${uid}:1`, gx: gx + w - 0.35, gy: gy + 0.35, facing: 'S' },
      { seatId: `${uid}:2`, gx: gx + 0.35, gy: gy + h - 0.35, facing: 'N' },
      { seatId: `${uid}:3`, gx: gx + w - 0.35, gy: gy + h - 0.35, facing: 'W' },
    ];
    const plateAnchors = [
      { gx: tableCenter.gx - 0.24, gy: tableCenter.gy - 0.16 },
      { gx: tableCenter.gx + 0.24, gy: tableCenter.gy - 0.16 },
      { gx: tableCenter.gx - 0.24, gy: tableCenter.gy + 0.16 },
      { gx: tableCenter.gx + 0.24, gy: tableCenter.gy + 0.16 },
    ];
    return { seats, tableCenter, plateAnchors, tableTopY: 21 };
  }

  // dining_vip_table (2x2) and fallback
  const tableCenter = { gx: gx + w / 2, gy: gy + h / 2 };
  const seats = [
    { seatId: `${uid}:0`, gx: gx + 0.35, gy: gy + 0.35, facing: 'E' },
    { seatId: `${uid}:1`, gx: gx + w - 0.35, gy: gy + 0.35, facing: 'S' },
    { seatId: `${uid}:2`, gx: gx + 0.35, gy: gy + h - 0.35, facing: 'N' },
    { seatId: `${uid}:3`, gx: gx + w - 0.35, gy: gy + h - 0.35, facing: 'W' },
  ];
  const plateAnchors = [
    { gx: tableCenter.gx - 0.26, gy: tableCenter.gy - 0.18 },
    { gx: tableCenter.gx + 0.26, gy: tableCenter.gy - 0.18 },
    { gx: tableCenter.gx - 0.26, gy: tableCenter.gy + 0.18 },
    { gx: tableCenter.gx + 0.26, gy: tableCenter.gy + 0.18 },
  ];
  return { seats, tableCenter, plateAnchors, tableTopY: 22 };
}
