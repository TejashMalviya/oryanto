import { Route, BrowserRouter as Router, Routes } from "react-router-dom"
import GitHubCorner from "./components/GitHubCorner"
import Toast from "./components/toast/Toast"
import EditorPage from "./pages/EditorPage"
import HomePage from "./pages/HomePage"

import ArenaHomePage from "./pages/ArenaHomePage"
import ArenaLobbyPage from "./pages/ArenaLobbyPage"
import ArenaCompetePage from "./pages/ArenaCompetePage"
import ArenaResultsPage from "./pages/ArenaResultsPage"

import ProblemsPage from "./pages/ProblemsPage"
import ProblemSolvePage from "./pages/ProblemSolvePage"

const App = () => {
    return (
        <>
            <Router>
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/editor/:roomId" element={<EditorPage />} />
                    <Route path="/arena" element={<ArenaHomePage />} />
                    <Route path="/arena/:arenaId/lobby" element={<ArenaLobbyPage />} />
                    <Route path="/arena/:arenaId/compete" element={<ArenaCompetePage />} />
                    <Route path="/arena/:arenaId/results" element={<ArenaResultsPage />} />
                    <Route path="/problems" element={<ProblemsPage />} />
                    <Route path="/problems/:slug" element={<ProblemSolvePage />} />
                </Routes>
                <GitHubCorner />
            </Router>
            <Toast /> {/* Toast component from react-hot-toast */}
        </>
    )
}


export default App
