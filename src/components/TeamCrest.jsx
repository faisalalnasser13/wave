import { getTeamNames } from '../lib/teamNames'
import './teamCrest.css'

function Bolt() {
  return <>
    <path fill="#1364e4" d="M22 4H39L27 19H35L9 45L17 27H9Z"/>
    <path className="bolt-core" fill="#48dafa" d="M18 3H37L22 19H31L9 45L17 25H7Z"/>
    <path fill="#dcfbff" d="M18 3H27L7 25Z"/>
    <path className="bolt-sparks" stroke="#40bdff" strokeWidth="2.8" strokeLinecap="round"
      d="M5 10L9 13M35 32L39 35M36 27L42 26"/>
  </>
}

function Flame() {
  return <g className="flame-body">
    <path fill="#ff4955" d="M24 2C26 15 6 14 6 30A18 16 0 0 0 42 28Q41 20 35 13Q36 20 31 22Q35 10 24 2Z"/>
    <path fill="#ff8e50" d="M22 13C21 23 10 22 11 33Q13 45 24 45Q38 44 36 26L29 32Q29 21 22 13Z"/>
    <path className="flame-heart" fill="#ffe69b" d="M23 25Q22 30 18 35Q15 45 24 45Q34 45 23 25Z"/>
  </g>
}

function Wave() {
  return <>
    <path fill="#1664d8" d="M2 34C11 33 10 8 30 7Q43 6 46 21C35 12 28 21 33 29Q37 34 46 30C40 45 15 48 2 34Z"/>
    <path className="wave-roll" fill="#26c9f1" d="M2 34C14 31 9 4 31 5Q43 5 46 20C40 12 31 13 27 19C22 28 34 35 39 34Q22 41 21 24Q15 37 2 34Z"/>
    <path fill="#c5f7ff" d="M14 17Q24 -3 40 8L45 15L39 12L37 16L32 12L27 16L25 12Z"/>
    <path className="wave-foam" d="M7 36Q16 41 25 35T43 35Q34 43 21 42T7 36Z" fill="#7bdeff"/>
  </>
}

function Volcano() {
  return <>
    <g className="volcano-sparks" strokeLinecap="round" strokeWidth="3.5">
      <path stroke="#ff6555" d="M14 11L10 7M34 11L38 7"/>
      <path stroke="#ffad42" d="M24 8V3"/>
    </g>
    <path fill="#de3b4d" d="M2 42L17 15H31L46 42Z"/>
    <path fill="#862b53" d="M2 42L17 15L20 23L14 42ZM27 24L31 15L46 42H39Z"/>
    <path fill="#ff7842" d="M17 15H31L40 31L30 25L27 39L21 26L8 33Z"/>
    <path className="volcano-lava" fill="#ffdf79" d="M17 15H31L34 21L28 19L26 30L22 20L14 22Z"/>
  </>
}

function Snow() {
  return <g className="snow-spin">
    {[0,60,120,180,240,300].map(angle => (
      <g key={angle} transform={`rotate(${angle} 24 24)`}>
        <path d="M24 24V3M17 8L24 14L31 8" fill="none" stroke="#349af5" strokeWidth="4" strokeLinecap="round"/>
        <path d="M24 22V3M18 8L24 14L30 8" fill="none" stroke="#87eaff" strokeWidth="2" strokeLinecap="round"/>
      </g>
    ))}
    <path fill="#efffff" stroke="#238be1" strokeWidth="2" d="M24 16L31 20V28L24 32L17 28V20Z"/>
  </g>
}

function Sun() {
  return <>
    <g className="sun-rays">
      {Array.from({length: 12}, (_, i) => (
        <path key={i} transform={`rotate(${i * 30} 24 24)`} fill={i % 2 ? '#ffb542' : '#ff6444'}
          d="M24 1L27 9H21Z"/>
      ))}
    </g>
    <circle cx="24" cy="24" r="13" fill="#ff743c"/>
    <circle className="sun-glow" cx="24" cy="24" r="10" fill="#ffd35b"/>
    <path d="M17 22Q18 17 23 17" fill="none" stroke="#fff7bf" strokeWidth="3" strokeLinecap="round"/>
  </>
}

const marks = {
  البرق: Bolt, اللهب: Flame,
  الموج: Wave, البركان: Volcano,
  الثلج: Snow, الشمس: Sun,
}

export function TeamCrest({ room, team }) {
  const name = getTeamNames(room)[team]
  const Mark = marks[name]
  if (!Mark) return null
  return <svg className="crest" data-crest={name} viewBox="0 0 48 48" aria-hidden="true"><Mark /></svg>
}

export function TeamBadge({ room, team }) {
  return <span className="team-badge">
    <TeamCrest room={room} team={team} />
    {getTeamNames(room)[team]}
  </span>
}
