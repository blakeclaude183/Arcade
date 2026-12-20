import { Component } from 'react'
import { Link } from 'react-router-dom'

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('Arcade error:', error, info) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-500/40 bg-red-500/10 p-8 text-center">
        <p className="mb-2 text-4xl">💥</p>
        <h2 className="mb-2 text-xl font-bold">Something broke.</h2>
        <p className="mb-5 text-sm text-white/60">{String(this.state.error.message || this.state.error)}</p>
        <div className="flex justify-center gap-3">
          <button onClick={() => this.setState({ error: null })} className="rounded-lg bg-white/10 px-4 py-2 text-sm">Try again</button>
          <Link to="/" className="rounded-lg bg-neon-purple px-4 py-2 text-sm font-bold">Go home</Link>
        </div>
      </div>
    )
  }
}
