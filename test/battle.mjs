import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { initializeApp, deleteApp } from 'firebase/app'
import { connectDatabaseEmulator, getDatabase, get, ref, set, onValue } from 'firebase/database'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const endpoint = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? ''
assert.match(endpoint, /^(localhost|127\.0\.0\.1):\d+$/, 'Use npm test with the local emulator')
const app = initializeApp({ projectId: 'demo-wave', databaseURL: 'https://demo-wave-default-rtdb.firebaseio.com' })
const db = getDatabase(app)
connectDatabaseEmulator(db, '127.0.0.1', Number(endpoint.split(':')[1]))
globalThis.testDB = db
const server = await createServer({
  configFile: false, envFile: false, appType: 'custom', esbuild: { jsx: 'automatic' },
  server: { middlewareMode: true, hmr: false, watch: null },
  plugins: [{
    name: 'local-database',
    enforce: 'pre',
    resolveId(id) { if (id === '../firebase') return '\0local-database' },
    load(id) { if (id === '\0local-database') return 'export const db = globalThis.testDB' },
  }],
})
let unsubscribe
try {
  const { dialValue } = await server.ssrLoadModule('/src/lib/spectrumValue.js')
  const game = await server.ssrLoadModule('/src/lib/game.js')
  const { CaptainMatchup, RoundEnd } = await server.ssrLoadModule('/src/components/RoundTransition.jsx')
  const { countdownWarning, phaseRemainingMs, PHASE_START_BUFFER_MS, ROUND_END_BUFFER_MS } =
    await server.ssrLoadModule('/src/lib/timers.js')
  const { TEAM_NAME_PAIRS, randomTeamNames, validPair } = await server.ssrLoadModule('/src/lib/teamNames.js')
  const { TeamBadge } = await server.ssrLoadModule('/src/components/TeamCrest.jsx')
  const { Totals } = await server.ssrLoadModule('/src/components/Arena.jsx')
  assert.deepEqual(TEAM_NAME_PAIRS, [
    { a: 'البرق', b: 'اللهب' },
    { a: 'الموج', b: 'البركان' },
    { a: 'الثلج', b: 'الشمس' },
  ])
  const logos = new Set()
  for (const [index, pair] of TEAM_NAME_PAIRS.entries()) {
    assert.deepEqual(randomTeamNames(() => (index + .5) / 3), pair)
    const room = { teamNames: pair, scores: { a: 3, b: 4 } }
    const totals = renderToStaticMarkup(createElement(Totals, {room}))
    for (const team of ['a', 'b']) {
      const badge = renderToStaticMarkup(createElement(TeamBadge, {room, team}))
      const mark = 'data-crest="' + pair[team] + '"'
      assert.ok(badge.includes(mark) && totals.includes(mark))
      logos.add(badge.match(/<svg[^>]*>(.*)<\/svg>/)[1])
    }
  }
  assert.equal(logos.size, 6)
  const { getTeamAverageColor, buildGuesserDialMarkers } = await server.ssrLoadModule('/src/lib/teamColors.js')
  const { Arena, MatchHeader } = await server.ssrLoadModule('/src/components/Arena.jsx')
  for (const phase of ['clue', 'guessing']) {
    const warning = ms => countdownWarning(phase, ms, true)?.screen ?? null
    for (let ms=5000; ms>0; ms-=500) {
      assert.equal(warning(ms),1)
      assert.equal(countdownWarning(phase,ms,true).clockSolid,true)
      assert.equal(countdownWarning(phase,ms-250,true).clockSolid,false)
      assert.ok(warning(ms-250)<0.13)
    }
    assert.equal(countdownWarning(phase,5000,false),null)
    assert.equal(warning(11001), null)
    assert.ok(warning(11000) > 0)
    assert.equal(warning(1000), 1)
    assert.equal(warning(0), null)
    const peaks = start => {
      const samples = Array.from({length: 301}, (_, i) => warning(start - i * 10))
      return samples.filter((v, i) => v > samples[i-1] && v > samples[i+1])
    }
    const early = peaks(11000), late = peaks(3100)
    assert.ok(early.length > 0 && late.length > early.length)
    assert.ok(Math.min(...late) > Math.max(...early))
    const header = (duration, delay) => {
      const phaseReadyAt = Date.now() + delay
      const round = {phase, phaseReadyAt, phaseEndsAt: phaseReadyAt + duration}
      const room = {players: {}, scores: {a: 0, b: 0}}
      return renderToStaticMarkup(createElement(MatchHeader, {room, round, userId: 'p'}))
    }
    assert.doesNotMatch(header(10000, 2000), /arena-alert/)
    assert.match(header(16000, -200), /var\(--wave-primary\)/)
    assert.match(header(15000, -100), /#c45800/)
    assert.match(header(12000, -200), /#c45800/)
    assert.doesNotMatch(header(12000, -200), /arena-alert/)
    assert.doesNotMatch(header(15000, 2000), /#c45800/)
    assert.match(header(11000, -100), /#bd2035/)
    assert.match(header(10000, -500), /arena-alert/)
    assert.match(header(10000, -5000), /data-warning="solid"/)
    assert.doesNotMatch(header(10000, 2000), /data-warning/)
    assert.doesNotMatch(header(10000, -11000), /arena-alert/)
    assert.match(header(60000, -500), /var\(--wave-primary\)/)
  }
  assert.equal(countdownWarning('ending', 1000, true), null)
  const { default: Winner } = await server.ssrLoadModule('/src/components/WinnerScreen.jsx')
  const { lightningTeamScores } = await server.ssrLoadModule('/src/lightningRound.js')
  for (const [a, b, points] of [[50,50,[4,4]], [47,53,[3,3]], [50,56,[4,2]],
    [59,61,[1,0]], [null,50,[0,4]], [null,null,[0,0]]]) {
    assert.deepEqual(lightningTeamScores(a,b,50), { a:points[0], b:points[1] })
  }
  const components = {}
  for (const [phase, name] of Object.entries({clue:'Clue', guessing:'Guessing', reveal:'Reveal'})) {
    components[phase] = (await server.ssrLoadModule('/src/components/Lightning' + name + 'Phase.jsx')).default
  }
  const code = 'TEST'
  const roomRef = ref(db, 'game/' + code)
  const read = async () => (await get(roomRef)).val()
  const { default: RevealBar } = await server.ssrLoadModule('/src/components/SpectrumRevealBar.jsx')
  const { lightningSubmissionMarkers, lightningAverageMarkerValues } = await server.ssrLoadModule('/src/lib/guessAverage.js')
  function checkPins(round, count, meanTeams) {
    const roster = Object.entries(players).map(([id,p]) => ({...p,id}))
    const html = renderToStaticMarkup(createElement(RevealBar, {
      left:'بارد',right:'ساخن',targetCenter:50,
      submissionMarkers:lightningSubmissionMarkers(roster,round),
      averageMarkers:lightningAverageMarkerValues(round)
    }))
    assert.equal((html.match(/class="guess-pin"/g) ?? []).length,count)
    assert.deepEqual([...html.matchAll(/data-mean="(.)"/g)].map(m=>m[1]),meanTeams)
    assert.doesNotMatch(html, /متوسط|>50</)
  }
  let previousId
  async function continueRound() {
    const room = await read()
    const { round } = room
    assert.equal(round.phase,'captains')
    assert.ok(round.id && round.id !== previousId)
    for (const key of ['phaseEndsAt','phaseReadyAt','spectrumIndex','targetCenter']) {
      assert.equal(round[key], undefined)
    }
    for (const userId of Object.keys(room.players)) {
      const html = renderToStaticMarkup(createElement(CaptainMatchup,{room,code,userId}))
      for (const id of Object.values(round.captains)) {
        assert.ok(html.includes('<bdi>' + room.players[id].name + '</bdi>'))
      }
      assert.equal(html.includes('متابعة'),room.players[userId].isHost)
      assert.equal(html.includes('بانتظار المضيف'),!room.players[userId].isHost)
    }
    await assert.rejects(game.submitLightningClue(code,round.captains.a,'مبكر'))
    await assert.rejects(game.continueFromCaptains(code,'b1',round.id),/للمضيف فقط/)
    assert.equal(await game.continueFromCaptains(code,'a1',previousId ?? 'stale'),false)
    await game.finalizeLightningClueOnTimeout(code)
    assert.deepEqual((await read()).round,round)
    const before = Date.now()
    const taps = await Promise.all([1,2].map(() => game.continueFromCaptains(code,'a1',round.id)))
    assert.equal(taps.filter(Boolean).length,1)
    const started = await read()
    const { phaseReadyAt,phaseEndsAt } = started.round
    assert.equal(started.round.phase,'clue')
    assert.deepEqual(started.round.captains,round.captains)
    assert.ok(phaseReadyAt >= before + PHASE_START_BUFFER_MS)
    const duration = (room.timers?.clueSec ?? 60) * 1000
    assert.equal(phaseEndsAt-phaseReadyAt,duration)
    assert.equal(phaseRemainingMs(phaseEndsAt,phaseReadyAt,before),duration)
    assert.equal(phaseRemainingMs(phaseEndsAt,phaseReadyAt,phaseReadyAt+500),duration-500)
    previousId = round.id
    return started
  }
  async function advance() {
    const room = await read()
    const id = room.round.id
    const expected = game.nextCaptains(room)
    await assert.rejects(game.advanceFromReveal(code,'b1',id),/للمضيف فقط/)
    assert.equal(await game.advanceFromReveal(code,'a1','stale'),false)
    const before = Date.now()
    const taps = await Promise.all([1,2].map(() => game.advanceFromReveal(code,'a1',id)))
    assert.equal(taps.filter(Boolean).length,1)
    const next = await read()
    if (!next.winner) {
      assert.equal(next.round.phase,'clue')
      assert.notEqual(next.round.id,id)
      assert.deepEqual(next.round.captains,expected)
      assert.ok(next.round.phaseReadyAt >= before + PHASE_START_BUFFER_MS)
      assert.equal(next.round.phaseEndsAt-next.round.phaseReadyAt,(room.timers?.clueSec ?? 60)*1000)
    }
    return next
  }
  async function waitForReveal() {
    const room = await read()
    assert.equal(room.round.phase,'ending')
    assert.ok(renderToStaticMarkup(createElement(RoundEnd)).includes('انتهت الجولة'))
    const remaining = room.round.phaseEndsAt - Date.now()
    assert.ok(remaining > 0 && remaining <= ROUND_END_BUFFER_MS)
    await game.revealAfterBuffer(code)
    assert.deepEqual((await read()).round,room.round)
    await new Promise(resolve=>setTimeout(resolve, Math.max(0,room.round.phaseEndsAt-Date.now())+15))
    await Promise.all([game.revealAfterBuffer(code), game.revealAfterBuffer(code)])
    assert.equal((await read()).round.phase,'reveal')
  }
  const ids = ['a1','a2','a3','b1','b2','b3']
  const players = Object.fromEntries(ids.map(id => [id, { name:id, team:id[0], isHost:id === 'a1' }]))
  checkPins({teamGuessSubmissions:{a:{a2:50},b:{b2:45,b3:55}},
    teamGuesses:{a:{value:50,averageUsed:true},b:{value:50,averageUsed:true}}},3,['b'])
  checkPins({teamGuesses:{a:{guesserId:'a2',value:0},b:{guesserId:'b2',value:100}}},2,[])
  const roster = Object.entries(players).map(([id,p]) => ({...p,id}))
  const dial = buildGuesserDialMarkers(roster.filter(p=>!p.id.endsWith('1')), {
    valueFor:()=>50, canDragFor:()=>false,
  })
  const partial = lightningSubmissionMarkers(roster, {
    captains:{a:'a1',b:'b1'}, teamGuessSubmissions:{a:{a3:50},b:{b3:50}},
  })
  for (const m of partial) assert.equal(m.color,dial.find(d=>d.id===m.guesserId).color)
  const four = { a1:players.a1, a2:players.a2, b1:players.b1, b2:players.b2 }
  // A code entered from Home has no room subscription or warm local cache.
  const seed = initializeApp(app.options, 'seed')
  try {
    const other = getDatabase(seed)
    connectDatabaseEmulator(other,'127.0.0.1',Number(endpoint.split(':')[1]))
    await set(ref(other,'game/TEST'),{status:'playing',players:four,round:{phase:'guessing',dials:{a2:0,b2:75}}})
    await game.joinGame('test','visitor','visitor')
    const cold = (await get(ref(other,'game/TEST'))).val()
    assert.equal(cold.players.visitor.name,'visitor')
    assert.equal(cold.players.a1.isHost,true)
    assert.deepEqual(cold.round.dials,{a2:0,b2:75})
    await set(ref(other,'game/TEST'),{status:'finished',players:four})
    await assert.rejects(game.joinGame('TEST','visitor','visitor'),/انتهت اللعبة/)
    await set(ref(other,'game/TEST'),null)
    await assert.rejects(game.joinGame('TEST','visitor','visitor'),/غير موجودة/)
  } finally {
    await deleteApp(seed)
  }

  const legacy = { a:'legacyA', b:'legacyB' }
  await set(roomRef, { status:'lobby', targetScore:50, players, teamNames:legacy })
  unsubscribe = onValue(roomRef, () => {})
  await game.ensureTeamNames(code,'b1')
  assert.deepEqual((await read()).teamNames, legacy)
  assert.notEqual(game.teamDisplay('a',await read()), legacy.a)
  await Promise.all([game.ensureTeamNames(code,'a1'),game.ensureTeamNames(code,'a1')])
  const firstPair = (await read()).teamNames
  assert.ok(validPair(firstPair))
  const { default: LobbyBoard } = await server.ssrLoadModule('/src/components/LobbyBoard.jsx')
  function lobbyMarkup(room, uid) {
    const roster = Object.entries(room.players).map(([id, p]) => ({ ...p, id }))
    return renderToStaticMarkup(createElement(LobbyBoard, {
      code, room, origin:'https://demo-wave.web.app', me:roster.find(p => p.id === uid), players:roster,
      timers:game.getRoomTimers(room), targetScore:game.getTargetScore(room),
    }))
  }
  await game.setPlayerTeam(code,'b3',null)
  const lobby = await read()
  const hostView = lobbyMarkup(lobby,'a1')
  const guestView = lobbyMarkup(lobby,'b3')
  for (const view of [hostView,guestView]) {
    assert.ok(view.includes('<details class="room-invite">'))
    assert.ok(view.includes('class="invite-qr"'))
    assert.ok(view.indexOf('عرض رمز QR') < view.indexOf('اختر فريقك'))
  }
  const order = [firstPair.a,'<bdi>a1</bdi>',firstPair.b,'<bdi>b2</bdi>','بدون فريق',
    '<bdi>b3</bdi>','توزيع عشوائي للفرق','إعدادات اللعبة','ابدأ اللعبة']
  let last = -1
  for (const item of order) {
    const position = hostView.indexOf(item)
    assert.ok(position > last, 'Missing or misplaced lobby item: ' + item)
    last = position
  }
  assert.equal(hostView.match(/type="number"/g)?.length,3)
  assert.ok(hostView.includes('aria-pressed="true"'))
  assert.ok(guestView.includes('بانتظار المضيف') && guestView.includes('إعدادات اللعبة'))
  assert.doesNotMatch(guestView, /توزيع عشوائي|ابدأ اللعبة|<input/)
  assert.doesNotMatch(lobbyMarkup({...lobby,status:'playing'},'b3'), /إعدادات اللعبة|ابدأ اللعبة/)
  await game.setPlayerTeam(code,'b3','a')
  const switched = lobbyMarkup(await read(),'b3')
  assert.ok(switched.includes('<bdi>b3</bdi>') && switched.indexOf('<bdi>b3</bdi>') < switched.indexOf(firstPair.b))
  await game.setPlayerTeam(code,'b3','b')
  assert.ok(!lobbyMarkup(await read(),'a1').includes('بدون فريق'))
  console.log('Passed lobby team selection, roster layout, waiting players and host controls')
  await game.startGame(code)
  const seen = new Set()
  function render(room) {
    const { round } = room
    for (const userId of ids) {
      const phase = createElement(components[round.phase], {
        code, room, round, userId, players: ids.map(id => ({ id, ...players[id] })),
        spectrum:game.getRoundSpectrum(round),
      })
      const html = renderToStaticMarkup(createElement(Arena, {code, room, round, userId},
        round.phase !== 'reveal' && createElement(MatchHeader,{room, round, userId}), phase))
      assert.ok(html.includes('تخاطر'))
      for (const name of Object.values(firstPair)) assert.ok(html.includes('data-crest="' + name + '"'))
      if (round.phase === 'clue') assert.equal(html.includes('<input'), Object.values(round.captains).includes(userId))
      if (round.phase === 'guessing') {
        assert.ok(html.includes(userId[0] === 'a' ? 'تلميح-ثلج-١' : 'تلميح-شمس-٢'))
        const captain = Object.values(round.captains).includes(userId)
        assert.equal(html.includes(userId[0] === 'b' ? 'تلميح-ثلج-١' : 'تلميح-شمس-٢'), captain)
        assert.equal(html.includes('تلميح المنافس'), captain)
        if (captain) {
          for (const team of ['a','b']) {
            const label = team === userId[0] ? 'تلميحك' : 'تلميح المنافس'
            assert.ok(html.includes('<span>' + label + '</span><h2 dir="auto">' + round.clues[team] + '</h2>'))
          }
        }
        assert.equal(html.includes('تشاهد تخمينات الفريق المنافس'), captain)
        assert.equal(html.includes('class="opponent-labels"'), captain)
        if (captain) {
          const labels = html.split('class="opponent-labels"')[1].split('class="pin-lane"')[0]
          for (const id of ids.filter(id => !Object.values(round.captains).includes(id))) {
            const name = '<bdi>' + id + '</bdi>'
            assert.equal(labels.includes(name), id[0] !== userId[0])
            assert.equal(html.split(name).length - 1, id[0] !== userId[0] ? 1 : 0)
          }
        }
        assert.equal((html.match(/class="guess-pin(?: chosen)?"/g) ?? []).length,2)
        for (const team of ['a', 'b']) {
          const visible = captain ? team !== userId[0] : team === userId[0]
          for (const id of ids.filter(id => id[0] === team && id !== round.captains[team])) {
            assert.equal(html.includes('>' + id + (id === userId ? ' (أنت)' : '')), visible,
              `${userId} viewing ${id} during guessing`)
          }
          for (const m of dial.filter(m=>m.team===team)) {
            assert.equal(html.includes('color:'+m.color),visible)
          }
          const hasAverage = Object.keys(round.teamGuessSubmissions?.[team] ?? {}).length >= 2
          assert.equal(html.includes('data-mean="'+team+'"'),visible && hasAverage)
          assert.equal(html.includes(getTeamAverageColor(team)), visible && hasAverage,
            `${userId} viewing team ${team} average`)
        }
      }
      if (round.phase === 'reveal') {
        assert.equal((html.match(/class="guess-pin"/g) ?? []).length,4)
        assert.equal((html.match(/data-mean=/g) ?? []).length,2)
        assert.doesNotMatch(html,/المجموع|الفوز عند/)
        const [scores, track] = html.split('<section class="arena-track result-track">')
        assert.doesNotMatch(scores, /result-clue/)
        assert.match(track, /^<div class="result-columns result-hints">/)
        const hints = [...track.split('class="pin-spectrum"')[0].matchAll(/data-side="([ab])" class="result-clue" dir="auto">([^<]+)</g)]
        assert.deepEqual(hints.map(m=>m.slice(1)), [['a',round.clues.a], ['b',round.clues.b]])
        assert.equal(html.includes('ابدأ الجولة التالية'),userId === 'a1' && round.roundSeq !== 13)
        assert.equal(html.includes('بانتظار المضيف'),userId !== 'a1')
        assert.equal(html.includes('قائدا الجولة القادمة'),round.roundSeq !== 13)
        for (const id of Object.values(game.nextCaptains(room))) {
          const captainRow = html.split('class="result-next"')[1] ?? ''
          assert.equal(captainRow.includes('<bdi>' + id + '</bdi>'),round.roundSeq !== 13)
        }
        for (const team of ['a','b']) {
          assert.ok(html.includes('>' + room.scores[team] + ' <small>/ ' + room.targetScore + '</small>'))
          assert.ok(html.includes('>+' + round.lightningPoints[team] + '<'))
        }
        for (const id of ids.filter(id => id !== round.captains[id[0]])) {
          assert.ok(html.includes('>' + id + '<'), `missing ${id} at reveal`)
        }
      }
    }
  }
  for (let i=1; i<=13; i++) {
    const room = i === 1 ? await continueRound() : await read()
    assert.deepEqual(room.teamNames, firstPair)
    const r = room.round
    assert.equal(r.roundSeq,i)
    assert.equal(r.phase,'clue')
    assert.equal(r.roundType,'lightning')
    assert.ok(!seen.has(r.spectrumIndex))
    seen.add(r.spectrumIndex)
    const n = 1 + (i-1)%3
    assert.deepEqual(r.captains,{a:'a'+n,b:'b'+n})
    const guessers = ids.filter(id => !Object.values(r.captains).includes(id))
    if (i===1) render(room)
    await assert.rejects(game.submitLightningClue(code,guessers[0],'خطأ'))
    await game.submitLightningClue(code,r.captains.a,'تلميح-ثلج-١')
    await game.beginLightningGuessing(code)
    assert.equal((await read()).round.phase,'clue')
    await game.submitLightningClue(code,r.captains.b,'تلميح-شمس-٢')
    await game.beginLightningGuessing(code)
    const live = await read()
    assert.equal(live.round.phase,'guessing')
    assert.deepEqual(Object.keys(live.round.dials).sort(),guessers)
    if (i===1) render(live)
    await assert.rejects(game.submitLightningGuess(code,r.captains.b))
    await Promise.all(guessers.map(id => game.setDial(code,id,id[0]==='a' ? r.targetCenter : r.targetCenter + (r.targetCenter>50 ? -6 : 6))))
    if (i === 1) {
      for (const team of ['a','b']) {
        await Promise.all(guessers.filter(id => id[0] === team).map(id => game.submitLightningGuess(code,id)))
        render(await read())
      }
    } else {
      await Promise.all(guessers.map(id => game.submitLightningGuess(code,id)))
    }
    await game.beginLightningReveal(code)
    await game.beginLightningReveal(code)
    await waitForReveal()
    const revealed = await read()
    assert.equal(revealed.round.phase,'reveal')
    assert.deepEqual(revealed.scores,{a:i*4,b:i*2})
    checkPins(revealed.round,4,['a','b'])
    if (i===1 || i===13) render(revealed)
    await advance()
  }
  assert.equal((await read()).winner,'a')
  console.log('Passed 13 battles, captain rotation, clue and marker visibility, 30 role renders, simultaneous guesses and victory')
  await set(roomRef,{status:'playing',players,scores:{a:1,b:2},round:{phase:'clue',roundSeq:3}})
  await game.resumeBattle(code,'a1')
  const migrated = await continueRound()
  assert.equal(migrated.round.roundType,'lightning')
  assert.deepEqual(migrated.scores,{a:1,b:2})
  await game.submitLightningClue(code,migrated.round.captains.b,'ليل')
  await game.finalizeLightningClueOnTimeout(code)
  const solo = await read()
  assert.equal(solo.round.phase, 'guessing')
  await assert.rejects(game.submitLightningGuess(code,'a2'))
  await game.setDial(code,'b2',solo.round.targetCenter)
  await game.submitLightningGuess(code,'b2')
  await game.finalizeLightningGuessOnTimeout(code)
  await waitForReveal()
  checkPins((await read()).round,1,[])
  assert.deepEqual((await read()).scores,{a:1,b:6})
  await advance()
  const next = (await read()).round
  await Promise.all(['a','b'].map(team=>game.submitLightningClue(code,next.captains[team],'ليل')))
  await game.beginLightningGuessing(code)
  await game.finalizeLightningGuessOnTimeout(code)
  await waitForReveal()
  const end = await read()
  checkPins(end.round,0,[])
  assert.equal(end.round.phase,'reveal')
  assert.equal(end.round.teamGuesses.b.noGuess,true)
  assert.deepEqual(end.round.lightningPoints,{a:0,b:0})
  console.log('Passed older room recovery and both timeout paths')
  await set(roomRef,{status:'lobby', players:four, targetScore:3,timers:{clueSec:25,guessSec:35}})
  await game.startGame(code)
  await continueRound()
  await Promise.all(['a1','b1'].map(uid=>game.submitLightningClue(code,uid,'مطر')))
  await game.beginLightningGuessing(code)
  const target = (await read()).round.targetCenter
  await game.setDial(code,'b2',target)
  await game.setDial(code,'a2',target)
  await Promise.all(['a2','b2'].map(uid=>game.submitLightningGuess(code,uid)))
  await game.beginLightningReveal(code)
  await waitForReveal()
  await advance()
  const overtime = await read()
  assert.deepEqual(overtime.scores,{a:4,b:4})
  assert.equal(overtime.round.isDecider,true)
  await Promise.all(['a2','b2'].map(uid=>game.submitLightningClue(code,uid,'بحر')))
  await game.beginLightningGuessing(code)
  const center = overtime.round.targetCenter
  await game.setDial(code,'b1',center)
  await game.setDial(code,'a1',center + (center>50 ? -3 : 3))
  await Promise.all(['a1','b1'].map(uid=>game.submitLightningGuess(code,uid)))
  await Promise.all([game.beginLightningReveal(code),game.beginLightningReveal(code)])
  await waitForReveal()
  const final = await read()
  checkPins(final.round,2,[])
  assert.deepEqual(final.scores,{a:7,b:8})
  assert.equal(final.playerStats.a2.hintPoints,3)
  assert.equal(final.playerStats.b2.hintPoints,4)
  await advance()
  const finished = await read()
  assert.equal(finished.winner,'b')
  const screen = renderToStaticMarkup(createElement(Winner, {code,room:finished,userId:'a1',
    players:Object.entries(four).map(([id,p])=>({id,...p}))}))
  assert.ok(screen.includes('<strong>7</strong>') && screen.includes('<strong>8</strong>'))
  await game.resetToLobby(code,'a1',await read())
  const nextPair = (await read()).teamNames
  assert.ok(validPair(nextPair))
  for (const uid of Object.keys(four)) await game.setPlayerTeam(code,uid,uid[0])
  await game.startGame(code)
  const rematch = await continueRound()
  assert.deepEqual(rematch.teamNames, nextPair)
  console.log('Passed three pairings, six distinct crests, legacy replacement and game-wide consistency')
  assert.equal(rematch.round.roundType,'lightning')
  assert.deepEqual(rematch.round.captains,{a:'a1',b:'b1'})
  assert.deepEqual(rematch.scores,{a:0,b:0})
  await game.finalizeLightningClueOnTimeout(code)
  await waitForReveal()
  const noHints = await read()
  assert.deepEqual(noHints.round.lightningPoints, {a:0,b:0})
  const noHintView = renderToStaticMarkup(createElement(components.reveal, {
    code,room:noHints,round:noHints.round,userId:'a1',players:roster,
    spectrum:game.getRoundSpectrum(noHints.round),
  }))
  assert.equal(noHintView.match(/بلا تلميح/g)?.length,2)
  console.log('Passed untimed captain screens, host-only Continue, stale and duplicate taps, start and end buffers')
  console.log('Passed independent bands, tied finish, overtime totals, final screen, rematch and double timeout')

  // Start with two per team. Join before guessing, during guessing, after lock,
  // during the end buffer and at reveal, then verify next-round rotation.
  await set(roomRef,{status:'lobby',players:four,targetScore:10})
  await game.startGame(code)
  async function join(uid, team) {
    assert.equal(await game.joinGame(code,uid,uid),code)
    await game.setPlayerTeam(code,uid,team)
    await game.reconcileRoom(code)
  }
  await join('a3','a')
  await continueRound()
  await join('b3','b')
  await game.submitLightningClue(code,'a1','نهار')
  await game.submitLightningClue(code,'b1','ليل')
  await game.beginLightningGuessing(code)
  const started = await read()
  assert.deepEqual(Object.keys(started.round.dials).sort(),['a2','a3','b2','b3'])
  await game.setDial(code,'a2',0)
  await game.submitLightningGuess(code,'a2')
  const beforeJoin = (await read()).round
  await game.joinGame(code,'a0','a0')
  assert.match(lobbyMarkup(await read(),'a0'),/انضم وخمّن الآن/)
  await game.setPlayerTeam(code,'a0','a')
  await game.reconcileRoom(code)
  const joined = await read()
  assert.equal(joined.round.dials.a0.value,50)
  assert.equal(joined.round.phaseEndsAt,beforeJoin.phaseEndsAt)
  assert.deepEqual(joined.round.teamGuessSubmissions,beforeJoin.teamGuessSubmissions)
  await assert.rejects(game.setPlayerTeam(code,'a0','b'),/تغيير الفريق/)
  const guessing = renderToStaticMarkup(createElement(components.guessing,{
    room:joined,round:joined.round,code,userId:'a0',spectrum:game.getRoundSpectrum(joined.round),
    players:Object.entries(joined.players).map(([id,p])=>({...p,id})),
  }))
  assert.match(guessing,/تأكيد التخمين/)
  assert.doesNotMatch(guessing,/ستشارك في الجولة التالية|>b2<|>b3</)
  assert.match(guessing,/>a2</)
  await game.joinGame(code,'a2','a2')
  assert.equal((await read()).players.a2.team,'a')
  assert.deepEqual((await read()).round,joined.round)
  await game.setDial(code,'a3',100)
  await game.submitLightningGuess(code,'a3')
  assert.equal((await read()).round.teamGuesses?.a,undefined)
  await game.setDial(code,'a0',80)
  await game.submitLightningGuess(code,'a0')
  assert.equal((await read()).round.teamGuesses.a.value,60)
  await join('a4','a')
  assert.equal((await read()).round.dials.a4,undefined)
  await assert.rejects(game.submitLightningGuess(code,'a4'),/الجولة التالية/)
  assert.equal((await read()).round.teamGuesses.a.value,60)
  await game.submitLightningGuess(code,'b2')
  await game.submitLightningGuess(code,'b3')
  await game.beginLightningReveal(code)
  const ending = await read()
  await join('b4','b')
  assert.deepEqual((await read()).round,ending.round)
  await waitForReveal()
  const scored = await read()
  assert.equal(scored.round.teamGuessSubmissions.a.a0,80)
  assert.equal(scored.round.teamGuesses.a.value,60)
  await join('b5','b')
  assert.deepEqual((await read()).round,scored.round)
  assert.deepEqual((await read()).scores,scored.scores)
  const upcoming = await advance()
  assert.deepEqual(upcoming.round.captains,{a:'a2',b:'b2'})
  await game.submitLightningClue(code,'a2','يوم')
  await game.submitLightningClue(code,'b2','شهر')
  await game.beginLightningGuessing(code)
  for (const id of ['a0','a4','b4','b5']) assert.equal((await read()).round.dials[id].value,50)
  await game.submitLightningGuess(code,'a0')
  const stale = {connected:false,lastSeen:Date.now()-game.PRESENCE_GRACE_MS-1000}
  const disconnected = await read()
  for (const id of ['a0','a1','a3','a4']) Object.assign(disconnected.players[id],stale)
  await set(roomRef,disconnected)
  assert.equal(game.shouldRunHostTimers(disconnected,'a2'),true)
  await game.reconcileRoom(code)
  const repaired = await read()
  assert.equal(repaired.players.a2.isHost,true)
  assert.equal(repaired.round.teamGuesses.a.value,50)
  assert.equal(repaired.round.teamGuesses.a.guesserId,'a0')
  await game.joinGame(code,'a0','a0')
  assert.equal((await read()).players.a0.team,'a')
  await set(roomRef,{...repaired,status:'finished',round:null,winner:'a'})
  await assert.rejects(game.joinGame(code,'late','late'),/انتهت اللعبة/)
  assert.equal((await read()).players.late,undefined)
  console.log('Passed mid-game guesses, privacy, locks, reconnect, cleanup, captain rotation and finished rooms')

  const raceRoom = { ...started, players:{...started.players, newcomer:{name:'newcomer',isHost:false}} }
  const expiredRound = { ...raceRoom.round,phaseEndsAt:Date.now()-1 }
  await set(roomRef,{...raceRoom,round:expiredRound})
  await assert.rejects(game.submitLightningGuess(code,'a2',expiredRound.id,expiredRound.targetCenter))
  assert.equal(await game.setDial(code,'a2',91),false)
  assert.equal((await read()).round.teamGuessSubmissions,undefined)
  await set(roomRef,{...raceRoom, round:{...expiredRound,phase:'clue',clueFinished:{a:false,b:false}}})
  await assert.rejects(game.submitLightningClue(code,'a1','late',expiredRound.id))
  assert.equal((await read()).round.clueFinished.a,false)
  await set(roomRef,{...raceRoom, round:{...raceRoom.round,phase:'clue',clueFinished:{a:false,b:false}}})
  await assert.rejects(game.submitLightningClue(code,'a1','stale','different-round'))
  await game.finalizeLightningClueOnTimeout(code,'different-round')
  assert.equal((await read()).round.phase,'clue')
  await set(roomRef,raceRoom)
  await assert.rejects(game.submitLightningGuess(code,'a2','different-round',75))
  await game.finalizeLightningGuessOnTimeout(code,'different-round')
  assert.equal((await read()).round.phase,'guessing')
  const staleRoom = {...raceRoom,round:{...raceRoom.round,id:'old-id'}}
  assert.equal(await game.setDial(code,'a2',92,staleRoom),false)
  assert.equal(dialValue((await read()).round,'a2'),50)
  await game.submitLightningGuess(code,'a2',raceRoom.round.id,68.5)
  assert.equal((await read()).round.teamGuessSubmissions.a.a2,68.5)
  console.log('Passed expired submissions, stale round events and final drag position')
  await set(roomRef,raceRoom)
  await game.submitLightningGuess(code,'a2')
  await Promise.all([game.setPlayerTeam(code,'newcomer','a'),game.submitLightningGuess(code,'a3')])
  const raced = (await read()).round
  assert.equal(raced.teamGuessSubmissions.a.a3,50)
  if (raced.guessers.newcomer) {
    assert.equal(raced.teamGuesses?.a,undefined)
    await game.setDial(code,'newcomer',80)
    await game.submitLightningGuess(code,'newcomer')
    assert.equal((await read()).round.teamGuesses.a.value,60)
  } else {
    assert.equal(raced.dials.newcomer,undefined)
    assert.equal(raced.teamGuesses.a.value,50)
  }

  await set(roomRef,{...raceRoom,round:{...raceRoom.round,phaseEndsAt:Date.now()-1}})
  await game.setPlayerTeam(code,'newcomer','a')
  assert.equal((await read()).round.dials.newcomer,undefined)

  await set(roomRef,{...raceRoom,round:{...raceRoom.round,teamGuesses:{a:{missedClue:true}},clueFinished:{b:true}}})
  await game.setPlayerTeam(code,'newcomer','a')
  assert.equal((await read()).round.dials.newcomer,undefined)

  const soloRoom = {...raceRoom,players:{a1:four.a1,b1:four.b1,b2:four.b2,newcomer:raceRoom.players.newcomer},
    round:{...raceRoom.round,teamGuesses:{a:{noGuess:true}},dials:{b2:50},guessers:{b2:{name:'b2',team:'b'}}}}
  await set(roomRef,soloRoom)
  await game.setPlayerTeam(code,'newcomer','a')
  await game.setDial(code,'newcomer',77)
  await game.submitLightningGuess(code,'newcomer')
  assert.equal((await read()).round.teamGuesses.a.value,77)
  assert.equal((await read()).round.teamGuesses.a.averageUsed,false)
  await set(roomRef,raceRoom)
  await game.submitLightningGuess(code,'a2')
  await game.setPlayerTeam(code,'newcomer','a')
  await game.setDial(code,'newcomer',91)
  await game.finalizeLightningGuessOnTimeout(code)
  assert.equal((await read()).round.teamGuesses.a.value,50)
  console.log('Passed simultaneous join and lock, expiry, missing clue, first guesser and unconfirmed timeout')

  // Exercise the voting window without waiting ten seconds for each case.
  await set(roomRef,{status:'lobby',players,timers:{clueSec:35,guessSec:45}})
  await game.startGame(code)
  const first = await continueRound()
  const clueView = ({round,...rest},userId) => renderToStaticMarkup(createElement(components.clue,{
    code,room:{...rest,round},round,players:roster,userId,spectrum:game.getRoundSpectrum(round),
  }))
  const vote = (uid,id) => game.voteToSkip(code,uid,id)
  async function setElapsed(room, elapsed) {
    const phaseReadyAt = Date.now()-elapsed
    const round = {...room.round,phaseReadyAt,phaseEndsAt:phaseReadyAt+35000}
    await set(roomRef,{...room,round})
    return await read()
  }
  const initialId = first.round.id
  assert.doesNotMatch(clueView(first,'a1'),/skip-vote/)
  assert.equal(await vote('a1',initialId),false)
  const open = await setElapsed(first,1200)
  assert.match(clueView(open,'a1'),/0\/2/)
  assert.match(clueView(open,'b1'),/0:09/)
  assert.doesNotMatch(clueView(open,'a2'),/skip-vote/)
  assert.equal(await vote('a2',initialId),false)
  assert.equal(await vote('a1',initialId),true)
  assert.equal(await vote('a1',initialId),false)
  const single = await read()
  assert.equal(single.round.spectrumIndex,open.round.spectrumIndex)
  assert.equal(single.round.phaseEndsAt,open.round.phaseEndsAt)
  assert.match(clueView(single,'a1'),/طلبت التخطي/)
  assert.match(clueView(single,'b1'),/طلب القائد الآخر/)
  assert.match(clueView(single,'b1'),/1\/2/)
  const closed = await setElapsed(single,10000)
  assert.doesNotMatch(clueView(closed,'b1'),/skip-vote/)
  assert.equal(await vote('b1',initialId),false)
  assert.deepEqual((await read()).round,closed.round)
  await setElapsed(single,3000)
  await game.submitLightningClue(code,'a1','قديم',initialId)
  const beforeSkip = Date.now()
  assert.equal(await vote('b1',initialId),true)
  const fresh = await read()
  assert.notEqual(fresh.round.id,initialId)
  assert.notEqual(fresh.round.spectrumIndex,first.round.spectrumIndex)
  assert.equal(fresh.round.phase,'clue')
  assert.equal(fresh.round.roundSeq,first.round.roundSeq)
  assert.deepEqual(fresh.round.captains,first.round.captains)
  assert.deepEqual(fresh.scores,first.scores)
  assert.equal(fresh.round.targetCenter,first.round.targetCenter)
  assert.equal(fresh.round.skipVoter,undefined)
  assert.deepEqual(fresh.round.clues,{a:'',b:''})
  assert.deepEqual(fresh.round.clueFinished,{a:false,b:false})
  assert.ok(fresh.round.phaseReadyAt>=beforeSkip+PHASE_START_BUFFER_MS)
  assert.equal(fresh.round.phaseEndsAt-fresh.round.phaseReadyAt,35000)
  const reopened = await setElapsed(fresh,200)
  assert.match(clueView(reopened,'b1'),/0:10/)
  assert.equal(await vote('a1',initialId),false)
  await assert.rejects(game.submitLightningClue(code,'a1','متأخر',initialId))
  await game.finalizeLightningClueOnTimeout(code,initialId)
  assert.deepEqual((await read()).round,reopened.round)
  const taps = await Promise.all(['a1','b1','a1','b1'].map(uid=>vote(uid,fresh.round.id)))
  assert.equal(taps.filter(Boolean).length,2)
  const rerolled = await read()
  assert.equal(Object.keys(rerolled.usedSpectrums).length,3)
  assert.equal(rerolled.round.skipVoter,undefined)
  assert.notEqual(rerolled.round.spectrumIndex,fresh.round.spectrumIndex)
  await setElapsed(rerolled,1000)
  await game.submitLightningClue(code,'a1','جديد',rerolled.round.id)
  await game.submitLightningClue(code,'b1','حديث',rerolled.round.id)
  assert.equal(await vote('a1',rerolled.round.id),false)
  await game.beginLightningGuessing(code,rerolled.round.id)
  assert.equal((await read()).round.phase,'guessing')
  assert.equal(await vote('b1',rerolled.round.id),false)
  console.log('Passed captain skip votes, expiry, simultaneous taps, stale hints and timer reset')

} finally {
  unsubscribe?.()
  await server.close()
  await deleteApp(app)
}
