// Spike, part 1: anonymous insert and realtime on Supabase, no login.
// Client A plays tab A and listens for inserts. Client B plays tab B and inserts one row.
// Both use only the publishable (anon) key, the same key a browser tab would hold.
// Setup once: run spike/setup.sql in the Supabase SQL editor.
// Run: node --env-file-if-exists=.env.local spike/supabase.mjs
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_ANON_KEY
const missing = [!url && 'SUPABASE_URL', !key && 'SUPABASE_ANON_KEY'].filter(Boolean)
if (missing.length) {
  console.log(`Not connected: ${missing.join(' and ')} not set. Run \`hack secret set <NAME>\` for each, then \`hack secret env\`.`)
  process.exit(1)
}

const fail = (line) => {
  console.log(line)
  process.exit(1)
}
const options = { auth: { persistSession: false } }
const tabA = createClient(url, key, options)
const tabB = createClient(url, key, options)
const row = { class_code: 'spike', item_id: 'q02', part: 1, was_wrong: true, user_said_ok: true }
const started = Date.now()

let heard
const heardRow = new Promise((resolve) => { heard = resolve })
const subscribed = new Promise((resolve, reject) => {
  tabA
    .channel('spike')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'round_results' }, (msg) => heard(msg.new))
    .subscribe((status, err) => {
      if (status === 'SUBSCRIBED') resolve()
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(new Error(`${status} ${err?.message ?? ''}`))
    })
})
const within = (promise, ms) => Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(undefined), ms))])

try {
  await within(subscribed.then(() => true), 15000).then((ok) => {
    if (!ok) throw new Error('no answer in 15 s')
  })
} catch (e) {
  fail(`FAIL: tab A could not subscribe (${e.message}). Check the URL and key.`)
}
console.log(`tab A subscribed after ${Date.now() - started} ms`)

const insertAt = Date.now()
const { error } = await tabB.from('round_results').insert(row)
if (error) {
  fail(`FAIL: anonymous insert refused: ${error.code ?? ''} ${error.message}. If the grant and policy from spike/setup.sql are in place, this kills the idea as written.`)
}
console.log(`tab B insert returned no error after ${Date.now() - insertAt} ms`)

const got = await within(heardRow, 5000)
if (!got) {
  fail('FAIL, not a kill: insert worked but tab A heard nothing in 5 s. The select policy or the realtime publication is missing. See spike/setup.sql.')
}
console.log(`tab A heard the row ${Date.now() - insertAt} ms after the insert started: ${JSON.stringify(got)}`)

const { count, error: readError } = await tabA.from('round_results').select('*', { count: 'exact', head: true })
console.log(readError
  ? `raw rows readable by any visitor: no (${readError.message})`
  : `raw rows readable by any visitor: yes, ${count} rows. Totals should move to the class_totals function before real students use it.`)

const { data: totals, error: rpcError } = await tabA.rpc('class_totals', { code: 'spike' })
console.log(rpcError
  ? `class_totals function: not working (${rpcError.message})`
  : `class_totals function returned ${totals.length} groups, first: ${JSON.stringify(totals[0])}`)

console.log(`seconds from start to first real value: ${((Date.now() - started) / 1000).toFixed(2)}`)
console.log('PASS')
process.exit(0)
