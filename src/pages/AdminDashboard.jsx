import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Empleados from '../components/Empleados';
import RegistrosTiempo from '../components/RegistrosTiempo';
import NominaSemanal from '../components/NominaSemanal';
import Kiosco from '../components/Kiosco';

export default function AdminDashboard() {
  const { empleadoData, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('nomina');
  const [kioscoMode, setKioscoMode] = useState(() => {
    return localStorage.getItem('jyj_kiosco_mode') === 'true';
  });
  const [promptExitPassword, setPromptExitPassword] = useState(false);
  const [exitPasswordInput, setExitPasswordInput] = useState('');
  const [exitError, setExitError] = useState('');

  const handleSetKioscoMode = (value) => {
    setKioscoMode(value);
    if (value) {
      localStorage.setItem('jyj_kiosco_mode', 'true');
    } else {
      localStorage.removeItem('jyj_kiosco_mode');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('jyj_kiosco_mode');
    logout();
    navigate('/login');
  };

  const tabButtonStyle = (tabName) => ({
    padding: '12px 24px',
    background: activeTab === tabName ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
    color: '#fff',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'all 0.3s ease',
    boxShadow: activeTab === tabName ? '0 4px 15px rgba(59, 130, 246, 0.4)' : 'none',
  });

  if (kioscoMode) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', padding: '20px' }}>
        <button 
          onClick={() => setPromptExitPassword(true)}
          className="btn" 
          style={{ alignSelf: 'flex-start', marginBottom: '20px', background: 'rgba(255,255,255,0.1)', color: '#fff' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px', verticalAlign: 'middle' }}><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
          Salir del Kiosco (Volver al Dashboard)
        </button>
        
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Kiosco />
        </div>

        {promptExitPassword && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <div className="glass-card" style={{ padding: '30px', textAlign: 'center', width: '90%', maxWidth: '400px', margin: 0 }}>
              <h3 style={{ color: '#fff', marginBottom: '20px' }}>Seguridad del Kiosco</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Ingresa tu contraseña de administrador para salir.</p>
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (exitPasswordInput === empleadoData.contrasena) {
                    handleSetKioscoMode(false);
                    setPromptExitPassword(false);
                    setExitPasswordInput('');
                    setExitError('');
                  } else {
                    setExitError('Contraseña incorrecta');
                  }
                }}
              >
                <input 
                  type="password" 
                  className="modern-input" 
                  value={exitPasswordInput} 
                  onChange={(e) => setExitPasswordInput(e.target.value)}
                  placeholder="Contraseña"
                  style={{ width: '100%', marginBottom: '20px', textAlign: 'center' }}
                  autoFocus
                />
                {exitError && <p style={{ color: '#ef4444', marginBottom: '15px' }}>{exitError}</p>}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button 
                    type="submit"
                    className="btn btn-primary" style={{ flex: 1 }}
                  >
                    Confirmar
                  </button>
                  <button type="button" onClick={() => { setPromptExitPassword(false); setExitPasswordInput(''); setExitError(''); }} className="btn btn-secondary" style={{ flex: 1 }}>
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {/* Navbar Superior */}
      <nav style={{ 
        background: 'rgba(15, 23, 42, 0.8)', 
        backdropFilter: 'blur(10px)', 
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        padding: '15px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ fontWeight: 'bold', fontSize: '1.2rem', color: '#fff' }}>
          Admin Panel <span style={{ color: 'var(--primary)' }}>JyJ</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <span style={{ color: 'var(--text-muted)' }}>Hola, {empleadoData?.nombre}</span>
          <button onClick={handleLogout} className="action-btn btn-delete" style={{ margin: 0 }}>
            Cerrar Sesión
          </button>
        </div>
      </nav>

      {/* Menú de Pestañas (Tabs) */}
      <div style={{ padding: '30px 20px 10px', display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button style={tabButtonStyle('nomina')} onClick={() => setActiveTab('nomina')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle', marginRight: '8px' }}><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
          Nómina Semanal
        </button>
        <button style={tabButtonStyle('historial')} onClick={() => setActiveTab('historial')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle', marginRight: '8px' }}><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          Historial de Turnos
        </button>
        <button style={tabButtonStyle('empleados')} onClick={() => setActiveTab('empleados')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle', marginRight: '8px' }}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
          Gestión de Personal
        </button>
        <button 
          onClick={() => handleSetKioscoMode(true)}
          style={{
            padding: '12px 24px',
            background: 'linear-gradient(135deg, #10b981, #059669)',
            color: '#fff',
            border: 'none',
            borderRadius: '12px',
            cursor: 'pointer',
            fontWeight: 'bold',
            transition: 'all 0.3s ease',
            boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle', marginRight: '8px' }}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          Abrir Modo Kiosco
        </button>
      </div>

      {/* Contenedor Dinámico */}
      <div style={{ padding: '10px 0 40px' }}>
        {activeTab === 'nomina' && (
          <div className="empleados-dashboard" style={{ marginTop: '0' }}>
            <NominaSemanal />
          </div>
        )}
        
        {activeTab === 'historial' && (
          <div className="empleados-dashboard" style={{ marginTop: '0' }}>
            <RegistrosTiempo />
          </div>
        )}

        {activeTab === 'empleados' && (
          <Empleados />
        )}
      </div>
    </div>
  );
}
