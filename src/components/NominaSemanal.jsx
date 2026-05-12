import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function NominaSemanal() {
  const [nomina, setNomina] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offsetSemanas, setOffsetSemanas] = useState(0); // 0 = esta semana, -1 = semana pasada, etc.
  const [rangoFechas, setRangoFechas] = useState({ inicio: null, fin: null });
  const [granTotal, setGranTotal] = useState(0);

  useEffect(() => {
    fetchNominaSemanal();
  }, [offsetSemanas]);

  const getRangoSemana = (offset) => {
    const today = new Date();
    const day = today.getDay(); // 0: Sun, 1: Mon, ..., 6: Sat
    const daysToSubtract = day === 6 ? 0 : -(day + 1);
    
    // Inicio (Sábado a las 00:00:00)
    const sabado = new Date(today);
    sabado.setDate(today.getDate() + daysToSubtract + (offset * 7));
    sabado.setHours(0, 0, 0, 0);

    // Fin (Viernes a las 23:59:59)
    const viernes = new Date(sabado);
    viernes.setDate(sabado.getDate() + 6);
    viernes.setHours(23, 59, 59, 999);

    return { inicio: sabado, fin: viernes };
  };

  const fetchNominaSemanal = async () => {
    setLoading(true);
    const { inicio, fin } = getRangoSemana(offsetSemanas);
    setRangoFechas({ inicio, fin });

    const { data: registros, error: regError } = await supabase
      .from('registros_tiempo')
      .select('empleado_id, horas_normales, horas_extra, total_ganado, empleados(nombre, metodo_pago)')
      .gte('hora_entrada', inicio.toISOString())
      .lte('hora_entrada', fin.toISOString());

    if (!regError && registros) {
      const resumen = {};
      let totalSemana = 0;

      registros.forEach((reg) => {
        const id = reg.empleado_id;
        if (!resumen[id]) {
          resumen[id] = {
            nombre: reg.empleados?.nombre || 'Desconocido',
            metodo_pago: reg.empleados?.metodo_pago || 'No registrado',
            horas_normales: 0,
            horas_extra: 0,
            total_ganado: 0
          };
        }
        resumen[id].horas_normales += Number(reg.horas_normales || 0);
        resumen[id].horas_extra += Number(reg.horas_extra || 0);
        const ganado = Number(reg.total_ganado || 0);
        resumen[id].total_ganado += ganado;
        totalSemana += ganado;
      });

      setNomina(Object.values(resumen));
      setGranTotal(totalSemana);
    }
    setLoading(false);
  };

  const formatCOP = (value) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);

  const formatoFecha = (fecha) => {
    if (!fecha) return '';
    return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatHorasTexto = (horasDecimales) => {
    if (!horasDecimales) return '0:00h';
    const num = Number(horasDecimales);
    const horas = Math.floor(num);
    const minutos = Math.round((num - horas) * 60);
    return `${horas}:${minutos.toString().padStart(2, '0')}h`;
  };

  return (
    <div className="glass-card" style={{ marginTop: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
        <h2 className="card-title" style={{ color: '#10b981', margin: 0 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px', verticalAlign: 'middle' }}><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
          Nómina Semanal
        </h2>
        
        {/* Controles de Semana */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', background: 'rgba(255,255,255,0.05)', padding: '5px 15px', borderRadius: '30px' }}>
          <button 
            onClick={() => setOffsetSemanas(prev => prev - 1)}
            style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: '5px' }}
            title="Semana Anterior"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          
          <div style={{ textAlign: 'center', minWidth: '180px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block' }}>
              {offsetSemanas === 0 ? 'Semana Actual' : offsetSemanas === -1 ? 'Semana Pasada' : `Hace ${Math.abs(offsetSemanas)} semanas`}
            </span>
            <strong style={{ fontSize: '0.95rem' }}>
              {formatoFecha(rangoFechas.inicio)} - {formatoFecha(rangoFechas.fin)}
            </strong>
          </div>

          <button 
            onClick={() => setOffsetSemanas(prev => prev + 1)}
            disabled={offsetSemanas >= 0}
            style={{ background: 'transparent', border: 'none', color: offsetSemanas >= 0 ? 'rgba(255,255,255,0.2)' : '#fff', cursor: offsetSemanas >= 0 ? 'not-allowed' : 'pointer', padding: '5px' }}
            title="Semana Siguiente"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
      </div>

      <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
        Resumen de horas trabajadas y dinero acumulado en el rango de fechas seleccionado.
      </p>

      {/* Tarjeta de Gran Total */}
      <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '16px', padding: '20px', marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h3 style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase' }}>Gran Total Nómina</h3>
          <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: '#fff' }}>Suma de todos los salarios de la semana</p>
        </div>
        <div style={{ fontSize: '2.2rem', fontWeight: 'bold', color: '#10b981' }}>
          {formatCOP(granTotal)}
        </div>
      </div>

      {loading ? (
        <div className="loading-state">Calculando nómina...</div>
      ) : nomina.length === 0 ? (
        <div className="empty-state">No hay turnos registrados en esta semana.</div>
      ) : (
        <div className="table-container">
          <table className="modern-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Datos de Pago</th>
                <th>H. Normales</th>
                <th>H. Extras</th>
                <th style={{ color: '#10b981' }}>Total a Pagar</th>
              </tr>
            </thead>
            <tbody>
              {nomina.map((item, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 'bold' }}>{item.nombre}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{item.metodo_pago}</td>
                  <td>{formatHorasTexto(item.horas_normales)}</td>
                  <td>{formatHorasTexto(item.horas_extra)}</td>
                  <td style={{ fontWeight: 'bold', color: '#10b981', fontSize: '1.1rem' }}>
                    {formatCOP(item.total_ganado)}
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
