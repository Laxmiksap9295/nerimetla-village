
// ========================================
// NERIMETLA VILLAGE - SUPABASE CONNECTION
// ========================================

const SUPABASE_URL = "https://qwvgnfjclexcbvjcllnv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_7qhLStU4t4LHp_d7xfyPJg_hQXH__uR";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// Check whether Supabase is connected
console.log("Nerimetla Supabase client initialized");
