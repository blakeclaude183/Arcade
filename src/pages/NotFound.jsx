import { Link } from 'react-router-dom'
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="font-display text-7xl font-black neon-text">404</p>
      <p className="my-4 text-white/60">Game over. This page doesn't exist.</p>
      <Link to="/" className="rounded-lg bg-neon-purple px-5 py-2.5 font-bold">Back to the arcade</Link>
    </div>
  )
}
