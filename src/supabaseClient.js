import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://bbqfcyvillwaheawpojd.supabase.co'
const supabaseKey = 'sb_publishable_eoV_w13FUb9RlVry8vf8jw_7fhcGrcW'

export const supabase = createClient(supabaseUrl, supabaseKey)