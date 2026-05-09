import { supabase } from './supabase'

// ── Categories ────────────────────────────────────────────────

export async function getCategories() {
  const { data, error } = await supabase
    .from('categories').select('*').eq('active', true).order('name')
  if (error) throw error
  return data
}

export async function upsertCategory(category) {
  const { data, error } = await supabase
    .from('categories').upsert(category).select().single()
  if (error) throw error
  return data
}

// ── Questions ─────────────────────────────────────────────────

export async function getQuestions({ categoryId, difficulty, activeOnly = true } = {}) {
  let q = supabase.from('questions').select('*, categories(name, icon)')
  if (categoryId) q = q.eq('category_id', categoryId)
  if (difficulty) q = q.eq('difficulty', difficulty)
  if (activeOnly) q = q.eq('active', true)
  q = q.order('created_at', { ascending: false })
  const { data, error } = await q
  if (error) throw error
  return data
}

export async function getGameQuestions(categoryIds, perCategory = 5) {
  const results = {}
  await Promise.all(categoryIds.map(async (catId) => {
    const { data, error } = await supabase
      .from('questions').select('*')
      .eq('category_id', catId).eq('active', true)
      .limit(perCategory * 3)
    if (error) throw error
    const shuffled = (data || []).sort(() => Math.random() - 0.5)
    results[catId] = shuffled.slice(0, perCategory)
  }))
  return results
}

export async function insertQuestion(question) {
  const { data, error } = await supabase
    .from('questions').insert(question).select().single()
  if (error) throw error
  return data
}

export async function bulkInsertQuestions(questions) {
  const { data, error } = await supabase
    .from('questions').insert(questions).select()
  if (error) throw error
  return data
}

export async function updateQuestion(id, updates) {
  const { data, error } = await supabase
    .from('questions').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function toggleQuestionActive(id, active) {
  return updateQuestion(id, { active })
}

export async function deleteQuestion(id) {
  const { error } = await supabase.from('questions').delete().eq('id', id)
  if (error) throw error
}

// ── Sessions ──────────────────────────────────────────────────

export async function createSession(player1Name, player2Name, categoryIds, roomId = null) {
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      player1_name: player1Name,
      player2_name: player2Name,
      categories_played: categoryIds,
      ...(roomId ? { room_id: roomId } : {}),
    })
    .select().single()
  if (error) throw error
  return data
}

export async function updateSession(id, updates) {
  const { data, error } = await supabase
    .from('sessions').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function saveGameState(id, gameState) {
  return updateSession(id, {
    game_state: gameState,
    last_active_at: new Date().toISOString(),
    player1_score: gameState.scores[0],
    player2_score: gameState.scores[1],
    questions_answered: Object.keys(gameState.used || {}).length,
  })
}

export async function getResumableSession(p1, p2) {
  const { data, error } = await supabase
    .from('sessions').select('*')
    .eq('completed', false).eq('archived', false)
    .or(`and(player1_name.eq.${p1},player2_name.eq.${p2}),and(player1_name.eq.${p2},player2_name.eq.${p1})`)
    .not('game_state', 'is', null)
    .order('last_active_at', { ascending: false })
    .limit(1).maybeSingle()
  if (error) throw error
  return data
}

export async function archiveSession(id) {
  return updateSession(id, { archived: true })
}

export async function deleteSession(id) {
  const { error } = await supabase.from('sessions').delete().eq('id', id)
  if (error) throw error
}

export async function getSessions({ limit = 50, includeArchived = false, roomId } = {}) {
  let q = supabase.from('sessions').select('*, rooms(name,code)')
    .order('created_at', { ascending: false }).limit(limit)
  if (!includeArchived) q = q.eq('archived', false)
  if (roomId) q = q.eq('room_id', roomId)
  const { data, error } = await q
  if (error) throw error
  return data
}

// ── Rooms ─────────────────────────────────────────────────────

export async function getRooms({ activeOnly = false } = {}) {
  let q = supabase.from('rooms').select('*').order('created_at', { ascending: false })
  if (activeOnly) q = q.eq('active', true)
  const { data, error } = await q
  if (error) throw error
  return data
}

export async function getRoomByCode(code) {
  const { data, error } = await supabase
    .from('rooms').select('*')
    .eq('code', code.toUpperCase().trim()).eq('active', true)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getRoomWithStats(roomId) {
  const [roomRes, sessionsRes, membersRes] = await Promise.all([
    supabase.from('rooms').select('*').eq('id', roomId).single(),
    supabase.from('sessions').select('*').eq('room_id', roomId)
      .order('created_at', { ascending: false }),
    supabase.from('room_members').select('*').eq('room_id', roomId)
      .order('joined_at'),
  ])
  if (roomRes.error) throw roomRes.error
  return {
    room: roomRes.data,
    sessions: sessionsRes.data || [],
    members: membersRes.data || [],
  }
}

export async function createRoom({ name, code, description }) {
  const { data, error } = await supabase
    .from('rooms').insert({ name, code: code.toUpperCase(), description })
    .select().single()
  if (error) throw error
  return data
}

export async function updateRoom(id, updates) {
  const { data, error } = await supabase
    .from('rooms').update(updates).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function closeRoom(id) {
  return updateRoom(id, { active: false })
}

export async function reopenRoom(id) {
  return updateRoom(id, { active: true })
}

export async function deleteRoom(id) {
  const { error } = await supabase.from('rooms').delete().eq('id', id)
  if (error) throw error
}

export async function trackRoomMember(roomId, playerName) {
  const { error } = await supabase.from('room_members')
    .upsert({ room_id: roomId, player_name: playerName }, { onConflict: 'room_id,player_name' })
  if (error) console.warn('trackRoomMember:', error.message)
}

export function generateRoomCode() {
  const words = ['PIZZA','TACO','JAZZ','NEON','BOLT','CREW','DUSK','FERN','GLOW','HAZE','IRIS','JADE','KITE','LIME','MIST','NOVA','OPAL','PINE','REEF','SAGE','TIDE','VALE','WAVE','ZEAL']
  const word = words[Math.floor(Math.random() * words.length)]
  const num = Math.floor(10 + Math.random() * 90)
  return `${word}${num}`
}
