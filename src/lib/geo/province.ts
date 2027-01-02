// 지도의 시·군이 어느 시·도 외곽선 안에 있는지 찾음
// 외곽선(korea-map.json의 land)은 "M x y l dx dy ... Z" 꼴이라 M은 절대 좌표, 나머지는 상대 좌표

type Ring = [number, number][];

function ringsOf(d: string): Ring[] {
  const rings: Ring[] = [];
  for (const [, command, body] of d.matchAll(/([Ml])([^MlZz]+)/g)) {
    const numbers = body.match(/-?\d*\.?\d+/g)!.map(Number);
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      if (command === "M" && i === 0) rings.push([[numbers[0], numbers[1]]]);
      else {
        const ring = rings.at(-1)!;
        const [x, y] = ring.at(-1)!;
        ring.push([x + numbers[i], y + numbers[i + 1]]);
      }
    }
  }
  return rings;
}

function inside(x: number, y: number, ring: Ring) {
  let result = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) result = !result;
  }
  return result;
}

const areaOf = (ring: Ring) =>
  Math.abs(ring.reduce((sum, [x, y], i) => sum + x * ring.at(i - 1)![1] - ring.at(i - 1)![0] * y, 0)) / 2;

// 점을 품은 외곽선 중 가장 작은 것(도 안의 광역시가 먼저). 해안에서 살짝 벗어나면 가장 가까운 것
export function provinceFinder(land: string[]) {
  const rings = land.flatMap((d, province) => ringsOf(d).map((ring) => ({ province, ring, area: areaOf(ring) })));
  return (x: number, y: number) => {
    const holding = rings.filter(({ ring }) => inside(x, y, ring)).sort((a, b) => a.area - b.area)[0];
    if (holding) return holding.province;
    const distance = (ring: Ring) => Math.min(...ring.map(([px, py]) => Math.hypot(px - x, py - y)));
    return rings.toSorted((a, b) => distance(a.ring) - distance(b.ring))[0].province;
  };
}
