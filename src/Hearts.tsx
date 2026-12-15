// Ilustração vetorial do casal. As duas metades compartilham os mesmos traços.
function Character({ pink = false }: { pink?: boolean }) {
  const color = pink ? '#ff90b3' : '#f8394b'
  const ink = '#50212b'
  return (
    <g
      transform={pink ? 'translate(410 0) scale(-1 1)' : ''}
      stroke={ink}
      strokeWidth="3.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <g strokeWidth="6.5">
        <path d="M108 131 Q111 149 95 178 M133 135 Q149 151 147 181" />
        <path d="M69 88 Q34 117 29 144 M164 98 Q182 99 201 128" />
      </g>
      <g fill={color}>
        <path d="M100 178 C90 172 80 169 68 177 Q57 184 60 193 Q65 201 101 196 Q109 194 106 184Z" />
        <path d="M141 179 Q154 170 168 181 Q177 189 172 195 Q166 200 138 197 Q131 195 134 186Z" />
      </g>
      <g strokeWidth="2.6">
        <path d="M62 190Q81 194 105 189 M134 190Q153 194 172 190" />
        <path stroke="#fff8ec" d="M68 184l6 -4 M163 184l-5 -3" />
      </g>
      <g fill="#fff9ed" strokeWidth="3.2">
        <path d="M22 139 Q15 147 20 151 Q27 157 30 148 Q31 156 37 152 Q42 149 36 142 L37 135 22 133Z" />
        <path d="M23 132Q14 133 18 139L38 142Q44 138 39 135Z" />
        <path d="M91 167Q98 171 106 170 L103 179 Q91 181 85 174Z M139 169L154 167 155 177Q146 181 139 178Z" />
      </g>
      <g transform="rotate(-10 114 85)">
        <path
          fill={color}
          d="M114 156 C100 148 39 103 39 62 C39 18 91 7 114 42 C138 7 190 21 190 63 C190 102 137 144 120 156Q117 158 114 156Z"
        />
        <path
          fill={pink ? '#fb669b' : '#d8223f'}
          stroke="none"
          d="M43 58Q42 88 79 119Q104 143 117 143Q127 144 158 117Q143 135 118 155Q115 155 87 131Q36 86 43 58"
        />
        <path d="M55 58Q58 42 74 37" stroke="#fff3e9" strokeWidth="6" />
        <circle cx="84" cy="35" r="3.1" stroke="none" fill="#fff3e9" />
        <g stroke="none" fill={ink}>
          <ellipse cx="111" cy="77" rx="5.2" ry="11" />
          <ellipse cx="151" cy="76" rx="5.2" ry="11" />
          <g fill={pink ? '#fa567e' : '#ff929c'}>
            <ellipse cx="94" cy="94" rx="11" ry="6" />
            <ellipse cx="162" cy="91" rx="10" ry="6" />
          </g>
        </g>
        {pink && <path d="M106 73l-5 -4M147 71l-5 -5" strokeWidth="2.9" />}
        <path strokeWidth="3.6" d="M119 91Q131 110 144 90" />
      </g>
    </g>
  )
}
export function Hearts() {
  return (
    <svg className="hearts" viewBox="0 0 410 214" aria-hidden="true">
      <defs>
        <path id="shine" d="M0-14 Q2-2 10 0 Q2 2 0 14 Q-2 2 -10 0 Q-2-2 0-14" />
        <path id="love" d="M0 10C-24-5 -8-18 0-8C9-18 22-5 0 10Z" />
      </defs>
      <g fill="#f0a0a4" opacity=".33">
        <ellipse cx="114" cy="198" rx="69" ry="7" />
        <ellipse cx="296" cy="198" rx="69" ry="7" />
      </g>
      <Character />
      <Character pink />
      <g fill="#fff8ed" stroke="#50212b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M181 121Q177 116 186 111Q191 108 194 114L200 120L190 129Z M229 121Q233 116 224 111Q219 108 216 114L210 120L220 129Z" />
        <path d="M205 120Q193 110 187 126 Q184 133 195 139 Q198 145 207 141Q216 143 222 135 Q226 128 218 119Q213 115 205 120Z" />
        <path
          d="M205 120Q196 126 201 129 Q204 131 209 127 M197 138l2-4M204 141l2-5"
          strokeWidth="2.5"
        />
      </g>
      <g fill="#ed354d">
        <use href="#love" transform="translate(207 28) rotate(9) scale(1.26)" />
        <use href="#shine" transform="translate(18 70) scale(.83)" />
        <use href="#shine" transform="translate(373 168) scale(.6)" />
      </g>
      <g fill="#ff91a4">
        <use href="#shine" transform="translate(392 51) scale(1)" />
        <use href="#shine" transform="translate(47 162) scale(.48)" />
        <use href="#love" transform="translate(196 54) rotate(-15) scale(.53)" />
      </g>
      <path
        d="M37 29l-9 -9 M49 22l-4 -13 M368 21l6 -11 M377 30l12 -6"
        fill="none"
        stroke="#ed354d"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <svg viewBox="0 0 300 460" className="leftSwirl">
        <path d="M-30 55C140 60 115 240 186 225C253 210 173 119 110 200S85 403 -27 412" />
      </svg>
      <svg viewBox="0 0 300 460" className="rightSwirl">
        <path d="M330 29C169 52 175 274 97 244C25 216 158 85 201 278C218 358 275 390 330 382" />
      </svg>
      <svg width="0" height="0">
        <defs>
          <path id="petal" d="M30 54C-27 15 9 -9 29 13C49 -10 91 13 30 54Z" />
          <path id="glint" d="M30 0Q33 26 52 30Q33 33 30 60Q27 34 8 30Q27 26 30 0" />
        </defs>
      </svg>
      {['petal', 'glint', 'petal', 'glint', 'glint', 'petal', 'petal', 'glint'].map((s, i) => (
        <svg key={i} className={'float f' + i} viewBox="0 0 60 60">
          <use href={'#' + s} />
        </svg>
      ))}
    </div>
  )
}
