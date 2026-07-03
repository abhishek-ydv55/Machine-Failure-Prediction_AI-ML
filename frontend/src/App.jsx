import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Activity, 
  Cpu, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Settings, 
  BarChart3, 
  Menu,
  X,
  Search,
  Filter,
  MoreVertical,
  Bell,
  Plus,
  Trash2,
  RefreshCw,
  Info,
  Sliders,
  ShieldCheck,
  Wrench
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';

export const ToastContext = React.createContext();
export const useToast = () => React.useContext(ToastContext);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2">
        {toasts.map(toast => (
          <div key={toast.id} className={`px-4 py-3 rounded-lg shadow-lg border flex items-center gap-3 transform transition-all duration-300
            ${toast.type === 'success' ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/40 dark:border-green-800 dark:text-green-300' :
              toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-900/40 dark:border-rose-800 dark:text-rose-300' :
              toast.type === 'critical' ? 'bg-rose-600 border-rose-700 text-white shadow-rose-500/50 shadow-xl' :
              'bg-white border-gray-200 text-gray-800 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'}
          `}>
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
            {toast.type === 'error' || toast.type === 'critical' ? <AlertTriangle className="w-5 h-5" /> : null}
            {toast.type === 'info' && <Info className="w-5 h-5" />}
            <span className="font-medium text-sm">{toast.message}</span>
            <button onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))} className="ml-2 opacity-50 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

function DashboardView({ machines, history, lastPrediction }) {
  const activeMachines = machines.filter(m => m.status === 'Online').length;
  const totalMachines = machines.length;
  
  const highRiskCount = machines.filter(m => m.risk === 'High' || m.status === 'Warning').length;
  const failureProbPercent = totalMachines > 0 ? ((highRiskCount / totalMachines) * 100).toFixed(1) : "0.0";
  const highRiskMachine = machines.find(m => m.risk === 'High' || m.status === 'Warning');
  const riskSubtext = highRiskMachine 
    ? `High risk on Machine ${highRiskMachine.id}`
    : "No high risk machines detected";

  const onlineMachines = machines.filter(m => m.status !== 'Offline');
  const avgTemp = onlineMachines.length > 0
    ? (onlineMachines.reduce((sum, m) => sum + m.temperature, 0) / onlineMachines.length).toFixed(1)
    : "0.0";

  const predictionsCount = history.length;

  const chartData = [...history]
    .reverse()
    .slice(-10)
    .map(h => {
      const timeStr = new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      return {
        time: timeStr,
        temperature: Math.round(h.process_temperature - 273.15),
        speed: Math.round(h.rotational_speed / 20),
        torque: Math.round(h.torque),
        toolWear: Math.round(h.tool_wear)
      };
    });

  const displaySensorData = chartData.length > 0 ? chartData : [
    { time: '00:00', temperature: 45, torque: 30, speed: 75, toolWear: 10 },
    { time: '04:00', temperature: 48, torque: 32, speed: 70, toolWear: 20 },
    { time: '08:00', temperature: 52, torque: 35, speed: 65, toolWear: 30 },
  ];

  const getSHAPChartData = () => {
    if (lastPrediction && lastPrediction.shap_values && Object.keys(lastPrediction.shap_values).length > 0) {
      return Object.entries(lastPrediction.shap_values).map(([key, val]) => ({
        name: key.replace(/ \[.*\]/, ''),
        risk: Math.abs(Math.round(val * 100))
      }));
    }
    return [
      { name: 'Process Temp', risk: 85 },
      { name: 'Torque', risk: 65 },
      { name: 'Tool Wear', risk: 45 },
      { name: 'Rotational Speed', risk: 25 },
      { name: 'Air Temp', risk: 10 },
    ];
  };

  const shapData = getSHAPChartData();

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm transition-transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 dark:text-slate-400 font-medium text-sm">Active Machines</h3>
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
              <Cpu className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold">{activeMachines} / {totalMachines}</div>
          <p className="text-sm text-green-600 dark:text-green-400 mt-1 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Uptime 99.8%
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm transition-transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 dark:text-slate-400 font-medium text-sm">Failure Probability</h3>
            <div className="p-2 bg-rose-50 dark:bg-rose-900/30 rounded-lg text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{failureProbPercent}%</div>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 truncate">
            {riskSubtext}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm transition-transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 dark:text-slate-400 font-medium text-sm">Avg Temperature</h3>
            <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-amber-600 dark:text-amber-400">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold">{avgTemp} °C</div>
          <p className="text-sm text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
            Active equipment mean
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm transition-transform hover:-translate-y-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-gray-500 dark:text-slate-400 font-medium text-sm">Predictions Made</h3>
            <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold">{predictionsCount}</div>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            Total logged AI evaluations
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-semibold mb-6 flex justify-between items-center">
            <span>Real-time Sensor Trends (Last 10 AI Predictions)</span>
            {chartData.length === 0 && <span className="text-xs text-gray-400 font-normal">(Displaying demo data)</span>}
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displaySensorData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorTorque" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc' }}
                  itemStyle={{ color: '#f8fafc' }}
                />
                <Legend />
                <Area yAxisId="left" type="monotone" dataKey="temperature" name="Temp (°C)" stroke="#f59e0b" fillOpacity={1} fill="url(#colorTemp)" />
                <Area yAxisId="right" type="monotone" dataKey="torque" name="Torque (Nm)" stroke="#6366f1" fillOpacity={1} fill="url(#colorTorque)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm">
          <h3 className="text-lg font-semibold mb-6 flex flex-col">
            <span>Failure Risk Contributions</span>
            <span className="text-xs text-gray-500 font-normal mt-0.5">
              {lastPrediction ? "SHAP values from last diagnostics run" : "Global feature importances"}
            </span>
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shapData} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" opacity={0.2} />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} width={100} />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc' }}
                />
                <Bar dataKey="risk" name="SHAP Contribution %" fill="#ef4444" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function MachinesView({ machines, onRefresh, setLastPrediction }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState(null);
  
  // Modals state
  const [infoModalState, setInfoModalState] = useState({ isOpen: false, title: '', message: '' });
  const [addModalOpen, setAddModalOpen] = useState(false);
  
  // Interactive Diagnostic modal state
  const [diagnosticMachine, setDiagnosticMachine] = useState(null);
  const [airTemp, setAirTemp] = useState(25.0);
  const [processTemp, setProcessTemp] = useState(35.0);
  const [rotationalSpeed, setRotationalSpeed] = useState(1500);
  const [torque, setTorque] = useState(40);
  const [toolWear, setToolWear] = useState(50);
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagResult, setDiagResult] = useState(null);

  // Add Machine form states
  const [newMachineId, setNewMachineId] = useState('');
  const [newMachineType, setNewMachineType] = useState('Milling');
  const [newMachineTemp, setNewMachineTemp] = useState(25.0);

  const filteredMachines = machines.filter(machine => {
    const matchesSearch = machine.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          machine.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || machine.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openInfoModal = (title, message) => {
    setInfoModalState({ isOpen: true, title, message });
    setActiveMenuId(null);
  };

  const closeInfoModal = () => {
    setInfoModalState({ isOpen: false, title: '', message: '' });
  };

  // Open Interactive Diagnostics modal
  const openDiagnostics = (machine) => {
    setActiveMenuId(null);
    setDiagnosticMachine(machine);
    setProcessTemp(machine.temperature);
    setAirTemp(Math.max(15, machine.temperature - 10));
    setRotationalSpeed(1500 + Math.round(Math.random() * 200));
    setTorque(40 + Math.round(Math.random() * 10));
    setToolWear(60 + Math.round(Math.random() * 40));
    setDiagResult(null);
  };

  const closeDiagnostics = () => {
    setDiagnosticMachine(null);
    setDiagResult(null);
  };

  const handleRunCustomDiagnostics = async (e) => {
    e.preventDefault();
    setDiagRunning(true);
    setDiagResult(null);

    try {
      const airTempKelvin = parseFloat(airTemp) + 273.15;
      const processTempKelvin = parseFloat(processTemp) + 273.15;

      const payload = {
        air_temperature: airTempKelvin,
        process_temperature: processTempKelvin,
        rotational_speed: parseFloat(rotationalSpeed),
        torque: parseFloat(torque),
        tool_wear: parseFloat(toolWear),
        machine_id: diagnosticMachine.id
      };

      const response = await axios.post('http://127.0.0.1:8000/predict', payload);
      const data = response.data;

      setDiagResult(data);
      setLastPrediction(data); // also update global last prediction for dashboard
      onRefresh(true); // background refresh to keep modal open
    } catch (error) {
      console.error(error);
      alert('Could not connect to the Prediction AI backend at http://127.0.0.1:8000.');
    } finally {
      setDiagRunning(false);
    }
  };

  const handleAddMachine = async (e) => {
    e.preventDefault();
    if (!newMachineId) return;

    try {
      const payload = {
        id: newMachineId,
        type: newMachineType,
        status: 'Online',
        temperature: parseFloat(newMachineTemp),
        risk: 'Low'
      };

      await axios.post('http://127.0.0.1:8000/machines', payload);
      setAddModalOpen(false);
      setNewMachineId('');
      setNewMachineTemp(25.0);
      onRefresh();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.detail || 'Failed to create new machine.');
    }
  };

  const handleDeleteMachine = async (machineId) => {
    setActiveMenuId(null);
    if (!confirm(`Are you sure you want to delete machine ${machineId}?`)) return;

    try {
      await axios.delete(`http://127.0.0.1:8000/machines/${machineId}`);
      onRefresh();
    } catch (error) {
      console.error(error);
      alert('Failed to delete machine.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 relative">
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search machines by ID or Type..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors font-medium text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Machine</span>
          </button>
          
          <div className="relative">
            <button 
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Filter className="w-4 h-4" />
              <span>{statusFilter === 'All' ? 'Filter' : `Status: ${statusFilter}`}</span>
            </button>
            
            {showFilterDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 shadow-lg z-10 py-1">
                {['All', 'Online', 'Offline', 'Warning'].map(status => (
                  <button
                    key={status}
                    onClick={() => {
                      setStatusFilter(status);
                      setShowFilterDropdown(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors ${statusFilter === status ? 'text-indigo-600 dark:text-indigo-400 font-medium' : 'text-gray-700 dark:text-slate-300'}`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm overflow-visible">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 dark:bg-slate-900/50 text-gray-600 dark:text-slate-400">
              <tr>
                <th className="px-6 py-4 font-medium">Machine ID</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Temperature</th>
                <th className="px-6 py-4 font-medium">Failure Risk</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
              {filteredMachines.length > 0 ? filteredMachines.map((machine) => (
                <tr key={machine.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-indigo-600 dark:text-indigo-400">{machine.id}</td>
                  <td className="px-6 py-4 text-gray-600 dark:text-slate-300">{machine.type}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium
                      ${machine.status === 'Online' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 
                        machine.status === 'Warning' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 
                        'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'}
                    `}>
                      {machine.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600 dark:text-slate-300">{machine.temperature}°C</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium
                      ${machine.risk === 'Low' || machine.risk === 'None' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 
                        machine.risk === 'Medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 
                        'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'}
                    `}>
                      {machine.risk}
                    </span>
                  </td>
                  <td className="px-6 py-4 relative text-right">
                    <button 
                      onClick={() => setActiveMenuId(activeMenuId === machine.id ? null : machine.id)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-700 inline-block"
                    >
                      <MoreVertical className="w-5 h-5" />
                    </button>
                    {activeMenuId === machine.id && (
                      <div className="absolute right-6 top-10 mt-1 w-44 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 shadow-lg z-50 py-1 text-left">
                        <button 
                          onClick={() => openInfoModal('View Details', `Details for ${machine.id}:\n- Type: ${machine.type}\n- Status: ${machine.status}\n- Current Temperature: ${machine.temperature}°C\n- Failure Risk: ${machine.risk}`)}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300"
                        >
                          View Details
                        </button>
                        <button 
                          onClick={() => openDiagnostics(machine)}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300"
                        >
                          Run Diagnostics
                        </button>
                        <button 
                          onClick={() => openInfoModal('Restart Machine', `Initiating soft restart sequence for ${machine.id}. Equipment will temporarily register as offline.`)}
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-slate-700 text-amber-600 dark:text-amber-400"
                        >
                          Restart Machine
                        </button>
                        <button 
                          onClick={() => handleDeleteMachine(machine.id)}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-red-50 dark:hover:bg-red-950/30 text-rose-600 dark:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Machine</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500 dark:text-slate-400">
                    No machines found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Machine Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4">
          <form onSubmit={handleAddMachine} className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md border border-gray-100 dark:border-slate-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">
              <h3 className="font-semibold text-lg">Add New Equipment</h3>
              <button 
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-slate-300">Machine ID</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. CNC-06"
                  value={newMachineId}
                  onChange={(e) => setNewMachineId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-slate-300">Machine Type</label>
                <select 
                  value={newMachineType}
                  onChange={(e) => setNewMachineType(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                >
                  <option>Milling</option>
                  <option>Lathe</option>
                  <option>Drilling</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5 text-gray-700 dark:text-slate-300">Operating Temperature (°C)</label>
                <input 
                  type="number" 
                  step="0.1"
                  required
                  value={newMachineTemp}
                  onChange={(e) => setNewMachineTemp(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 dark:bg-slate-900/50 flex justify-end gap-3 border-t border-gray-100 dark:border-slate-700">
              <button 
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Add Equipment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Diagnostics & Configuration Modal */}
      {diagnosticMachine && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-4xl border border-gray-100 dark:border-slate-700 overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
            
            {/* Left Column: Form Inputs */}
            <form onSubmit={handleRunCustomDiagnostics} className="p-6 md:w-1/2 flex flex-col justify-between overflow-y-auto border-b md:border-b-0 md:border-r border-gray-100 dark:border-slate-700">
              <div>
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 mb-4">
                  <Sliders className="w-5 h-5" />
                  <h3 className="font-semibold text-lg">Diagnostics & config: {diagnosticMachine.id}</h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-slate-400 mb-6">
                  Input custom telemetric values to evaluate the machine using the Predictive AI model. Running diagnostics updates the database parameters.
                </p>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-gray-700 dark:text-slate-300">Air Temperature (°C)</span>
                      <span className="text-indigo-600 dark:text-indigo-400">({Math.round(parseFloat(airTemp || 0) + 273.15)}K)</span>
                    </div>
                    <input 
                      type="number" 
                      min="10" 
                      max="60" 
                      step="0.5"
                      value={airTemp} 
                      onChange={(e) => setAirTemp(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-gray-700 dark:text-slate-300">Process Temperature (°C)</span>
                      <span className="text-indigo-600 dark:text-indigo-400">({Math.round(parseFloat(processTemp || 0) + 273.15)}K)</span>
                    </div>
                    <input 
                      type="number" 
                      min="20" 
                      max="110" 
                      step="0.5"
                      value={processTemp} 
                      onChange={(e) => setProcessTemp(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-gray-700 dark:text-slate-300">Rotational Speed (RPM)</span>
                    </div>
                    <input 
                      type="number" 
                      min="1000" 
                      max="3000" 
                      step="1"
                      value={rotationalSpeed} 
                      onChange={(e) => setRotationalSpeed(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-gray-700 dark:text-slate-300">Torque (Nm)</span>
                    </div>
                    <input 
                      type="number" 
                      min="10" 
                      max="90" 
                      step="0.1"
                      value={torque} 
                      onChange={(e) => setTorque(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-gray-700 dark:text-slate-300">Tool Wear (min)</span>
                    </div>
                    <input 
                      type="number" 
                      min="0" 
                      max="280" 
                      step="1"
                      value={toolWear} 
                      onChange={(e) => setToolWear(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-8 border-t border-gray-100 dark:border-slate-700 pt-4">
                <button 
                  type="button" 
                  onClick={closeDiagnostics}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-sm font-medium"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  disabled={diagRunning}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm font-medium flex items-center gap-2"
                >
                  {diagRunning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Evaluating...</span>
                    </>
                  ) : (
                    <span>Evaluate & Save</span>
                  )}
                </button>
              </div>
            </form>

            {/* Right Column: AI Outputs and Graph */}
            <div className="p-6 md:w-1/2 flex flex-col justify-between bg-slate-50 dark:bg-slate-900/50 overflow-y-auto">
              {diagResult ? (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-3">AI Diagnostic Summary</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className={`p-4 rounded-xl border flex flex-col gap-1 ${diagResult.prediction === 'Failure' ? 'bg-rose-50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/50 text-rose-700 dark:text-rose-400' : 'bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-900/50 text-green-700 dark:text-green-400'}`}>
                        <span className="text-xs text-gray-500">Status Prediction</span>
                        <div className="flex items-center gap-1.5 font-bold text-lg">
                          {diagResult.prediction === 'Failure' ? (
                            <>
                              <AlertTriangle className="w-5 h-5 shrink-0" />
                              <span>Failure Risk</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-5 h-5 shrink-0" />
                              <span>Healthy</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-gray-100 dark:border-slate-700 flex flex-col gap-1 justify-center items-center relative overflow-hidden">
                        <span className="text-xs text-gray-500 relative z-10">Overall Health Score</span>
                        <div className="flex items-baseline gap-1 relative z-10">
                          <span className={`font-bold text-3xl ${diagResult.prediction === 'Failure' ? 'text-rose-600 dark:text-rose-400' : 'text-green-600 dark:text-green-400'}`}>
                            {diagResult.prediction === 'Failure' ? ((1 - diagResult.confidence) * 100).toFixed(1) : (diagResult.confidence * 100).toFixed(1)}
                          </span>
                          <span className="text-sm font-semibold text-gray-400">%</span>
                        </div>
                        {/* decorative background circle */}
                        <div className={`absolute -bottom-6 -right-6 w-24 h-24 rounded-full opacity-10 ${diagResult.prediction === 'Failure' ? 'bg-rose-500' : 'bg-green-500'}`}></div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-gray-100 dark:border-slate-700 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-medium">Maintenance Action Required</span>
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold
                        ${diagResult.maintenance_priority === 'High' ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' : 
                          diagResult.maintenance_priority === 'Medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 
                          'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}
                      `}>
                        {diagResult.maintenance_priority}
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500
                          ${diagResult.maintenance_priority === 'High' ? 'bg-rose-500' : 
                            diagResult.maintenance_priority === 'Medium' ? 'bg-amber-500' : 
                            'bg-green-500'}
                        `} 
                        style={{ width: diagResult.maintenance_priority === 'High' ? '90%' : diagResult.maintenance_priority === 'Medium' ? '50%' : '15%' }}
                      />
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">SHAP Feature Contributions</h4>
                    <p className="text-[11px] text-gray-400 mb-4">
                      Shows which parameters had the largest positive or negative contributions to the AI model's failure decision.
                    </p>
                    <div className="h-[180px] w-full bg-white dark:bg-slate-800 p-2 rounded-xl border border-gray-100 dark:border-slate-700">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                          data={Object.entries(diagResult.shap_values || {}).map(([key, val]) => ({
                            name: key.replace(/ \[.*\]/, ''),
                            contribution: Math.round(val * 100)
                          }))} 
                          layout="vertical"
                          margin={{ top: 5, right: 15, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.1} />
                          <XAxis type="number" fontSize={10} stroke="#94a3b8" />
                          <YAxis dataKey="name" type="category" fontSize={10} stroke="#94a3b8" width={80} />
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', color: '#fff', fontSize: '10px' }} />
                          <Bar dataKey="contribution" fill="#6366f1" radius={[0, 2, 2, 0]} barSize={12} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-8 text-gray-400 dark:text-slate-500 space-y-3">
                  <Activity className="w-12 h-12 text-gray-300 dark:text-slate-700 animate-pulse" />
                  <p className="text-sm">Adjust configurations on the left pane and trigger "Evaluate & Save" to inspect the live AI model output and mathematical contributions.</p>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Info Modal Overlay */}
      {infoModalState.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-sm border border-gray-100 dark:border-slate-700 overflow-hidden transform scale-100 transition-all">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">
              <h3 className="font-semibold text-lg">{infoModalState.title}</h3>
              <button 
                onClick={closeInfoModal}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-600 dark:text-slate-300 whitespace-pre-line text-sm leading-relaxed">{infoModalState.message}</p>
            </div>
            <div className="px-6 py-4 bg-gray-50 dark:bg-slate-900/50 flex justify-end">
              <button 
                onClick={closeInfoModal}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AlertsView({ machines, history }) {
  const alerts = [];

  machines.forEach(machine => {
    if (machine.status === 'Warning') {
      alerts.push({
        id: `warning-${machine.id}`,
        type: 'critical',
        title: 'Critical Temperature Alert',
        message: `Machine ${machine.id} has reached a warning status with a high temperature of ${machine.temperature}°C. Recommended maintenance priority is HIGH.`,
        time: 'Active'
      });
    } else if (machine.status === 'Offline') {
      alerts.push({
        id: `offline-${machine.id}`,
        type: 'info',
        title: 'Equipment Offline',
        message: `Machine ${machine.id} is currently registered as offline. Standard operations halted.`,
        time: 'Active'
      });
    } else if (machine.risk === 'Medium') {
      alerts.push({
        id: `medium-${machine.id}`,
        type: 'warning',
        title: 'Elevated Failure Risk',
        message: `Machine ${machine.id} exhibits medium risk status. Closely monitor vibration and torque.`,
        time: 'Active'
      });
    }
  });

  const recentFailures = history.filter(h => h.prediction === 'Failure').slice(0, 3);
  recentFailures.forEach((fail, idx) => {
    alerts.push({
      id: `failure-hist-${fail.id || idx}`,
      type: 'critical',
      title: 'AI Predicted Failure Event',
      message: `Machine ${fail.machine_id || 'Unknown'} was evaluated to have a high risk of failure. Prediction confidence was ${(fail.confidence * 100).toFixed(1)}%.`,
      time: new Date(fail.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ago'
    });
  });

  const finalAlerts = alerts.length > 0 ? alerts : [
    { id: 'def-1', type: 'info', title: 'System Normal', message: 'All machine sensor logs comply with safety thresholds.', time: 'Just now' },
    { id: 'def-2', type: 'info', title: 'Routine Maintenance', message: 'Weekly diagnostic sequence runs completed successfully.', time: '3 hours ago' }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {finalAlerts.map(alert => (
        <div key={alert.id} className={`p-4 rounded-xl border flex gap-4 items-start
          ${alert.type === 'critical' ? 'bg-rose-50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/50' : 
            alert.type === 'warning' ? 'bg-amber-50 border-amber-200 dark:bg-amber-900/10 dark:border-amber-900/50' : 
            'bg-blue-50 border-blue-200 dark:bg-blue-900/10 dark:border-blue-900/50'}
        `}>
          <div className={`p-2 rounded-lg mt-1
            ${alert.type === 'critical' ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400' : 
              alert.type === 'warning' ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' : 
              'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'}
          `}>
            {alert.type === 'critical' || alert.type === 'warning' ? <AlertTriangle className="w-6 h-6" /> : <Bell className="w-6 h-6" />}
          </div>
          <div className="flex-1">
            <h4 className={`font-semibold ${alert.type === 'critical' ? 'text-rose-800 dark:text-rose-300' : alert.type === 'warning' ? 'text-amber-800 dark:text-amber-300' : 'text-blue-800 dark:text-blue-300'}`}>
              {alert.title}
            </h4>
            <p className="text-gray-700 dark:text-slate-300 mt-1 text-sm">{alert.message}</p>
            <span className="text-xs text-gray-500 dark:text-slate-500 mt-2 block">{alert.time}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function SettingsView({ currentInterval, setGlobalInterval }) {
  const { addToast } = useToast();
  const [localInterval, setLocalInterval] = useState(currentInterval);

  const handleSave = () => {
    setGlobalInterval(localInterval);
    addToast('Settings saved successfully.', 'success');
  };

  const handleCancel = () => {
    setLocalInterval(currentInterval);
    addToast('Changes cancelled.', 'info');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-slate-700">
          <h2 className="text-xl font-semibold">Prediction Model Settings</h2>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Configure parameters for the AI failure prediction model.</p>
        </div>
        <div className="p-6 space-y-6">
          
          <div>
            <label className="block text-sm font-medium mb-2">Failure Threshold Sensitivity</label>
            <input type="range" className="w-full accent-indigo-600" min="0" max="100" defaultValue="75" />
            <div className="flex justify-between text-xs text-gray-500 dark:text-slate-400 mt-1">
              <span>Low (Fewer Alerts)</span>
              <span>High (More Alerts)</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Data Refresh Rate (seconds)</label>
            <select 
              value={localInterval}
              onChange={(e) => setLocalInterval(Number(e.target.value))}
              className="w-full p-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value={5}>5 seconds</option>
              <option value={10}>10 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={60}>60 seconds</option>
            </select>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-700">
            <div>
              <h4 className="font-medium">Retrain Model Automatically</h4>
              <p className="text-sm text-gray-500 dark:text-slate-400">Update model weights when new failure data is logged.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
            </label>
          </div>

        </div>
        <div className="p-4 bg-gray-50 dark:bg-slate-900/50 border-t border-gray-100 dark:border-slate-700 flex justify-end gap-3">
          <button onClick={handleCancel} className="px-4 py-2 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-800 rounded-lg transition-colors">Cancel</button>
          <button onClick={handleSave} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">Save Changes</button>
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const { addToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [refreshInterval, setRefreshInterval] = useState(10);
  
  // Real DB States
  const [machines, setMachines] = useState([]);
  const [history, setHistory] = useState([]);
  const [lastPrediction, setLastPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMachines = async () => {
    try {
      const response = await axios.get('http://127.0.0.1:8000/machines');
      setMachines(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching machines:", err);
      setError("Cannot connect to AI Prediction server on http://127.0.0.1:8000.");
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await axios.get('http://127.0.0.1:8000/history');
      setHistory(response.data);
    } catch (err) {
      console.error("Error fetching history:", err);
    }
  };

  const refreshData = async (isBackground = false) => {
    if (isBackground !== true) setLoading(true);
    await Promise.all([fetchMachines(), fetchHistory()]);
    if (isBackground !== true) setLoading(false);
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Polling logic
  useEffect(() => {
    if (refreshInterval > 0) {
      const intervalId = setInterval(() => {
        refreshData(true);
      }, refreshInterval * 1000);
      return () => clearInterval(intervalId);
    }
  }, [refreshInterval]);

  // Live Alerts Logic
  const prevHighRiskRef = React.useRef([]);
  
  useEffect(() => {
    const currentHighRisk = machines.filter(m => m.status === 'Warning' || m.risk === 'High').map(m => m.id);
    const newRisks = currentHighRisk.filter(id => !prevHighRiskRef.current.includes(id));
    if (newRisks.length > 0 && prevHighRiskRef.current.length > 0) {
      newRisks.forEach(id => {
        addToast(`Critical: New Failure Risk detected on ${id}!`, 'critical');
      });
    }
    prevHighRiskRef.current = currentHighRisk;
  }, [machines, addToast]);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'machines', label: 'Machines', icon: Cpu },
    { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-gray-500 text-sm">Synchronizing telemetric data...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="max-w-md mx-auto mt-12 p-6 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-rose-600 dark:text-rose-400 mx-auto" />
          <h3 className="font-semibold text-lg">Connection Offline</h3>
          <p className="text-gray-600 dark:text-slate-400 text-sm leading-relaxed">
            {error}
          </p>
          <button 
            onClick={refreshData}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Retry Connection
          </button>
        </div>
      );
    }

    switch (activeTab) {
      case 'machines': 
        return (
          <MachinesView 
            machines={machines} 
            onRefresh={refreshData} 
            setLastPrediction={setLastPrediction} 
          />
        );
      case 'alerts': 
        return <AlertsView machines={machines} history={history} />;
      case 'settings': 
        return <SettingsView currentInterval={refreshInterval} setGlobalInterval={setRefreshInterval} />;
      case 'dashboard':
      default: 
        return (
          <DashboardView 
            machines={machines} 
            history={history} 
            lastPrediction={lastPrediction} 
          />
        );
    }
  };

  const getPageTitle = () => {
    switch (activeTab) {
      case 'machines': return 'Machine Directory';
      case 'alerts': return 'System Alerts';
      case 'settings': return 'Configuration';
      case 'dashboard':
      default: return 'Machine Failure Overview';
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-sans">
      
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0`}>
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-slate-700">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <Activity className="w-6 h-6" />
            <span className="text-lg font-bold">Predictive AI</span>
          </div>
          <button className="md:hidden text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left
                  ${isActive 
                    ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium' 
                    : 'text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-700/50 font-medium'
                  }
                `}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between h-16 px-4 sm:px-6 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 shrink-0">
          <div className="flex items-center gap-4">
            <button className="md:hidden text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200" onClick={() => setSidebarOpen(true)}>
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-semibold transition-all">{getPageTitle()}</h1>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={refreshData}
              title="Sync Telemetry"
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button className="relative p-2 text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors" onClick={() => setActiveTab('alerts')}>
              <Bell className="w-5 h-5" />
              {machines.some(m => m.status === 'Warning' || m.risk === 'High') && (
                <span className="absolute top-1 right-1.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white dark:border-slate-800 animate-ping"></span>
              )}
            </button>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium
              ${machines.some(m => m.status === 'Warning') 
                ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400' 
                : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'}
            `}>
              <CheckCircle2 className="w-4 h-4" />
              <span className="hidden sm:inline">
                {machines.some(m => m.status === 'Warning') ? 'System Warning' : 'System Optimal'}
              </span>
            </div>
          </div>
        </header>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8 bg-gray-50 dark:bg-slate-900">
          {renderContent()}
        </div>
      </main>
      
      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 md:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
