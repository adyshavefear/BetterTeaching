// Original vector backdrop. The paper planes and hills are decorative.
export default function Landscape(){
  return <div className="landscape" aria-hidden="true">
    <svg className="hills" viewBox="0 0 1600 510" preserveAspectRatio="none">
      <defs>
        <linearGradient id="far" x2="0" y2="1">
          <stop stopColor="#aabff2"/><stop offset="1" stopColor="#f6faff"/>
        </linearGradient>
        <linearGradient id="near" x2="0" y2="1">
          <stop stopColor="#769ae3"/><stop offset=".88" stopColor="#f8fbff"/>
        </linearGradient>
        <linearGradient id="fog" x2="0" y2="1">
          <stop stopColor="#f8fbff" stopOpacity="0"/><stop offset="1" stopColor="#f8fbff"/>
        </linearGradient>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".54" numOctaves="3" stitchTiles="stitch"/></filter>
        <path id="pine" d="M0 0l-4 14h2l-5 10h3l-6 12H10L4 24h3L2 14h2Z"/>
      </defs>
      <g fill="white" opacity=".65">
        <path d="M0 70q42-19 82 4 29-8 58 8 90 0 135 14H0Z"/>
        <path d="M1600 60q-42-17-72 3-44-12-73 8-76 3-140 10h285Z"/>
      </g>
      <path fill="url(#far)" d="M0 116 43 138 87 133 134 153 230 111 254 119 280 101 312 112 342 99 370 116 400 117 509 166 590 177 720 232 960 213 1067 165 1103 166 1200 132 1250 141 1302 119 1330 125 1431 78 1475 97 1512 88 1600 131V510H0Z"/>
      <path fill="#f9faff" opacity=".76" d="M230 111l24 8 26-18 32 11 30-13 28 17 30 1 45 20-55-11-29 3-16-13-25 2-19 8-18-13-33 18ZM1340 120l91-42 44 19 37-9 61 30-57-13-19 8-26-4-25-10-20 8-7-10-25 15-17-2Z"/>
      <path fill="url(#far)" d="M0 85q113 46 170 80t177 36q99 3 268 91l403 40 171-75q70-84 162-78t249-67V510H0Z"/>
      <path fill="url(#near)" d="M0 164q72 16 154 53t129 23q123-6 313 110h528q111-103 199-111t138-48q65-41 139-54V510H0Z"/>
      <g fill="#799be0" opacity=".78">{Array.from({length:150},(_,i)=>{
        const x=(i*83)%400
        const scale=.35+(i*37%29)/29
        return <use key={i} href="#pine" transform={'translate('+(i%2?x:1600-x)+' '+(228+x*.36+Math.sin(x/47)*14-scale*22)+') scale('+scale+')'}/>
      })}</g>
      <path fill="#87aae7" d="M0 203q188 73 252 100t160 27l823 29q145-81 273-113l92-39v303H0Z"/>
      <path fill="url(#fog)" d="M0 211H1600V510H0Z"/>
      <rect width="1600" height="510" filter="url(#grain)" opacity=".085"/>
      <path fill="url(#fog)" d="M0 370H1600V510H0Z"/>
    </svg>
    <svg className="flight" viewBox="0 0 360 250">
      <path d="M-18 213C88 139 168 254 180 170 190 108 97 128 140 175Q187 222 257 90" stroke="#4965ba" strokeDasharray="5 7" strokeLinecap="round" strokeWidth="2" fill="none"/>
      <g transform="translate(206 6) rotate(-9 65 55)">
        <path fill="#4164de" d="M2 35 131 7 49 98 43 62Z"/>
        <path fill="#233d9a" d="M49 98 60 62 110 25Z"/>
        <path fill="#fff" d="M2 35 131 7 44 56Z"/>
        <path fill="#f8fcff" d="M56 67 131 7 93 95Z"/>
        <path fill="#bccdfc" d="M44 56 131 7 56 67 49 98Z"/>
      </g>
    </svg>
    <svg className="sun" viewBox="0 0 200 180">
      <defs><linearGradient id="sun" x2=".2" y2="1"><stop stopColor="#ffca70"/><stop offset="1" stopColor="#ffe6b0"/></linearGradient></defs>
      <circle cx="111" cy="90" r="57" fill="url(#sun)"/>
      <g fill="none" stroke="#3d5489" strokeWidth="3.3" strokeLinecap="round">
        <path d="M9 92q12-2 18 7 3-11 15-14M38 60q9 0 14 7 3-8 11-10M150 122q8-1 13 5 4-9 14-9"/>
      </g>
      <path fill="white" opacity=".87" d="M42 125q20-6 29-4 22-23 45-6 14-3 31 10Z"/>
    </svg>
  </div>
}
