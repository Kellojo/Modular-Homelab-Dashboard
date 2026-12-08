export interface Coord {
	x: number;
	y: number;
}

/**
 * SVG path through the points as a monotone cubic curve (Fritsch–Carlson): smooth, but never
 * overshooting between two points, so a 0-100% series stays within 0-100%.
 */
export function monotonePath(points: Coord[]): string {
	if (points.length === 0) return '';
	if (points.length === 1) return `M${points[0].x},${points[0].y}`;

	const slopes = points.slice(1).map((p, i) => (p.y - points[i].y) / (p.x - points[i].x || 1));
	const tangents = points.map((_, i) => {
		if (i === 0) return slopes[0];
		if (i === points.length - 1) return slopes[i - 1];
		const [a, b] = [slopes[i - 1], slopes[i]];
		return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
	});

	let d = `M${points[0].x},${points[0].y}`;
	for (let i = 0; i < points.length - 1; i++) {
		const [p0, p1] = [points[i], points[i + 1]];
		const third = (p1.x - p0.x) / 3;
		d += `C${p0.x + third},${p0.y + tangents[i] * third} ${p1.x - third},${p1.y - tangents[i + 1] * third} ${p1.x},${p1.y}`;
	}
	return d;
}
