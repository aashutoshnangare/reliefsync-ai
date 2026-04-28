import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/config';
import MapView from './MapView';
import Sidebar from './Sidebar';
import AddTaskModal from './AddTaskModal';
import AutoAssignPanel from './AutoAssignPanel';
import Navbar from './Navbar';
import StatsBar from './StatsBar';

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAutoAssign, setShowAutoAssign] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [mapCenter, setMapCenter] = useState([28.6139, 77.2090]);

  useEffect(() => {
    const unsubTasks = onSnapshot(
      query(collection(db, 'tasks'), orderBy('priority')),
      (snapshot) => setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
    );
    const unsubVols = onSnapshot(
      collection(db, 'volunteers'),
      (snapshot) => setVolunteers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })))
    );
    return () => { unsubTasks(); unsubVols(); };
  }, []);

  const handleTaskSelect = (task) => {
    setSelectedTask(task);
    if (task?.lat && task?.lng) setMapCenter([task.lat, task.lng]);
  };

  return (
    <div className="h-screen flex flex-col bg-[#060a14] overflow-hidden">
      <Navbar onAddTask={() => setShowAddTask(true)} />
      <StatsBar tasks={tasks} volunteers={volunteers} />

      <div className="flex flex-1 gap-3 px-4 pb-3 overflow-hidden">
        {/* Map Area */}
        <div className="flex-[7] relative rounded-2xl overflow-hidden border border-white/[0.04] shadow-2xl shadow-black/20">
          <MapView tasks={tasks} volunteers={volunteers} center={mapCenter} selectedTask={selectedTask} onTaskSelect={handleTaskSelect} />
          {/* Map overlays */}
          <div className="map-overlay-top" />
          <div className="map-overlay-gradient" />
          
          {/* Map legend floating */}
          <div className="absolute bottom-5 left-4 z-[500] flex items-center gap-3 px-3 py-2 rounded-xl bg-[#060a14]/85 backdrop-blur-lg border border-white/[0.06]">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400 shadow-[0_0_6px_rgba(239,68,68,0.5)]" />
              <span className="text-[9px] text-slate-400 font-medium">Critical</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
              <span className="text-[9px] text-slate-400 font-medium">Medium</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
              <span className="text-[9px] text-slate-400 font-medium">Low</span>
            </div>
            <div className="w-px h-4 bg-white/10" />
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 border border-white/50" />
              <span className="text-[9px] text-slate-400 font-medium">Volunteer</span>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="flex-[3] overflow-hidden min-w-[320px]">
          <Sidebar tasks={tasks} volunteers={volunteers} onAddTask={() => setShowAddTask(true)} onTaskSelect={handleTaskSelect} selectedTask={selectedTask} onAutoAssign={() => setShowAutoAssign(true)} />
        </div>
      </div>

      {showAddTask && <AddTaskModal onClose={() => setShowAddTask(false)} mapCenter={mapCenter} />}
      {showAutoAssign && <AutoAssignPanel tasks={tasks} volunteers={volunteers} onClose={() => setShowAutoAssign(false)} />}
    </div>
  );
}
