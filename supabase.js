const SUPABASE_URL = "https://qthmdqaenniiomlljcan.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_QIgsRKuGP92RLDVxdUjxfg_PsjoDsV7";

const { createClient } = supabase;

window.supabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const presenceScript = document.createElement("script");
presenceScript.src = "/presence.js";
document.head.appendChild(presenceScript);
