// Eight-point parol (Filipino Christmas star lantern), drawn as one shape.
export default function Parol({ className, title }) {
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 48 : 21;
    const a = (Math.PI / 8) * i - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  return (
    <svg viewBox="0 0 100 100" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <polygon points={pts.join(' ')} fill="currentColor" />
      <circle cx="50" cy="50" r="9" fill="var(--gold)" />
    </svg>
  );
}
