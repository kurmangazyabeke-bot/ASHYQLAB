// Locally authored vector artwork: crisp at every screen size and independent of external services.
export function laboratoryArt(id='hero') {
  return `<svg class="laboratory-art" viewBox="0 0 660 500" aria-hidden="true"><defs>
    <linearGradient id="${id}-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fcfdf8"/><stop offset=".45" stop-color="#c9d5cc"/><stop offset=".6" stop-color="#eef3eb"/><stop offset="1" stop-color="#9eafa5"/></linearGradient>
    <linearGradient id="${id}-green" x2=".5" y2="1"><stop stop-color="#60c6a4"/><stop offset="1" stop-color="#14604b"/></linearGradient>
    <linearGradient id="${id}-glass" x2="1" y2=".4"><stop stop-color="#e6f6eb" stop-opacity=".65"/><stop offset=".4" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#add9cb" stop-opacity=".4"/></linearGradient>
    <linearGradient id="${id}-ink" x2="0" y2="1"><stop stop-color="#304a48"/><stop offset="1" stop-color="#132e2c"/></linearGradient>
    <filter id="${id}-shadow"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <ellipse cx="345" cy="438" rx="230" ry="24" fill="#12392e" opacity=".1" filter="url(#${id}-shadow)"/>
  <path d="M105 426 362 302 605 411 352 490Z" fill="#e4eae1" opacity=".55"/>
  <g stroke="#baccc0" stroke-width="1" opacity=".55"><path d="m130 429 235-114m-194 134 235-114m-194 134 235-114m-194 134 235-114m-220-1 240 110m-200-130 240 110m-200-130 240 110m-200-130 240 110"/></g>
  <g transform="translate(152 43)">
    <path d="m40 337 158-12 66 35-3 18-176 17-72-40Z" fill="#9bafa3"/>
    <path d="m40 328 157-12 67 34-176 17-75-30Z" fill="url(#${id}-metal)" stroke="#a0b7aa"/>
    <path d="m188 320 30-11 6 28-36 4Z" fill="#285246"/>
    <path d="M178 325V180c0-32-18-67-37-80l24-29c37 25 61 67 61 114v125Z" fill="url(#${id}-metal)" stroke="#9cafa3" stroke-width="2"/>
    <path d="m136 111-21 15-29-30 21-17Z" fill="#244a40"/>
    <path d="m78 56 33-22 77 90-32 22Z" fill="url(#${id}-metal)" stroke="#9cafa3" stroke-width="2"/>
    <path d="m62 34 28-20 27 30-31 21Z" fill="url(#${id}-ink)"/>
    <path d="m54 32 31-22 11 12-32 23Z" fill="#1f3b37"/>
    <path d="m161 134 22-16 9 18-22 18Z" fill="#506f60"/>
    <path d="m148 154 17-17 10 23-20 16Z" fill="#263f38"/>
    <path d="m138 174 16-11 4 32-17 6Z" fill="url(#${id}-green)"/>
    <path d="m98 222 116-16 34 19-120 18Z" fill="#365549" stroke="#7c9987"/>
    <path d="m98 222 30 21v9l-30-17Z" fill="#1c3a30"/>
    <path d="m126 222 48-6 19 10-50 7Z" fill="#d7f2e9" stroke="#8dbfad"/>
    <path d="m160 252 24-3v49l-24 3Z" fill="url(#${id}-metal)"/>
    <ellipse cx="176" cy="306" rx="26" ry="12" fill="#9bb6a8"/><ellipse cx="176" cy="301" rx="21" ry="9" fill="#dff6e8"/>
    <circle cx="218" cy="194" r="26" fill="#193d30" stroke="#779b89" stroke-width="3"/><circle cx="218" cy="194" r="17" fill="#517d66"/><circle cx="218" cy="194" r="6" fill="#c1d2c1"/>
    <path d="m215 145 2-27" stroke="#fafff3" stroke-width="4" opacity=".8"/>
  </g>
  <g transform="translate(438 227)"><ellipse cx="48" cy="176" rx="59" ry="12" fill="#193d30" opacity=".13"/><path d="M14 23v135c0 26 88 26 88 0V23" fill="url(#${id}-glass)" stroke="#9cbdaf" stroke-width="2"/><path d="M16 96v61c0 21 84 21 84 0V96" fill="url(#${id}-green)" opacity=".65"/><ellipse cx="58" cy="96" rx="42" ry="10" fill="#78d1b3" opacity=".85"/><ellipse cx="58" cy="23" rx="44" ry="10" fill="#edf7ed" fill-opacity=".3" stroke="#a0c1b0" stroke-width="2"/><path d="M22 42v100" stroke="#fff" stroke-width="5" opacity=".65"/><g stroke="#6f9985" stroke-width="2"><path d="M82 57h13m-13 20h13m-13 20h13m-13 20h13m-13 20h13"/></g><g fill="#d9fff0" opacity=".7"><circle cx="42" cy="139" r="4"/><circle cx="69" cy="113" r="3"/><circle cx="64" cy="153" r="5"/></g></g>
  <g transform="translate(69 306)"><path d="m0 70 93-31 66 35-94 34Z" fill="#132e2e"/><path d="m0 70 65 36v13L0 83Z" fill="#1f4240"/><path d="m65 106 94-32v13l-94 32Z" fill="#aec5b4"/><path d="m14 69 77-26 50 28-77 28Z" fill="#31534a"/><path d="m31 70 51-17m-35 26 51-17" stroke="#648777" stroke-width="2"/><path d="m106 59-13 44" stroke="#5eb799" stroke-width="5"/></g>
  <g transform="translate(490 83)"><path d="M-10 113 30 3h73l40 110" fill="none" stroke="#587c66" stroke-width="6"/><path d="M-20 113h175l10 8H-28Z" fill="#1b4235"/><path d="M65 5v71" stroke="#325447" stroke-width="2"/><circle cx="65" cy="90" r="16" fill="url(#${id}-metal)" stroke="#789484"/><path d="M57 80q10-5 17 3" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/></g>
  <g fill="#2c6e52"><circle cx="125" cy="150" r="5"/><circle cx="565" cy="228" r="4"/></g><g stroke="#9cbdab" fill="none"><circle cx="131" cy="157" r="15" stroke-dasharray="2 5"/><path d="M110 249h-35m18-18v36m365 210h22m-11-11v22"/></g>
  </svg>`;
}

export const subjectArtwork = (subject,id=subject) => {
  const drawings={
    biology:`<path d="M120 155V75c-5-34 31-55 52-35 28 30-5 70-49 65M120 133c-43 4-69-34-47-55 24-22 48 2 47 31" fill="var(--subject)" fill-opacity=".2"/><path d="M120 159V72m0 40c22-32 40-44 52-59m-52 81c-22-29-31-36-45-45"/><ellipse cx="205" cy="82" rx="31" ry="45" transform="rotate(32 205 82)"/><path d="m187 48 40 18m-48-1 43 20m-46 1 39 17"/><circle cx="62" cy="47" r="17"/><circle cx="62" cy="47" r="6" fill="currentColor"/>`,
    chemistry:`<path d="M78 36v42l-31 61q-13 25 17 25h60q29 0 16-25l-31-61V36M70 36h46"/><path d="M58 128h73l13 26q0 10-20 10H64q-20 0-17-10Z" fill="currentColor" fill-opacity=".3"/><path d="M177 43v104q0 18 31 18t31-18V43m-67 0h72m-65 68h59"/><ellipse cx="207" cy="111" rx="29" ry="7" fill="currentColor" fill-opacity=".2"/><circle cx="91" cy="145" r="5"/><circle cx="204" cy="137" r="4"/><circle cx="216" cy="125" r="3"/>`,
    physics:`<path d="M60 38h175M78 38v119m-24 8h72m-13-60 25 35 35-11"/><path d="M178 40 205 128"/><circle cx="210" cy="143" r="17" fill="currentColor" fill-opacity=".2"/><path d="M139 59q-14 4 0 12t0 12t0 12t0 12t0 12v18"/><rect x="126" y="137" width="27" height="21" rx="3" fill="currentColor" fill-opacity=".2"/><path d="M178 158q30 17 59-10" stroke-dasharray="4 6"/>`,
    geometry:`<path d="m80 154 58-118 69 118Zm58-118v118m-35-47 78 1"/><path d="m53 91 25-51 30 51Z" fill="currentColor" fill-opacity=".12"/><ellipse cx="223" cy="111" rx="26" ry="41"/><path d="m197 111 52 0m-26-41v82M68 165h155"/><circle cx="138" cy="154" r="4" fill="currentColor"/>`,
    math:`<path d="M52 154V45m0 109h187"/><path d="M62 144q50-2 80-44t70-65" stroke-width="4"/><path d="M65 124h40v30m0-53h30v53m0-86h28v86m0-118h25v118" fill="currentColor" fill-opacity=".12"/><circle cx="136" cy="108" r="6" fill="currentColor"/><path d="M215 124h28m-14-14v28"/>`,
    informatics:`<rect x="86" y="56" width="116" height="80" rx="12"/><rect x="104" y="73" width="80" height="45" rx="4" fill="currentColor" fill-opacity=".15"/><path d="M110 56V38m25 18V32m26 24V32m25 24V38M110 136v21m25-21v25m26-25v25m25-25v21M86 75H62m24 22H57m29 22H63m139-44h24m-24 22h30m-30 22h24"/><path d="m123 88-11 8 11 8m42-16 11 8-11 8m-24-21-6 26"/>`,
    kazakh:`<path d="M49 54q54-28 96 0 42-28 96 0v104q-55-27-96 0-42-27-96 0Zm96 0v104" fill="currentColor" fill-opacity=".08"/><path d="M68 77h55M68 94h40m-40 17h48m53-33h54m-54 17h39m-39 17h47"/><text x="146" y="44" font-size="30" fill="currentColor" stroke="none" text-anchor="middle">Қ</text>`,
    english:`<rect x="50" y="47" width="100" height="72" rx="16" fill="currentColor" fill-opacity=".1"/><path d="m74 119-12 24 37-24"/><rect x="143" y="90" width="99" height="65" rx="16"/><path d="m219 155 14 15-34-15"/><text x="99" y="92" font-size="31" fill="currentColor" stroke="none" text-anchor="middle">Aa</text><path d="M164 113h55m-55 20h39"/>`,
    russian:`<path d="M65 52h152v112H65Z" fill="currentColor" fill-opacity=".08"/><path d="m93 49 21-14h96l18 15m-137 30h95m-95 59h95m-95-18h50"/><text x="142" y="115" font-size="30" fill="currentColor" stroke="none" text-anchor="middle">Я</text><path d="m208 147 26-57 12 6-26 57-14 15Z"/>`,
  };
  return `<svg class="subject-art" viewBox="0 0 290 195" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><pattern id="${id}-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="currentColor" stroke="none" opacity=".18"/></pattern></defs><rect width="290" height="195" fill="url(#${id}-dots)" stroke="none"/>${drawings[subject]||drawings.physics}</svg>`;
};
