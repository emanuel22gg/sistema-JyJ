import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function NominaSemanal() {
  const [nomina, setNomina] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNominaSemanal();
  }, []);

  const getLunesSemanaActual = () => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1); // Ajustar si es domingo
    const lunes = new Date(today.setDate(diff));
    lunes.setHours(0, 0, 0, 0);
    return lunes;
  };

  const fetchNominaSemanal = async () => {
    setLoading(true);
    const lunes = getLunesSemanaActual().toISOString();

    const { data: registros, error: regError } = await supabase
      .from('registros_tiempo')
      .select('empleado_id, horas_normales, horas_extra, total_ganado, empleados(nombre, metodo_pago)')
      .gte('hora_entrada', lunes);

    if (!regError && registros) {
      // Agrupar por empleado
      const resumen = {};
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
        resumen[id].total_ganado += Number(reg.total_ganado || 0);
      });

      setNomina(Object.values(resumen));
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

  return (
    <div className="glass-card" style={{ marginTop: '20px' }}>
      <h2 className="card-title" style={{ color: '#10b981' }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
        Nómina de esta Semana (Pagos)
      </h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
        Resumen automático de horas trabajadas y dinero acumulado desde el lunes hasta hoy. Ideal para los pagos de los viernes.
      </p>

      {loading ? (
        <div className="loading-state">Calculando nómina...</div>
      ) : nomina.length === 0 ? (
        <div className="empty-state">No hay turnos registrados esta semana.</div>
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
                  <td>{item.horas_normales.toFixed(1)}h</td>
                  <td>{item.horas_extra.toFixed(1)}h</td>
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
