import { useStore } from './store/dataStore'
import Login from './components/Login'
import Home from './components/Home'

export default function App() {
  const isLoggedIn = useStore((s) => s.isLoggedIn)
  return isLoggedIn ? <Home /> : <Login />
}
