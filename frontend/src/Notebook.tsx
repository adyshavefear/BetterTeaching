export default function Notebook(){
  return <svg className="notebook" viewBox="0 0 600 490" fill="none" stroke="#132f2a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <defs>
      <pattern id="paper-grid" width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M0 28V0H28" stroke="#9aaea4" strokeWidth="1.6"/>
      </pattern>
      <radialGradient id="fade"><stop offset=".55" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/></radialGradient>
      <mask id="oval"><ellipse cx="300" cy="230" rx="306" ry="244" fill="url(#fade)" stroke="none"/></mask>
    </defs>
    <rect width="600" height="490" mask="url(#oval)" fill="url(#paper-grid)" stroke="none"/>
    <ellipse cx="301" cy="442" rx="201" ry="12" fill="#173e32" stroke="none" opacity=".12"/>
    <path d="M80 121q0 28 24 32-24 3-24 32-1-29-25-32 24-4 25-32Z" fill="#ffbd49" strokeWidth="3"/>
    <path d="M417 37q0 22 18 25-18 3-18 25-2-22-19-25 17-3 19-25Z" fill="#f28051" strokeWidth="3"/>
    <path d="M522 309q0 22 18 25-18 3-18 25-2-22-19-25 17-3 19-25Z" fill="#b3a5e3" strokeWidth="3"/>
    <g strokeWidth="15">
      <path d="M256 312q-1 70-85 67M330 307q57 12 69 88M215 216q-69-51-102 26M347 209q49 68 109 3"/>
    </g>
    <g fill="#ff794c">
      <path d="M170 358q-6-22-33-28c-38-8-37 33-20 66l27 43q9 10 20 3l43-31-23-50Z"/>
      <path d="M113 337q-16 10-3 48l30 55q9 13 21 7l9-8q-12 2-20-14l-26-43q-14-24-11-45Z" fill="#fff9df"/>
      <path d="M370 383q14-10 41-7l6 14q48-14 64 18 5 14-4 24l-111 2Z"/>
      <path d="M366 422q36 2 116-3l-1 14q-59 6-116 3Z" fill="#fff9df"/>
      <path d="M422 389l6 12m5-14 6 11M155 358l-12 6m18 4-12 7" stroke="#fff9df" strokeWidth="6"/>
    </g>
    <g transform="rotate(-12 280 216)">
      <rect x="186" y="89" width="211" height="252" rx="21" fill="#184939"/>
      <rect x="182" y="79" width="207" height="251" rx="18" fill="#fffaf0"/>
      <path d="M195 319h178q7 0 7-10V91" strokeWidth="2"/>
      <rect x="167" y="67" width="211" height="241" rx="17" fill="#d3ed83"/>
      <path d="M200 69v237" opacity=".4" strokeWidth="2"/>
      {[93,123,153,183,213,243,273].map(y=><g key={y}>
        <circle cx="183" cy={y} r="5" fill="#132f2a"/>
        <path d={'M183 '+y+' q-28 -14 -28 3 q0 10 12 11'} strokeWidth="6"/>
      </g>)}
      <path d="M231 98h112m-112 13h73" strokeWidth="3"/>
      <g fill="#132f2a">
        <ellipse cx="252" cy="180" rx="7" ry="15"/><ellipse cx="316" cy="180" rx="7" ry="15"/>
        <path d="M254 212q30 12 63-2-6 33-32 33-27 0-31-31Z"/>
      </g>
      <path d="M267 235q18-16 36 1-17 15-36-1Z" fill="#ff8d62" strokeWidth="2"/>
      <path d="M235 201h11m77 0h11" stroke="#f38d5e" strokeWidth="9"/>
      <path d="M335 307v40l-14-11-14 11v-40Z" fill="#b9a4ea"/>
    </g>
    <g transform="translate(487 177) rotate(24)">
      <rect x="-19" y="-123" width="38" height="232" rx="10" fill="#ffba42"/>
      <path d="M-19-91v-24q0-9 10-9H9q10 0 10 9v24Z" fill="#ff805d"/>
      <path d="M-19-95h38v17h-38Z" fill="#c2b6ed"/>
      <path d="M-6-77v175M7-77v175" strokeWidth="2"/>
      <path d="M-19 98l10-7 9 7 9-7 10 7-19 51Z" fill="#ffedcc"/>
      <path d="M-6 133H6l-6 16Z" fill="#132f2a"/>
    </g>
    <g fill="#fffbea">
      <path d="M437 212q-6-21 10-27 24-12 28 2 29-1 23 12 8 10-1 17 1 14-21 18-23 11-39-22Z"/>
      <path d="M475 187q-2 8-14 10m37 2-11 3m10 14-12 1" strokeWidth="3"/>
      <path d="M124 231q19 15 6 33-9 12-15 1-2 20-16 12-11 3-13-9-14-4-3-23 15-28 41-14Z"/>
      <path d="M99 277l3-12m-16 3 5-10" strokeWidth="3"/>
    </g>
    <path d="M120 94 97 80m47-8-11-26m24 18 1-15M518 246l19 4m-23 13 13 9M51 365l27-3m-13 20 17-6" strokeWidth="3.5"/>
    <path d="M418 318q36 10 28 32t40 16" strokeDasharray="5 8" strokeWidth="2.5"/>
  </svg>
}
