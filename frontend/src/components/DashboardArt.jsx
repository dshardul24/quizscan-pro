export default function DashboardArt() {
  return (
    <svg className="dashboard-art" aria-hidden="true" viewBox="0 0 330 158" fill="none">
      <circle cx="236" cy="60" r="53" fill="#ffbd4b" />
      <path fill="#58b18a" d="M108 157C44 151 29 112 28 86c32 2 56 21 80 71ZM89 130C51 87 70 49 81 39c19 26 21 53 8 91Z" />
      <path stroke="#133f35" strokeWidth="2" d="M82 64q-2 65 26 94l-64-56" />
      <path d="M204 158c15-47 53-75 104-75-15 45-49 67-104 75Z" fill="#9cd8ac"/>
      <path stroke="#133f35" strokeWidth="2" d="m217 151 72-58"/>
      <g transform="rotate(13 170 96)">
        <rect x="112" y="31" width="114" height="150" rx="6" fill="#e86a40"/>
      </g>
      <g transform="rotate(-10 160 99)">
        <rect x="101" y="17" width="114" height="155" rx="6" fill="#fffbef"/>
        <rect x="113" y="32" width="90" height="8" rx="3" fill="#183e34"/>
        {[56, 88, 120].map(y => <g key={y} transform={'translate(114 ' + y + ')'}>
          <circle cx="8" cy="8" r="8" stroke="#52937e" strokeWidth="2" />
          <path d="M28 5h57M28 13h38" stroke="#a9c7bb" strokeWidth="4" strokeLinecap="round"/>
        </g>)}
        <path stroke="#006745" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" d="m117 94 6 5 12-15" />
      </g>
      <g transform="rotate(32 234 88)">
        <rect x="225" y="22" width="18" height="111" rx="3" fill="#e36238"/>
        <path fill="#ffc44a" d="M225 42h18v91h-18z"/>
        <path fill="#f89823" d="M235 42h8v91h-8z"/>
        <path fill="#ffe5b1" d="m225 133 9 22 9-22z"/>
        <path fill="#132d25" d="m231 147 3 8 3-8zM225 35h18v8h-18z"/>
      </g>
    </svg>
  );
}
