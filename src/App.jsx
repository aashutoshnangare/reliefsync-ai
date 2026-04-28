import { Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import VolunteerPortal from './components/VolunteerPortal';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/volunteer" element={<VolunteerPortal />} />
    </Routes>
  );
}

export default App;
