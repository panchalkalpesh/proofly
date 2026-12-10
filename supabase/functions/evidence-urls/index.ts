// Edge Function: given a valid share token, returns short-lived signed URLs for evidence images.
// Deploy with "Verify JWT" OFF (the browser calls it with the publishable key).
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  try {
    const { token } = await req.json()
    if (typeof token !== 'string' || token.length < 16) return json({ error: 'invalid' }, 400)

    const url = Deno.env.get('SUPABASE_URL')!
    // Validate the token through the same RPC the client portal uses.
    const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!)
    const { data: project } = await anon.rpc('get_shared_project', { p_token: token })
    if (!project) return json({ error: 'invalid' }, 404)

    // Service role stays server-side; used only to sign URLs for paths returned by the validated RPC.
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const urls: Record<string, string> = {}
    for (const u of project.updates as { id: string; evidence_path: string | null }[]) {
      if (!u.evidence_path) continue
      const { data } = await admin.storage.from('evidence').createSignedUrl(u.evidence_path, 300)
      if (data?.signedUrl) urls[u.id] = data.signedUrl
    }
    return json({ urls })
  } catch {
    return json({ error: 'bad request' }, 400)
  }
})
