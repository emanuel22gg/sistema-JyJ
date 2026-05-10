import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Empleados from '../components/Empleados';
import RegistrosTiempo from '../components/RegistrosTiempo';
import NominaSemanal from '../components/NominaSemanal';

export default function AdminDashboard() {
  const { empleadoData, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('nomina');

  const handleLogout = () => {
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
