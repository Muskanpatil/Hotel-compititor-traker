import { NavLink, Route, Routes, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import Properties from './pages/Properties.jsx';
import Competitors from './pages/Competitors.jsx';
import Jobs from './pages/Jobs.jsx';

const linkStyle = ({ isActive }) => ({
  color: isActive ? '#1a1d23' : '#6b7280',
  fontWeight: isActive ? 600 : 400,
});

export default function App() {
  return (
    <>
      <nav className="nav">
        <h1>Hotel Comp Tracker</h1>
        <NavLink to="/" end style={linkStyle}>Dashboard</NavLink>
        <NavLink to="/properties" style={linkStyle}>Properties</NavLink>
        <NavLink to="/competitors" style={linkStyle}>Competitors</NavLink>
        <NavLink to="/jobs" style={linkStyle}>Jobs</NavLink>
      </nav>
      <div className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/properties" element={<Properties />} />
          <Route path="/competitors" element={<Competitors />} />
          <Route path="/competitors/:propertyId" element={<Competitors />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </>
  );
}
