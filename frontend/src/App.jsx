import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { 
  LayoutDashboard, Users, Heart, Bell, UserCircle, ArrowLeft, X, 
  Plus, Trash2, ShieldAlert, ChevronRight, PlayCircle, Thermometer, CheckCircle 
} from 'lucide-react';

const App = () => {
  const [activeTab, setActiveTab] = useState('Overview'); 
  const [view, setView] = useState('main'); 
  const [patients, setPatients] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ id: '', name: '', room: '', condition: '' });

  const fetchData = async () => {
    try {
      const [p, e] = await Promise.all([
        axios.get('http://localhost:8000/patients'),
        axios.get('http://localhost:8000/events')
      ]);
      setPatients(p.data || []);
      setEvents(e.data || []);
    } catch (err) { console.log("Syncing..."); }
  };

  useEffect(() => {
    fetchData();
    const timer = setInterval(fetchData, 2000); 
    return () => clearInterval(timer);
  }, []);

  const addPatient = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:8000/patients/add', form);
    setShowAdd(false);
    setForm({ id: '', name: '', room: '', condition: '' });
    fetchData();
  };

  // --- SUB-COMPONENTS ---

  const Sidebar = () => (
    <div style={s.sidebar}>
      <div style={s.logo}>MEDIC<span style={{color:'#3b82f6'}}>AI</span></div>
      <div style={activeTab === 'Overview' ? s.navActive : s.navItem} onClick={() => {setActiveTab('Overview'); setView('main')}}><LayoutDashboard size={20}/> Overview</div>
      <div style={activeTab === 'Patients' ? s.navActive : s.navItem} onClick={() => {setActiveTab('Patients'); setView('main')}}><Users size={20}/> Patients</div>
    </div>
  );

  const DashboardHome = () => (
    <div style={s.container}>
      <div style={s.statsRow}>
        <div style={s.statCard}><h3>{patients.length}</h3><p>Total Patients</p></div>
        <div style={s.statCard}><h3 style={{color:'#10b981'}}>{patients.length - (events.length > 0 ? 1 : 0)}</h3><p>Stable</p></div>
        <div style={s.statCard}><h3 style={{color:'#ef4444'}}>{events.length}</h3><p>Warnings</p></div>
        <div style={s.statCard}><h3 style={{color:'#f59e0b'}}>High</h3><p>Criticality</p></div>
      </div>

      <div style={s.dashBody}>
        <div style={s.box}>
          <div style={s.boxHead}><h3>Active Alerts</h3><ShieldAlert color="#ef4444" size={20}/></div>
          <div style={s.alertScrollContainer}>
            {events.length > 0 ? events.slice().reverse().map((e, i) => {
              const originalIndex = events.length - 1 - i;
              return (
                <div key={originalIndex} style={s.alertItem}>
                  <div style={{flex:1}}><b>Motion: {patients.find(p=>p.id===e.patient_id)?.name || 'Unknown'}</b><br/><small>{e.timestamp}</small></div>
                  <button style={s.ackBtn} onClick={() => axios.delete(`http://localhost:8000/events/${originalIndex}`).then(fetchData)}>Ack</button>
                </div>
              );
            }) : <div style={s.empty}><CheckCircle color="#10b981" size={30}/><p>All patients stable</p></div>}
          </div>
        </div>

        <div style={s.box}>
          <div style={s.boxHead}><h3>My Patients</h3><Users size={20} color="#3b82f6"/></div>
          <div style={s.pListMini}>
            {patients.map(p => (
              <div key={p.id} style={s.pRowMini} onClick={() => { setSelectedPatient(p); setView('detail'); }}>
                <div style={s.pAvatar}>{p.name?.[0] || '?'}</div>
                <div style={{flex:1}}><b>{p.name}</b><br/><small>Room {p.room}</small></div>
                <ChevronRight size={18} color="#cbd5e1"/>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const PatientsPage = () => (
    <div style={s.container}>
      <div style={s.boxHead}>
        <h1>Patient Directory</h1>
        <button style={s.addBtn} onClick={() => setShowAdd(true)}><Plus size={18}/> Admit New Patient</button>
      </div>
      <div style={s.tableCard}>
        <div style={s.tHeader}><span>Name</span><span>Room</span><span>Condition</span><span>Action</span></div>
        {patients.map(p => (
          <div key={p.id} style={s.tRow}>
            <div style={s.pInfoCell}><div style={s.pAvatar}>{p.name?.[0] || '?'}</div><b>{p.name}</b></div>
            <span>{p.room}</span>
            <span style={{color:'#64748b'}}>{p.condition || 'General Observation'}</span>
            <div style={{display:'flex', gap:15, alignItems:'center'}}>
              <button style={s.viewBtnSmall} onClick={() => {setSelectedPatient(p); setView('detail')}}>View</button>
              <Trash2 size={18} color="#94a3b8" cursor="pointer" onClick={() => axios.delete(`http://localhost:8000/patients/${p.id}`).then(fetchData)}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const DetailView = () => {
    // 1. Get all events for this specific patient
    const patientEvents = events.filter(e => e.patient_id === selectedPatient?.id);
    
    // 2. Find ONLY events that have a real video file path (ends in .mp4)
    const videoEvents = patientEvents.filter(e => 
      e.video_path && e.video_path.toLowerCase().endsWith('.mp4')
    );
    
    // 3. Get the latest actual video file
    const latestVideoEvent = videoEvents[videoEvents.length - 1];
    
    // 4. Get the latest vital regardless of video status
    const currentVital = patientEvents[patientEvents.length - 1];

    return (
      <div style={s.container}>
        <button onClick={() => setView('main')} style={s.back}><ArrowLeft size={18}/> Back</button>
        
        <div style={s.profileHeader}>
          <div style={s.pAvatarBig}>{selectedPatient?.name?.[0]}</div>
          <div style={{flex:1}}>
            <h2 style={{margin:0}}>{selectedPatient?.name}</h2>
            <p style={{margin:0, color:'#64748b'}}>Room: {selectedPatient?.room} • {selectedPatient?.condition}</p>
          </div>
          <div style={s.statusBadge}>MONITORING ACTIVE</div>
        </div>

        <div style={s.detailGrid}>
          <div style={s.videoCol}>
            <div style={s.videoBox}>
              {/* If we have an actual MP4, show the player. Otherwise, show the status message */}
              {latestVideoEvent ? (
                <video 
                  key={latestVideoEvent.video_path} 
                  controls 
                  autoPlay 
                  muted 
                  playsInline
                  style={{width: '100%', height: '100%', objectFit: 'cover', borderRadius: '20px'}}
                >
                  <source src={`http://localhost:8000/${latestVideoEvent.video_path}`} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              ) : (
                <div style={{textAlign:'center', color:'#94a3b8'}}>
                  <PlayCircle size={48} style={{marginBottom:10}}/>
                  <p>
                    {currentVital?.video_path === "RECORDING_IN_PROGRESS" 
                      ? "AI is generating video clip..." 
                      : "Awaiting motion detection..."}
                  </p>
                </div>
              )}
            </div>
            
            <div style={s.box}>
              <h3>Recent Activities</h3>
              <div style={s.activityList}>
                {patientEvents.slice(-5).reverse().map((e, i) => (
                  <div key={i} style={s.activityItem}>
                    <div style={s.dot} />
                    <div>
                        <b>{e.video_path.includes('.mp4') ? 'Motion Recorded' : 'Motion Detected'}</b>
                        <br/><small>{e.timestamp} • {e.bpm} BPM</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={s.vitalsCol}>
            <div style={s.box}>
              <div style={s.boxHead}><h3>HEART RATE MONITOR</h3><small style={{color:'#10b981'}}>● LIVE</small></div>
              <div style={{fontSize:60, fontWeight:'bold', color:'#10b981', margin:'10px 0'}}>
                {currentVital?.bpm || '--'} 
                <span style={{fontSize:18, color:'#94a3b8'}}> BPM</span>
              </div>
              <div style={{height:300}}>
                <ResponsiveContainer>
                  <AreaChart data={patientEvents.slice(-30)}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="timestamp" hide />
                    <YAxis domain={['dataMin - 5', 'dataMax + 5']} />
                    <Tooltip />
                    <Area isAnimationActive={false} type="monotone" dataKey="bpm" stroke="#3b82f6" fill="#3b82f611" strokeWidth={3}/>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={s.app}>
      <Sidebar />
      <main style={s.main}>
        <header style={s.header}>
          <div><h2>Dr. Jain</h2><p style={{margin:0, color:'#64748b', fontSize:12}}>City Central Clinic</p></div>
          <div style={s.avatar}>AJ</div>
        </header>
        {view === 'detail' ? <DetailView /> : (activeTab === 'Overview' ? <DashboardHome /> : <PatientsPage />)}
      </main>

      {showAdd && (
        <div style={s.overlay}><div style={s.modal}>
          <div style={s.boxHead}><h3>Admit Patient</h3><X onClick={()=>setShowAdd(false)} cursor="pointer"/></div>
          <form style={s.form} onSubmit={addPatient}>
            <input placeholder="Name" required onChange={e=>setForm({...form, name: e.target.value})}/>
            <input placeholder="Room" required onChange={e=>setForm({...form, room: e.target.value})}/>
            <input placeholder="Condition" required onChange={e=>setForm({...form, condition: e.target.value})}/>
            <input placeholder="ID (e.g. P001)" required onChange={e=>setForm({...form, id: e.target.value})}/>
            <button style={s.submitBtn}>Save Admission</button>
          </form>
        </div></div>
      )}
    </div>
  );
};

const s = {
  app: { display: 'flex', width: '100vw', height: '100vh', background: '#f8fafc', fontFamily: 'sans-serif' },
  sidebar: { width: 260, background: '#0f172a', padding: 40, color: 'white', display: 'flex', flexDirection: 'column', gap: 10 },
  logo: { fontSize: 24, fontWeight: 'bold', marginBottom: 40 },
  navItem: { display: 'flex', gap: 15, padding: '12px 20px', color: '#94a3b8', cursor: 'pointer' },
  navActive: { display: 'flex', gap: 15, padding: '12px 20px', background: '#3b82f6', color: 'white', borderRadius: 10 },
  main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  header: { height: 80, background: 'white', padding: '0 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0' },
  avatar: { width: 38, height: 38, background: '#3b82f6', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold' },
  container: { padding: 30, overflowY: 'auto', flex: 1 },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 30 },
  statCard: { background: 'white', padding: 25, borderRadius: 20, textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' },
  dashBody: { display: 'grid', gridTemplateColumns: '1fr 340px', gap: 30 },
  box: { background: 'white', padding: 30, borderRadius: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.05)', marginBottom: 20 },
  alertScrollContainer: { height: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 },
  alertItem: { padding: 15, background: '#fff1f2', borderLeft: '4px solid #ef4444', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  ackBtn: { background: '#ef4444', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 11 },
  pRowMini: { display: 'flex', gap: 15, alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #f8fafc', cursor: 'pointer' },
  pAvatar: { width: 35, height: 35, background: '#eff6ff', color: '#3b82f6', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' },
  tableCard: { background: 'white', borderRadius: 24, padding: 30 },
  tHeader: { display: 'grid', gridTemplateColumns: '1.5fr 1fr 2fr 1fr', padding: '10px 15px', color: '#64748b', fontSize: 13 },
  tRow: { display: 'grid', gridTemplateColumns: '1.5fr 1fr 2fr 1fr', padding: '15px', alignItems: 'center', borderBottom: '1px solid #f8fafc' },
  pInfoCell: { display: 'flex', alignItems: 'center', gap: 12 },
  addBtn: { background: '#3b82f6', color: 'white', border: 'none', padding: '10px 20px', borderRadius: 10, fontWeight: 'bold', display: 'flex', gap: 8, cursor: 'pointer' },
  back: { border: 'none', background: 'none', color: '#3b82f6', fontWeight: 'bold', cursor: 'pointer', display: 'flex', gap: 10, marginBottom: 20 },
  profileHeader: { background: 'white', padding: 25, borderRadius: 24, display: 'flex', gap: 20, alignItems: 'center', marginBottom: 25 },
  pAvatarBig: { width: 60, height: 60, background: '#eff6ff', color: '#3b82f6', borderRadius: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: 24 },
  statusBadge: { background: '#dcfce7', color: '#10b981', padding: '6px 15px', borderRadius: 10, fontWeight: 'bold', fontSize: 11 },
  detailGrid: { display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 25 },
  videoBox: { background: '#1e293b', height: 300, borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  boxHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  activityList: { display: 'flex', flexDirection: 'column', gap: 15 },
  dot: { width: 8, height: 8, background: '#3b82f6', borderRadius: '50%', marginTop: 5 },
  activityItem: { display: 'flex', gap: 12 },
  overlay: { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: 'white', padding: 40, borderRadius: 24, width: 400 },
  form: { display: 'flex', flexDirection: 'column', gap: 15, marginTop: 20 },
  viewBtnSmall: { background: '#eff6ff', color: '#3b82f6', border: 'none', padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 12 },
  submitBtn: { background: '#3b82f6', color: 'white', border: 'none', padding: 12, borderRadius: 12, fontWeight: 'bold', cursor: 'pointer' },
  empty: { textAlign: 'center', color: '#94a3b8', fontSize: 14, padding: 20 }
};

export default App;