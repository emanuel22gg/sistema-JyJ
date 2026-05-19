import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import './Empleados.css';

// ── Helpers de formato ────────────────────────────────────────────────────────

const formatCOP = (value) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);

const formatMiles = (raw) => {
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('es-CO').format(Number(digits));
};

const parseMiles = (formatted) =>
  parseInt(String(formatted).replace(/\D/g, ''), 10) || 0;

// ── Estado inicial del formulario ─────────────────────────────────────────────

const initialForm = {
  nombre: '',
  documento: '',
  contrasena: '',
  metodo_pago: '',
  rol: 'empleado',
  tarifa_hora_normal: '',
  tarifa_hora_extra: '',
};

// ── Componente ────────────────────────────────────────────────────────────────

export default function Empleados() {
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null); // null = modo crear
  const [empleados, setEmpleados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchEmpleados = async () => {
    setLoading(true);
    const { data, error: fetchError } = await supabase
      .from('empleados')
      .select('*')
      .neq('rol', 'admin')
      .order('creado_en', { ascending: false });

    if (fetchError) {
      setError(`No se pudo cargar la lista: ${fetchError.message}`);
    } else {
      setEmpleados(data);
    }
    setLoading(false);
  };

  useEffect(() => { fetchEmpleados(); }, []);

  // Limpiar mensajes después de un tiempo
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  // ── Handlers del formulario ────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'tarifa_hora_normal' || name === 'tarifa_hora_extra') {
      setForm((prev) => ({ ...prev, [name]: formatMiles(value) }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCancelarEdicion = () => {
    setEditingId(null);
    setForm(initialForm);
    setError(null);
    setSuccess(null);
  };

  // ── Crear / Actualizar ───────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.nombre.trim() || !form.documento.trim() || !form.contrasena.trim()) {
      setError('El nombre, documento y contraseña son obligatorios.');
      return;
    }

    setSaving(true);

    if (editingId) {
      // ── Actualizar ────────────────────────────────────────────────────────
      const { error: updateError } = await supabase
        .from('empleados')
        .update({
          nombre: form.nombre.trim(),
          documento: form.documento.trim(),
          contrasena: form.contrasena.trim(),
          metodo_pago: form.metodo_pago.trim(),
          rol: form.rol,
          tarifa_hora_normal: parseMiles(form.tarifa_hora_normal),
          tarifa_hora_extra: parseMiles(form.tarifa_hora_extra),
        })
        .eq('id', editingId);

      if (updateError) {
        setError(`Error al actualizar: ${updateError.message}`);
      } else {
        setSuccess('Empleado actualizado correctamente.');
        setEditingId(null);
        setForm(initialForm);
        await fetchEmpleados();
      }
    } else {
      // ── Insertar ──────────────────────────────────────────────────────────
      const { error: insertError } = await supabase.from('empleados').insert([
        {
          nombre: form.nombre.trim(),
          documento: form.documento.trim(),
          contrasena: form.contrasena.trim(),
          metodo_pago: form.metodo_pago.trim(),
          rol: form.rol,
          tarifa_hora_normal: parseMiles(form.tarifa_hora_normal),
          tarifa_hora_extra: parseMiles(form.tarifa_hora_extra),
        },
      ]);

      if (insertError) {
        setError(`Error al guardar: ${insertError.message}`);
      } else {
        setSuccess('Empleado guardado correctamente.');
        setForm(initialForm);
        await fetchEmpleados();
      }
    }

    setSaving(false);
  };

  // ── Editar: rellena el formulario con los datos del empleado ───────────────

  const handleEditar = (emp) => {
    setEditingId(emp.id);
    setForm({
      nombre: emp.nombre,
      documento: emp.documento || '',
      contrasena: emp.contrasena || '',
      metodo_pago: emp.metodo_pago || '',
      rol: emp.rol,
      tarifa_hora_normal: formatMiles(String(emp.tarifa_hora_normal)),
      tarifa_hora_extra: formatMiles(String(emp.tarifa_hora_extra)),
    });
    setError(null);
    setSuccess(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Eliminar ───────────────────────────────────────────────────────────────

  const handleEliminar = async (emp) => {
    if (!window.confirm(`¿Estás seguro de eliminar a "${emp.nombre}"? Esta acción no se puede deshacer.`)) return;

    setDeletingId(emp.id);
    const { error: deleteError } = await supabase
      .from('empleados')
      .delete()
      .eq('id', emp.id);

    if (deleteError) {
      setError(`Error al eliminar: ${deleteError.message}`);
    } else {
      setSuccess(`"${emp.nombre}" eliminado correctamente.`);
      await fetchEmpleados();
    }
    setDeletingId(null);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="empleados-dashboard">
      <h1 className="dashboard-header">Gestión de Empleados</h1>

      {/* ── Formulario crear / editar ── */}
      <div className="glass-card">
        <h2 className="card-title">
          {editingId ? (
            <>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
              Editar Empleado
            </>
          ) : (
            <>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>
              Nuevo Empleado
            </>
          )}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="input-group">
              <label>Nombre Completo</label>
              <input
                className="modern-input"
                type="text"
                name="nombre"
                placeholder="Ej. María García"
                value={form.nombre}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Número de Documento</label>
              <input
                className="modern-input"
                type="number"
                name="documento"
                placeholder="Ej. 123456789"
                value={form.documento}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Contraseña</label>
              <input
                className="modern-input"
                type="text"
                name="contrasena"
                placeholder="Contraseña"
                value={form.contrasena}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Método de Pago (Nequi, Banco, etc.)</label>
              <input
                className="modern-input"
                type="text"
                name="metodo_pago"
                placeholder="Ej. Nequi - 3001234567"
                value={form.metodo_pago}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Rol</label>
              <select className="modern-input" name="rol" value={form.rol} onChange={handleChange}>
                <option value="empleado">Empleado</option>
                <option value="admin">Administrador</option>
              </select>
            </div>

            <div className="input-group">
              <label>Tarifa Hora Normal</label>
              <input
                className="modern-input"
                type="text"
                name="tarifa_hora_normal"
                placeholder="Ej. 15.000"
                value={form.tarifa_hora_normal}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label>Tarifa Hora Extra</label>
              <input
                className="modern-input"
                type="text"
                name="tarifa_hora_extra"
                placeholder="Ej. 22.500"
                value={form.tarifa_hora_extra}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? (
                <>
                  <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line></svg>
                  Guardando...
                </>
              ) : editingId ? (
                'Actualizar Empleado'
              ) : (
                'Guardar Empleado'
              )}
            </button>

            {editingId && (
              <button type="button" className="btn btn-secondary" onClick={handleCancelarEdicion}>
                Cancelar
              </button>
            )}
          </div>

          {error && (
            <div className="alert alert-error">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
              {error}
            </div>
          )}
          {success && (
            <div className="alert alert-success">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              {success}
            </div>
          )}
        </form>
      </div>

      {/* ── Lista de empleados ── */}
      <div className="glass-card">
        <h2 className="card-title">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
          Directorio de Empleados
        </h2>

        {loading ? (
          <div className="loading-state">
             <svg className="animate-spin" style={{ display: 'inline-block', marginBottom: '10px' }} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line></svg>
             <p>Cargando información...</p>
          </div>
        ) : empleados.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5, marginBottom: '10px' }}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            <p>No hay empleados registrados en el sistema.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Documento</th>
                  <th>Datos de Pago</th>
                  <th>Tarifa Normal</th>
                  <th>Tarifa Extra</th>
                  <th style={{ textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {empleados.map((emp) => (
                  <tr
                    key={emp.id}
                    className={editingId === emp.id ? 'row-editing' : ''}
                  >
                    <td style={{ fontWeight: 500 }}>{emp.nombre}</td>
                    <td>{emp.documento}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{emp.metodo_pago || '-'}</td>
                    <td className="currency-cell">{formatCOP(emp.tarifa_hora_normal)}</td>
                    <td className="currency-cell" style={{ color: '#3b82f6' }}>{formatCOP(emp.tarifa_hora_extra)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="action-btn btn-edit"
                        onClick={() => handleEditar(emp)}
                        disabled={!!deletingId}
                        title="Editar"
                      >
                        Editar
                      </button>
                      <button
                        className="action-btn btn-delete"
                        onClick={() => handleEliminar(emp)}
                        disabled={deletingId === emp.id}
                        title="Eliminar"
                      >
                        {deletingId === emp.id ? '...' : 'Eliminar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <style>{`
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
