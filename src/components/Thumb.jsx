// Procedural SVG thumbnail: no image downloads, crisp at any size.
export default function Thumb({ game, className = '' }) {
  return (
    <div className={`relative overflow-hidden ${className}`}
      style={{ background: `radial-gradient(120% 90% at 30% 20%, ${game.color}33, #0b0b16 60%)` }}>
      <svg viewBox="0 0 160 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet"
        aria-hidden="true" dangerouslySetInnerHTML={{ __html: game.art }} />
    </div>
  )
}
