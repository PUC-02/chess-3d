import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://tqzoldxwokqndmnsjyxz.supabase.co";
const supabaseKey = "sb_publishable_0WoN7uxOMaE0Z5VTvToIgg_n_YCNCi_";

export const supabase = createClient(supabaseUrl, supabaseKey);
