import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { 
  LayoutDashboard, Users, Calendar, MessageSquare, Settings, 
  Search, Bell, Heart, Thermometer, Droplets, ArrowLeft, X, CheckCircle 
} from 'lucide-react';

const App = () => {
  const [activePage, setActivePage] = useState('Dashboard');
  const [view, setView] = useState('list'); 
  const [patients, setPatients] = useState([]);
  const [events, setEvents] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [form, setForm] = useState({ id: '', name: '', room: '', age: '45' });

  const fetchData = async () => {
    try {
      const [p, e] = await Promise.all([
        axios.get('http://localhost:8000/patients'),
        axios.get('http://localhost:8000/events')
      ]);
      setPatients(p.data);
      setEvents(e.data);
    } catch (err) { console.log("Offline"); }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  const savePatient = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:8000/patients/add', form);
    setShowModal(false);
    fetchData();
  };

  const acknowledgeAlerts = async () => {
    await axios.delete('http://localhost:8000/events/clear');
    fetchData();
  };

  // --- SUB-PAGES ---
  
  const DashboardPage = () => (
    <div style={s.container}>
      <div style={s.flexHeader}>
        <h1>Patient Directory</h1>
        <button style={s.addBtn} onClick={() => setShowModal(true)}>+ Admit New Patient</button>
      </div>

      {events.length > 0 && (
        <div style={s.alertBanner}>
          <div style={{display:'flex', gap:15}}><Bell color="white"/> <b>{events.length} Active Motion Alerts</b></div>
          <button style={s.ackBtn} onClick={acknowledgeAlerts}>Acknowledge & Clear</button>
        </div>
      )}

      <div style={s.pGrid}>
        {patients.map(p => (
          <div key={p.id} style={s.card} onClick={() => { setSelectedPatient(p); setView('detail'); }}>
            <div style={s.pIcon}>{p.name[0]}</div>
            <h3 style={{margin:'10px 0'}}>{p.name}</h3>
            <p style={{fontSize:12, color:'#64748b'}}>Room {p.room} • ID: {p.id}</p>
            <div style={s.statusTag}><CheckCircle size={12}/> Monitoring Active</div>
          </div>
        ))}
      </div>
    </div>
  );

  const SchedulePage = () => (
    <div style={s.container}>
      <h1>Medical Schedule</h1>
      <div style={s.placeholderCard}>📅 No surgeries or appointments scheduled for today.</div>
    </div>
  );

  const MessagesPage = () => (
    <div style={s.container}>
      <h1>Nurse Station Messages</h1>
      <div style={s.placeholderCard}>💬 All communications are up to date.</div>
    </div>
  );

  const SettingsPage = () => (
    <div style={s.container}>
      <h1>System Settings</h1>
      <div style={s.placeholderCard}>⚙️ Camera Sensitivity: High <br/> Storage: Local JSON</div>
    </div>
  );

  // --- MAIN LAYOUT ---

  return (
    <div style={s.app}>
      <aside style={s.sidebar}>
        <div style={s.logo}>MEDIC<span style={{color:'#3b82f6'}}>AI</span></div>
        {[
          { name: 'Dashboard', icon: <LayoutDashboard size={20}/> },
          { name: 'Patients', icon: <Users size={20}/> },
          { name: 'Schedule', icon: <Calendar size={20}/> },
          { name: 'Messages', icon: <MessageSquare size={20}/> },
          { name: 'Settings', icon: <Settings size={20}/> }
        ].map(item => (
          <div key={item.name} 
            style={activePage === item.name ? s.navActive : s.navItem} 
            onClick={() => { setActivePage(item.name); setView('list'); }}>
            {item.icon} {item.name}
          </div>
        ))}
      </aside>

      <main style={s.main}>
        <header style={s.topBar}>
          {view === 'detail' ? (
             <button onClick={() => setView('list')} style={s.back}><ArrowLeft size={18}/> Back to Directory</button>
          ) : <div style={s.search}><Search size={18}/><input placeholder="Quick search..." style={s.input}/></div>}
          <div style={s.avatar}>AJ</div>
        </header>

        {view === 'detail' ? (
          <div style={s.container}>
            <div style={s.detailGrid}>
              <div style={s.chartBox}>
                <h2>{selectedPatient.name} Analysis</h2>
                <div style={{height:300, marginTop:30}}>
                  <ResponsiveContainer>
                    <AreaChart data={events}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="timestamp" hide />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="bpm" stroke="#3b82f6" fill="#3b82f611" strokeWidth={3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div style={s.vitals}>
                 <div style={s.vCard}><Heart color="red"/> <div><small>BPM</small><h3>{events[events.length-1]?.bpm || '--'}</h3></div></div>
                 <div style={s.vCard}><Thermometer color="orange"/> <div><small>Temp</small><h3>98.6°F</h3></div></div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {activePage === 'Dashboard' && <DashboardPage />}
            {activePage === 'Patients' && <DashboardPage />}
            {activePage === 'Schedule' && <SchedulePage />}
            {activePage === 'Messages' && <MessagesPage />}
            {activePage === 'Settings' && <SettingsPage />}
          </>
        )}
      </main>

      {/* ADD PATIENT MODAL */}
      {showModal && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.flexHeader}><h3>Admit Patient</h3> <X onClick={()=>setShowModal(false)} cursor="pointer"/></div>
            <form onSubmit={savePatient} style={s.form}>
              <input placeholder="Full Name" required onChange={e => setForm({...form, name: e.target.value})}/>
              <input placeholder="Room Number" required onChange={e => setForm({...form, room: e.target.value})}/>
              <input placeholder="Patient ID" required onChange={e => setForm({...form, id: e.target.value})}/>
              <button style={s.addBtn}>Save to Database</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const s = {
  app: { display: 'flex', width: '100vw', height: '100vh', background: '#f8fafc' },
  sidebar: { width: 260, background: '#0f172a', padding: 30, color: 'white', display: 'flex', flexDirection: 'column', gap: 10 },
  logo: { fontSize: 24, fontWeight: 'bold', marginBottom: 40, letterSpacing: 2 },
  navItem: { display: 'flex', gap: 15, padding: '12px 20px', color: '#94a3b8', cursor: 'pointer', borderRadius: 12 },
  navActive: { display: 'flex', gap: 15, padding: '12px 20px', background: '#3b82f6', color: 'white', borderRadius: 12 },
  main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  topBar: { height: 80, background: 'white', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 40px' },
  search: { display: 'flex', alignItems: 'center', gap: 10, background: '#f1f5f9', padding: '10px 20px', borderRadius: 12 },
  input: { border: 'none', background: 'none', outline: 'none' },
  avatar: { width: 40, height: 40, background: '#3b82f6', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold' },
  container: { padding: 40, overflowY: 'auto', flex: 1 },
  flexHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
  addBtn: { background: '#3b82f6', color: 'white', border: 'none', padding: '12px 25px', borderRadius: 12, fontWeight: 'bold', cursor: 'pointer' },
  alertBanner: { background: '#ef4444', color: 'white', padding: 20, borderRadius: 15, display: 'flex', justifyContent: 'space-between', marginBottom: 30, alignItems: 'center' },
  ackBtn: { background: 'white', color: '#ef4444', border: 'none', padding: '8px 15px', borderRadius: 8, fontWeight: 'bold', cursor: 'pointer' },
  pGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20 },
  card: { background: 'white', padding: 25, borderRadius: 20, boxShadow: '0 4px 6px rgba(0,0,0,0.02)', cursor: 'pointer' },
  pIcon: { width: 45, height: 45, background: '#eff6ff', color: '#3b82f6', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' },
  statusTag: { marginTop: 15, fontSize: 11, color: '#10b981', display: 'flex', gap: 5, alignItems: 'center', fontWeight: 'bold' },
  placeholderCard: { background: 'white', padding: 40, borderRadius: 20, textAlign: 'center', color: '#64748b', border: '2px dashed #e2e8f0' },
  overlay: { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  modal: { background: 'white', padding: 40, borderRadius: 24, width: 400 },
  form: { display: 'flex', flexDirection: 'column', gap: 15, marginTop: 20 },
  detailGrid: { display: 'grid', gridTemplateColumns: '1fr 280px', gap: 30 },
  chartBox: { background: 'white', padding: 30, borderRadius: 24 },
  vCard: { background: 'white', padding: 25, borderRadius: 20, display: 'flex', gap: 20, alignItems: 'center', marginBottom: 20 },
  back: { background: 'none', border: 'none', color: '#3b82f6', fontWeight: 'bold', cursor: 'pointer', display: 'flex', gap: 10 }
};

export default App;