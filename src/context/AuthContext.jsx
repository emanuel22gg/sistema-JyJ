import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [empleadoData, setEmpleadoData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Revisar si hay un usuario guardado en localStorage
    const savedUser = localStorage.getItem('jyj_user');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      setSession(true);
      setUserRole(user.rol);
      setEmpleadoData(user);
    }
    setLoading(false);
  }, []);

  const login = async (documento, contrasena) => {
    const { data, error } = await supabase
      .from('empleados')
      .select('*')
      .eq('documento', documento)
      .eq('contrasena', contrasena)
      .single();

    if (error || !data) {
      throw new Error('Documento o contraseña incorrectos');
    }

    // Guardar sesión local
    localStorage.setItem('jyj_user', JSON.stringify(data));
    setSession(true);
    setUserRole(data.rol);
    setEmpleadoData(data);
    
    return data;
  };

  const logout = () => {
    localStorage.removeItem('jyj_user');
    setSession(false);
    setUserRole(null);
    setEmpleadoData(null);
  };

  return (
    <AuthContext.Provider value={{ session, userRole, empleadoData, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
