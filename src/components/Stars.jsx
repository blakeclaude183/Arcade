export default function Stars({ value, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs text-yellow-300 ${className}`} title={`${value} out of 5`}>
      <span aria-hidden>★</span><span className="font-semibold">{value.toFixed(1)}</span>
    </span>
  )
}
