import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function RegistrosTiempo() {
  const [registros, setRegistros] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filtro de fecha: por defecto hoy (formato YYYY-MM-DD)
  const [fechaFiltro, setFechaFiltro] = useState(() => {
    const today = new Date();
    // Ajustar a zona horaria local (Colombia) para el input de tipo date
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    return today.toISOString().split('T')[0];
  });

  useEffect(() => {
    fetchRegistros();
  }, [fechaFiltro]);

  const fetchRegistros = async () => {
    setLoading(true);
    
    let query = supabase
      .from('registros_tiempo')
      .select(`
        *,
        empleados ( nombre )
      `)
      .order('hora_entrada', { ascending: false });

    // Si hay una fecha seleccionada, filtramos
    if (fechaFiltro) {
      // Necesitamos crear un rango para ese día
      const startOfDay = new Date(`${fechaFiltro}T00:00:00-05:00`).toISOString();
      const endOfDay = new Date(`${fechaFiltro}T23:59:59-05:00`).toISOString();
      query = query.gte('hora_entrada', startOfDay).lte('hora_entrada', endOfDay);
    }

    const { data, error } = await query;

    if (!error) {
      setRegistros(data);
    }
    setLoading(false);
  };

  const formatearFecha = (isoString) => {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleString('es-CO', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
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

  return (
    <div className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px', marginBottom: '24px' }}>
        <h2 className="card-title" style={{ margin: 0 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          Historial de Trabajo
        </h2>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Filtrar por Fecha:</label>
          <input 
            type="date" 
            className="modern-input" 
            style={{ width: 'auto', padding: '8px 12px' }}
            value={fechaFiltro}
            onChange={(e) => setFechaFiltro(e.target.value)}
          />
          <button 
            className="action-btn"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', padding: '10px 12px' }}
            onClick={() => setFechaFiltro('')}
            title="Ver Todos"
          >
            Ver Todos
          </button>
        </div>
      </div>
      
      {loading ? (
        <div className="loading-state">Cargando registros...</div>
      ) : registros.length === 0 ? (
        <div className="empty-state">No hay registros para la fecha seleccionada.</div>
      ) : (
        <div className="table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Estado</th>
                <th>Entrada</th>
                <th>Salida</th>
                <th>H.Normales</th>
                <th>H.Extras</th>
                <th>Total Ganado</th>
              </tr>
            </thead>
            <tbody>
              {registros.map((reg) => (
                <tr key={reg.id}>
                  <td style={{ fontWeight: 500 }}>{reg.empleados?.nombre || 'Desconocido'}</td>
                  <td>
                    {reg.hora_salida ? (
                      <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#cbd5e1' }}>Completado</span>
                    ) : (
                      <span className="badge badge-empleado" style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)' }}>Activo Ahora</span>
                    )}
                  </td>
                  <td>{formatearFecha(reg.hora_entrada)}</td>
                  <td>{formatearFecha(reg.hora_salida)}</td>
                  <td>
                    {reg.hora_salida ? (
                      <span className="currency-cell">{formatHorasTexto(reg.horas_normales)}</span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    {reg.hora_salida ? (
                      <span className="currency-cell">{formatHorasTexto(reg.horas_extra)}</span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    {reg.total_ganado ? (
                      <span className="currency-cell" style={{ color: '#10b981', fontWeight: 'bold' }}>{formatCOP(reg.total_ganado)}</span>
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
