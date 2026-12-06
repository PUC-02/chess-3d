import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "DÁN_PROJECT_URL_CỦA_BẠN";
const supabaseKey = "DÁN_PUBLISHABLE_KEY_CỦA_BẠN";

export const supabase = createClient(supabaseUrl, supabaseKey);
