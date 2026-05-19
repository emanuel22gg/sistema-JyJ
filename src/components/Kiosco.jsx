import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Kiosco() {
  const [documento, setDocumento] = useState('');
  const [empleado, setEmpleado] = useState(null);
  const [registroActivo, setRegistroActivo] = useState(null);
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
  const [loading, setLoading] = useState(false);

  const buscarEmpleado = async (e) => {
    e.preventDefault();
    if (!documento.trim()) return;
    
    setLoading(true);
    setMensaje({ texto: '', tipo: '' });
    
    try {
      const { data: empData, error: empError } = await supabase
        .from('empleados')
        .select('*')
        .eq('documento', documento)
        .single();

      if (empError || !empData) throw new Error('Empleado no encontrado');
      setEmpleado(empData);

      const { data: regData } = await supabase
        .from('registros_tiempo')
        .select('*')
        .eq('empleado_id', empData.id)
        .is('hora_salida', null)
        .order('hora_entrada', { ascending: false })
        .limit(1)
        .single();

      setRegistroActivo(regData || null);
    } catch (err) {
      setMensaje({ texto: 'Documento no registrado en el sistema.', tipo: 'error' });
      setEmpleado(null);
    } finally {
      setLoading(false);
    }
  };

  const marcarEntrada = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('registros_tiempo')
        .insert([{ empleado_id: empleado.id, hora_entrada: new Date().toISOString() }]);

      if (error) throw error;
      setMensaje({ texto: `¡Entrada registrada exitosamente para ${empleado.nombre}!`, tipo: 'success' });
    } catch (err) {
      setMensaje({ texto: 'Error al marcar entrada.', tipo: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const marcarSalida = async () => {
    setLoading(true);
    try {
      const entradaTime = new Date(registroActivo.hora_entrada);
      const salidaTime = new Date();
      const diffHoras = (salidaTime.getTime() - entradaTime.getTime()) / (1000 * 60 * 60);

      let horasNormales = 0;
      let horasExtra = 0;

      if (diffHoras > 9) {
        horasNormales = 9;
        horasExtra = diffHoras - 9;
      } else {
        horasNormales = diffHoras;
      }

      const totalGanado = 
        (horasNormales * (empleado.tarifa_hora_normal || 0)) + 
        (horasExtra * (empleado.tarifa_hora_extra || 0));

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
      setMensaje({ texto: `¡Salida registrada para ${empleado.nombre}!`, tipo: 'success' });
    } catch (err) {
      setMensaje({ texto: 'Error al marcar salida.', tipo: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const resetKiosco = () => {
    setDocumento('');
    setEmpleado(null);
    setRegistroActivo(null);
    setMensaje({ texto: '', tipo: '' });
  };

  return (
    <div style={{ width: '100%', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
      <div className="glass-card" style={{ padding: '50px 30px' }}>
        <h1 style={{color: '#10b981', marginBottom: '10px'}}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '10px'}}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          Kiosco de Asistencia
        </h1>
        <p style={{color: 'var(--text-muted)', marginBottom: '40px'}}>Ingresa tu documento de identidad para registrar tu entrada o salida.</p>
        
        {!empleado ? (
          <form onSubmit={buscarEmpleado}>
            <input 
              type="number" 
              className="modern-input" 
              placeholder="Ej. 123456789"
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              style={{ fontSize: '1.5rem', textAlign: 'center', padding: '20px', letterSpacing: '2px', maxWidth: '400px' }}
              required
              autoFocus
            />
            <button type="submit" className="btn btn-primary" style={{ width: '100%', maxWidth: '400px', marginTop: '20px', padding: '15px', fontSize: '1.2rem' }} disabled={loading}>
              {loading ? 'Buscando...' : 'Buscar Empleado'}
            </button>
          </form>
        ) : (
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '30px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <h2 style={{color: '#fff', fontSize: '1.8rem', marginBottom: '5px'}}>{empleado.nombre}</h2>
            <p style={{color: 'var(--text-muted)', marginBottom: '30px'}}>Documento: {empleado.documento}</p>

            <div>
              {!registroActivo ? (
                <>
                  <div style={{ background: 'rgba(255,255,255,0.05)', padding: '10px', borderRadius: '30px', display: 'inline-block', marginBottom: '20px' }}>
                    ○ Fuera de turno
                  </div>
                  <button onClick={marcarEntrada} disabled={loading} className="btn" style={{ background: '#10b981', color: '#fff', width: '100%', padding: '20px', fontSize: '1.3rem', borderRadius: '15px', boxShadow: '0 8px 25px rgba(16, 185, 129, 0.3)' }}>
                    {loading ? 'Registrando...' : 'Confirmar Entrada'}
                  </button>
                </>
              ) : (
                <>
                  <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#34d399', padding: '10px 20px', borderRadius: '30px', display: 'inline-block', marginBottom: '20px', fontWeight: 'bold' }}>
                    ● Turno Activo (Entrada: {new Date(registroActivo.hora_entrada).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                  </div>
                  <button onClick={marcarSalida} disabled={loading} className="btn" style={{ background: '#ef4444', color: '#fff', width: '100%', padding: '20px', fontSize: '1.3rem', borderRadius: '15px', boxShadow: '0 8px 25px rgba(239, 68, 68, 0.3)' }}>
                    {loading ? 'Registrando...' : 'Confirmar Salida'}
                  </button>
                </>
              )}
            </div>
            
            <button onClick={() => {setEmpleado(null); setDocumento(''); setMensaje({texto:'', tipo:''});}} style={{marginTop: '30px', background: 'transparent', color: '#94a3b8', border: 'none', cursor: 'pointer', textDecoration: 'underline', fontSize: '1rem'}}>
              Cancelar / Volver
            </button>
          </div>
        )}

        {mensaje.texto && mensaje.tipo === 'error' && (
          <div className="alert alert-error" style={{ marginTop: '20px', justifyContent: 'center', fontSize: '1.1rem', fontWeight: 'bold' }}>
            {mensaje.texto}
          </div>
        )}

        {/* Modal de Éxito */}
        {mensaje.tipo === 'success' && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
            <div className="glass-card" style={{ padding: '50px 40px', textAlign: 'center', width: '90%', maxWidth: '500px', margin: 0, background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              <div style={{ background: '#10b981', color: '#fff', width: '80px', height: '80px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 0 30px rgba(16, 185, 129, 0.5)' }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              </div>
              <h2 style={{ color: '#fff', fontSize: '2rem', marginBottom: '15px' }}>¡Confirmado!</h2>
              <p style={{ color: '#e2e8f0', fontSize: '1.3rem', marginBottom: '40px' }}>{mensaje.texto}</p>
              <button 
                onClick={resetKiosco}
                className="btn" 
                style={{ background: '#10b981', color: '#fff', width: '100%', padding: '20px', fontSize: '1.4rem', borderRadius: '15px', fontWeight: 'bold' }}
                autoFocus
              >
                Aceptar y Finalizar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
