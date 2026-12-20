import { useEffect, useState, lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Home from './pages/Home.jsx'
import AllGames from './pages/AllGames.jsx'
import Categories from './pages/Categories.jsx'
import CategoryPage from './pages/CategoryPage.jsx'
import Trending from './pages/Trending.jsx'
import Favorites from './pages/Favorites.jsx'
import Leaderboards from './pages/Leaderboards.jsx'
import NotFound from './pages/NotFound.jsx'
import AchievementsPage from './pages/AchievementsPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import { GAMES } from './games/registry.js'

const GamePage = lazy(() => import('./pages/GamePage.jsx'))

export default function App() {
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="min-h-screen bg-ink grid-bg">
      <Navbar onMenu={() => setMenu(true)} />
      <div className="flex">
        <Sidebar open={menu} onClose={() => setMenu(false)} />
        <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 lg:px-8">
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<div className="p-10 text-center text-white/50">Loading…</div>}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/games" element={<AllGames />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/category/:id" element={<CategoryPage />} />
                <Route path="/trending" element={<Trending />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/leaderboards" element={<Leaderboards />} />
                <Route path="/game/:id" element={<GamePage />} />
                <Route path="/achievements" element={<AchievementsPage />} />
                <Route path="/u/:username" element={<ProfilePage games={GAMES} />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
          <footer className="mt-16 border-t border-line py-6 text-center text-xs text-white/35">
            NeonPlay Arcade · All games are original works built for this site · No downloads, no installs.
          </footer>
        </main>
      </div>
    </div>
  )
}
