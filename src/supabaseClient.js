import { createClient } from '@supabase/supabase-js';

// Reemplaza esto con tu URL y tu clave anónima de Supabase
const supabaseUrl = 'https://cfxqbylpsejdicmutgwe.supabase.co';
const supabaseKey = 'sb_publishable_9vmMcgkFHUFCdk6AhRNBLA_uCYCB44k';

export const supabase = createClient(supabaseUrl, supabaseKey);