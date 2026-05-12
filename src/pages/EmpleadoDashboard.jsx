import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function EmpleadoDashboard() {
  const { empleadoData, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  
  const [registroActivo, setRegistroActivo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmarAccion, setConfirmarAccion] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [estadisticas, setEstadisticas] = useState({ horasNormales: 0, horasExtra: 0, ganadoMes: 0 });
  const [historial, setHistorial] = useState([]);

  useEffect(() => {
    if (empleadoData) {
      checkRegistroActivo();
      fetchEstadisticas();
      fetchHistorial();
    }
  }, [empleadoData]);

  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  const checkRegistroActivo = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('registros_tiempo')
        .select('*')
        .eq('empleado_id', empleadoData.id)
        .is('hora_salida', null)
        .order('hora_entrada', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setRegistroActivo(data || null);
    } catch (err) {
      console.error(err);
      setError('No se pudo verificar el estado actual.');
    } finally {
      setLoading(false);
    }
  };

  const fetchEstadisticas = async () => {
    try {
      const today = new Date();
      const day = today.getDay();
      const daysToSubtract = day === 6 ? 0 : -(day + 1);
      const sabadoSemanaActual = new Date(today);
      sabadoSemanaActual.setDate(today.getDate() + daysToSubtract);
      sabadoSemanaActual.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from('registros_tiempo')
        .select('horas_normales, horas_extra, total_ganado')
        .eq('empleado_id', empleadoData.id)
        .gte('hora_entrada', sabadoSemanaActual.toISOString());

      if (error) throw error;

      let horasNormales = 0;
      let horasExtra = 0;
      let ganadoMes = 0;
      
      data.forEach(reg => {
        horasNormales += Number(reg.horas_normales || 0);
        horasExtra += Number(reg.horas_extra || 0);
        ganadoMes += Number(reg.total_ganado || 0);
      });

      setEstadisticas({ horasNormales, horasExtra, ganadoMes });
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const fetchHistorial = async () => {
    try {
      const { data, error } = await supabase
        .from('registros_tiempo')
        .select('*')
        .eq('empleado_id', empleadoData.id)
        .order('hora_entrada', { ascending: false });

      if (error) throw error;
      setHistorial(data);
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  const handleMarcarEntrada = async () => {
    setConfirmarAccion(null);
    setActionLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('registros_tiempo')
        .insert([{ empleado_id: empleadoData.id, hora_entrada: new Date().toISOString() }])
        .select()
        .single();

      if (error) throw error;
      
      setRegistroActivo(data);
      setSuccess('Entrada marcada exitosamente.');
      fetchHistorial();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarcarSalida = async () => {
    setConfirmarAccion(null);
    setActionLoading(true);
    setError(null);
    try {
      const entradaTime = new Date(registroActivo.hora_entrada);
      const salidaTime = new Date();
      const diffHoras = (salidaTime.getTime() - entradaTime.getTime()) / (1000 * 60 * 60);
      
      let horasNormales = 0;
      let horasExtra = 0;

      // Regla general para todos los días: > 9 horas se considera hora extra
      if (diffHoras > 9) {
        horasNormales = 9;
        horasExtra = diffHoras - 9;
      } else {
        horasNormales = diffHoras;
      }

      const totalGanado = 
        (horasNormales * (empleadoData.tarifa_hora_normal || 0)) + 
        (horasExtra * (empleadoData.tarifa_hora_extra || 0));

      const { error } = await supabase
        .from('registros_tiempo')
        .update({ 
          hora_salida: salidaTime.toISOString(),
          horas_normales: horasNormales.toFixed(2),
          horas_extra: horasExtra.toFixed(2),
          total_ganado: totalGanado.toFixed(2)
        })
        .eq('id', registroActivo.id);

      if (error) throw error;
      
      setRegistroActivo(null);
      setSuccess(`Salida marcada. Horas registradas: ${horasNormales.toFixed(1)}h normales y ${horasExtra.toFixed(1)}h extras.`);
      fetchEstadisticas();
      fetchHistorial();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const formatCOP = (value) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);

  const formatHorasTexto = (horasDecimales) => {
    if (!horasDecimales) return '0:00h';
    const num = Number(horasDecimales);
    const horas = Math.floor(num);
    const minutos = Math.round((num - horas) * 60);
    return `${horas}:${minutos.toString().padStart(2, '0')}h`;
  };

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
          Portal de Empleado <span style={{ color: 'var(--primary)' }}>JyJ</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <span style={{ color: 'var(--text-muted)' }}>Hola, {empleadoData?.nombre?.split(' ')[0]}</span>
          <button onClick={handleLogout} className="action-btn btn-delete" style={{ margin: 0 }}>
            Cerrar Sesión
          </button>
        </div>
      </nav>

      {/* Menú de Pestañas (Tabs) */}
      <div style={{ padding: '30px 20px 10px', display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button style={tabButtonStyle('dashboard')} onClick={() => setActiveTab('dashboard')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle', marginRight: '8px' }}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
          Mi Panel de Asistencia
        </button>
        <button style={tabButtonStyle('historial')} onClick={() => setActiveTab('historial')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle', marginRight: '8px' }}><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          Mi Historial de Turnos
        </button>
        <button style={tabButtonStyle('perfil')} onClick={() => setActiveTab('perfil')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: 'middle', marginRight: '8px' }}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          Mi Perfil
        </button>
      </div>

      <div style={{ padding: '10px 0 40px' }}>
        
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="empleados-dashboard" style={{ marginTop: '0' }}>
            <div className="glass-card" style={{ textAlign: 'center', padding: '60px 30px' }}>
              <h1 className="dashboard-header" style={{ marginBottom: '10px' }}>
                Resumen Semanal
              </h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: '40px', fontSize: '1.1rem' }}>
                Controla tus horas y ganancias de esta semana.
              </p>



              {/* Resumen de la Semana */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                gap: '20px', 
                marginBottom: '40px',
                flexWrap: 'wrap' 
              }}>
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '16px', minWidth: '150px' }}>
                  <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '10px' }}>H. Normales</h3>
                  <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#fff' }}>{formatHorasTexto(estadisticas.horasNormales).replace('h', '')} <span style={{fontSize: '1rem', color: 'var(--primary)'}}>hrs</span></p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '16px', minWidth: '150px' }}>
                  <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '10px' }}>H. Extras</h3>
                  <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#fff' }}>{formatHorasTexto(estadisticas.horasExtra).replace('h', '')} <span style={{fontSize: '1rem', color: 'var(--primary)'}}>hrs</span></p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '16px', minWidth: '200px' }}>
                  <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '10px' }}>Total Acumulado</h3>
                  <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#10b981' }}>{formatCOP(estadisticas.ganadoMes)}</p>
                </div>
              </div>

              {loading ? (
                <div className="loading-state">Cargando estado...</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
                  {registroActivo ? (
                    <>
                      <div style={{ 
                        background: 'rgba(16, 185, 129, 0.1)', 
                        color: '#34d399', 
                        padding: '10px 20px', 
                        borderRadius: '30px',
                        fontWeight: '600',
                        marginBottom: '10px'
                      }}>
                        ● Turno Activo (Entrada: {new Date(registroActivo.hora_entrada).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                      </div>

                      {confirmarAccion === 'salida' ? (
                        <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                          <p style={{ color: '#fff', fontSize: '1.2rem', marginBottom: '20px', fontWeight: 'bold' }}>
                            ¿Seguro que deseas FINALIZAR tu turno?
                          </p>
                          <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
                            <button onClick={handleMarcarSalida} className="btn" style={{ background: '#ef4444', color: '#fff', padding: '12px 25px', borderRadius: '10px' }}>
                              Sí, finalizar
                            </button>
                            <button onClick={() => setConfirmarAccion(null)} className="btn" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', padding: '12px 25px', borderRadius: '10px' }}>
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setConfirmarAccion('salida')}
                          disabled={actionLoading}
                          className="btn"
                          style={{ 
                            background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                            color: 'white',
                            fontSize: '1.2rem',
                            padding: '20px 40px',
                            borderRadius: '16px',
                            boxShadow: '0 8px 25px rgba(239, 68, 68, 0.4)'
                          }}
                        >
                          {actionLoading ? 'Registrando...' : 'Marcar Salida'}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <div style={{ 
                        background: 'rgba(255, 255, 255, 0.05)', 
                        color: 'var(--text-muted)', 
                        padding: '10px 20px', 
                        borderRadius: '30px',
                        fontWeight: '500',
                        marginBottom: '10px'
                      }}>
                        ○ Fuera de turno
                      </div>

                      {confirmarAccion === 'entrada' ? (
                        <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                          <p style={{ color: '#fff', fontSize: '1.2rem', marginBottom: '20px', fontWeight: 'bold' }}>
                            ¿Seguro que deseas INICIAR tu turno ahora?
                          </p>
                          <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
                            <button onClick={handleMarcarEntrada} className="btn" style={{ background: '#10b981', color: '#fff', padding: '12px 25px', borderRadius: '10px' }}>
                              Sí, iniciar turno
                            </button>
                            <button onClick={() => setConfirmarAccion(null)} className="btn" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', padding: '12px 25px', borderRadius: '10px' }}>
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setConfirmarAccion('entrada')}
                          disabled={actionLoading}
                          className="btn"
                          style={{ 
                            background: 'linear-gradient(135deg, #10b981, #059669)',
                            color: 'white',
                            fontSize: '1.2rem',
                            padding: '20px 40px',
                            borderRadius: '16px',
                            boxShadow: '0 8px 25px rgba(16, 185, 129, 0.4)'
                          }}
                        >
                          {actionLoading ? 'Registrando...' : 'Marcar Entrada'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              {error && (
                <div className="alert alert-error" style={{ maxWidth: '400px', margin: '30px auto 0' }}>{error}</div>
              )}
              {success && (
                <div className="alert alert-success" style={{ maxWidth: '400px', margin: '30px auto 0' }}>{success}</div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: HISTORIAL */}
        {activeTab === 'historial' && (
          <div className="empleados-dashboard" style={{ marginTop: '0' }}>
            <div className="glass-card">
              <h2 className="card-title">
                Historial Detallado de Trabajo
              </h2>
              
              {historial.length === 0 ? (
                <div className="empty-state">Aún no tienes turnos registrados.</div>
              ) : (
                <div className="table-container">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Día y Entrada</th>
                        <th>Salida</th>
                        <th>Normales</th>
                        <th>Extras</th>
                        <th style={{ color: '#10b981' }}>Total Ganado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historial.map((reg) => (
                        <tr key={reg.id}>
                          <td>
                            {new Date(reg.hora_entrada).toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: 'short' })},{' '}
                            {new Date(reg.hora_entrada).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td>
                            {reg.hora_salida 
                              ? new Date(reg.hora_salida).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                              : <span className="badge badge-empleado" style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)' }}>Activo</span>}
                          </td>
                          <td>{reg.horas_normales ? formatHorasTexto(reg.horas_normales) : '-'}</td>
                          <td>{reg.horas_extra ? formatHorasTexto(reg.horas_extra) : '-'}</td>
                          <td style={{ fontWeight: 'bold', color: '#10b981' }}>
                            {reg.total_ganado ? formatCOP(reg.total_ganado) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PERFIL */}
        {activeTab === 'perfil' && (
          <div className="empleados-dashboard" style={{ marginTop: '0' }}>
            <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
              <h2 className="card-title" style={{ justifyContent: 'center', marginBottom: '30px' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                Datos Personales y Tarifas
              </h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'left' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase' }}>Nombre Completo</span>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#fff', marginTop: '5px' }}>{empleadoData?.nombre}</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase' }}>Correo de Acceso</span>
                  <div style={{ fontSize: '1.1rem', color: '#fff', marginTop: '5px' }}>{empleadoData?.correo}</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase' }}>Método de Pago</span>
                  <div style={{ fontSize: '1.1rem', color: '#fff', marginTop: '5px' }}>{empleadoData?.metodo_pago || 'Aún no configurado'}</div>
                </div>

                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                  <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '20px', borderRadius: '12px', flex: '1', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase' }}>Tarifa Hora Normal</span>
                    <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#10b981', marginTop: '5px' }}>
                      {formatCOP(empleadoData?.tarifa_hora_normal || 0)}
                    </div>
                  </div>
                  
                  <div style={{ background: 'rgba(59, 130, 246, 0.05)', padding: '20px', borderRadius: '12px', flex: '1', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase' }}>Tarifa Hora Extra</span>
                    <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#3b82f6', marginTop: '5px' }}>
                      {formatCOP(empleadoData?.tarifa_hora_extra || 0)}
                    </div>
                  </div>
                </div>
                
                <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '10px' }}>
                  * Si necesitas modificar algún dato de tu perfil, contacta con tu administrador.
                </p>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
