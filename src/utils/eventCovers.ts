/**
 * Clean, visual-first editorial GDGoC Universitas Hasanuddin event photography
 * artwork for seeded albums & fallback covers (purely graphical, centered composition
 * so it never crops text or collides with UI overlay pills on any aspect ratio).
 */

interface CoverTheme {
  bg1: string;
  bg2: string;
  accent1: string;
  accent2: string;
  accent3: string;
  scene: 'stage' | 'workshop' | 'crowd' | 'hackathon' | 'community';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function encodeSvg(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}

export function createEventCoverSvg(t: CoverTheme): string {
  const sceneGraphic =
    t.scene === 'stage'
      ? `
        <!-- Stage spotlight beams -->
        <polygon points="240,0 130,450 350,450" fill="${t.accent1}" opacity="0.12"/>
        <polygon points="560,0 450,450 670,450" fill="${t.accent2}" opacity="0.14"/>
        <!-- Centered presentation & media deck -->
        <rect x="210" y="96" width="380" height="224" rx="28" fill="#FFFFFF" fill-opacity="0.94" stroke="${t.accent1}" stroke-width="3"/>
        <circle cx="244" cy="126" r="7" fill="#EA4335"/>
        <circle cx="268" cy="126" r="7" fill="#FBBC05"/>
        <circle cx="292" cy="126" r="7" fill="#109D58"/>
        <rect x="242" y="158" width="176" height="18" rx="9" fill="${t.accent1}" opacity="0.88"/>
        <rect x="242" y="190" width="240" height="12" rx="6" fill="#CBD5E1"/>
        <rect x="242" y="214" width="196" height="12" rx="6" fill="#E2E8F0"/>
        <circle cx="526" cy="248" r="36" fill="${t.accent2}" opacity="0.92"/>
        <polygon points="516,233 544,248 516,263" fill="#FFFFFF"/>
        <rect x="242" y="254" width="128" height="32" rx="16" fill="${t.accent3}" opacity="0.22"/>
      `
      : t.scene === 'workshop'
        ? `
        <!-- Hands-on code & photo studio cards -->
        <g transform="rotate(-4 330 220)">
          <rect x="190" y="102" width="270" height="210" rx="26" fill="#FFFFFF" fill-opacity="0.95" stroke="${t.accent1}" stroke-width="3"/>
          <circle cx="222" cy="132" r="6" fill="#EA4335"/>
          <circle cx="242" cy="132" r="6" fill="#FBBC05"/>
          <circle cx="262" cy="132" r="6" fill="#109D58"/>
          <rect x="218" y="160" width="144" height="14" rx="7" fill="${t.accent1}" opacity="0.85"/>
          <rect x="218" y="186" width="206" height="11" rx="5.5" fill="#CBD5E1"/>
          <rect x="218" y="208" width="166" height="11" rx="5.5" fill="${t.accent2}" opacity="0.65"/>
          <rect x="218" y="242" width="118" height="34" rx="17" fill="${t.accent1}"/>
        </g>
        <g transform="rotate(6 520 230)">
          <rect x="430" y="114" width="184" height="206" rx="22" fill="#FFFFFF" stroke="rgba(0,0,0,0.08)" stroke-width="2"/>
          <rect x="448" y="132" width="148" height="122" rx="14" fill="${t.accent2}" opacity="0.22"/>
          <circle cx="522" cy="186" r="28" fill="${t.accent2}" opacity="0.85"/>
          <circle cx="530" cy="178" r="8" fill="#FFFFFF" opacity="0.85"/>
          <rect x="468" y="274" width="108" height="12" rx="6" fill="#CBD5E1"/>
        </g>
      `
        : t.scene === 'crowd'
          ? `
        <!-- Centered Polaroid memory collage -->
        <g transform="rotate(-8 310 225)">
          <rect x="202" y="96" width="194" height="224" rx="22" fill="#FFFFFF" stroke="rgba(0,0,0,0.08)" stroke-width="2.5"/>
          <rect x="220" y="114" width="158" height="142" rx="14" fill="${t.accent1}" opacity="0.2"/>
          <circle cx="278" cy="176" r="24" fill="${t.accent1}" opacity="0.82"/>
          <circle cx="326" cy="186" r="20" fill="${t.accent3}" opacity="0.82"/>
          <rect x="242" y="278" width="114" height="12" rx="6" fill="#CBD5E1"/>
        </g>
        <g transform="rotate(7 485 225)">
          <rect x="386" y="92" width="202" height="232" rx="22" fill="#FFFFFF" stroke="rgba(0,0,0,0.08)" stroke-width="2.5"/>
          <rect x="404" y="110" width="166" height="148" rx="14" fill="${t.accent2}" opacity="0.24"/>
          <circle cx="487" cy="182" r="34" fill="${t.accent2}" opacity="0.9"/>
          <circle cx="497" cy="172" r="10" fill="#FFFFFF" opacity="0.85"/>
          <rect x="430" y="280" width="114" height="12" rx="6" fill="#CBD5E1"/>
        </g>
      `
          : `
        <!-- Centered Creative Media DSLR / Camera Lens & Film Frame -->
        <rect x="236" y="104" width="328" height="218" rx="34" fill="#FFFFFF" fill-opacity="0.95" stroke="${t.accent1}" stroke-width="3"/>
        <rect x="348" y="80" width="104" height="30" rx="12" fill="${t.accent1}" opacity="0.9"/>
        <circle cx="400" cy="212" r="68" fill="${t.accent1}" opacity="0.14"/>
        <circle cx="400" cy="212" r="48" fill="${t.accent1}" opacity="0.9"/>
        <circle cx="400" cy="212" r="24" fill="#FFFFFF" opacity="0.94"/>
        <circle cx="410" cy="202" r="8" fill="${t.accent2}"/>
        <circle cx="518" cy="142" r="12" fill="${t.accent2}"/>
        <rect x="268" y="134" width="44" height="14" rx="7" fill="${t.accent3}" opacity="0.85"/>
      `;

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${escapeXml(t.bg1)}"/>
        <stop offset="100%" stop-color="${escapeXml(t.bg2)}"/>
      </linearGradient>
    </defs>

    <rect width="800" height="450" fill="url(#bg)"/>

    <!-- Ambient pastel blobs -->
    <circle cx="690" cy="84" r="118" fill="${t.accent1}" opacity="0.14"/>
    <circle cx="110" cy="368" r="136" fill="${t.accent2}" opacity="0.16"/>
    <circle cx="145" cy="96" r="56" fill="${t.accent3}" opacity="0.16"/>
    <circle cx="655" cy="364" r="70" fill="${t.accent3}" opacity="0.14"/>

    <!-- Subtle viewfinder brackets -->
    <path d="M54 84 L54 54 L84 54" fill="none" stroke="${t.accent1}" stroke-width="4.5" stroke-linecap="round" opacity="0.38"/>
    <path d="M746 84 L746 54 L716 54" fill="none" stroke="${t.accent1}" stroke-width="4.5" stroke-linecap="round" opacity="0.38"/>
    <path d="M54 366 L54 396 L84 396" fill="none" stroke="${t.accent1}" stroke-width="4.5" stroke-linecap="round" opacity="0.38"/>
    <path d="M746 366 L746 396 L716 396" fill="none" stroke="${t.accent1}" stroke-width="4.5" stroke-linecap="round" opacity="0.38"/>

    ${sceneGraphic}
  </svg>
  `;

  return encodeSvg(svg);
}

export const EVENT_COVERS = {
  buildWithAi: createEventCoverSvg({
    bg1: '#E6F0FF',
    bg2: '#FFF6DF',
    accent1: '#0061FF',
    accent2: '#FBBC05',
    accent3: '#109D58',
    scene: 'stage',
  }),
  flutterStudyJam: createEventCoverSvg({
    bg1: '#E4F8ED',
    bg2: '#EDF5FF',
    accent1: '#00914A',
    accent2: '#4385F3',
    accent3: '#FBBC05',
    scene: 'workshop',
  }),
  infoSession: createEventCoverSvg({
    bg1: '#FFF3D4',
    bg2: '#FFEAE8',
    accent1: '#FF9A0D',
    accent2: '#EA4335',
    accent3: '#0061FF',
    scene: 'crowd',
  }),
  cloudStudyJam: createEventCoverSvg({
    bg1: '#EAF2FF',
    bg2: '#E7F8EF',
    accent1: '#4385F3',
    accent2: '#109D58',
    accent3: '#FF9A0D',
    scene: 'workshop',
  }),
  solutionChallenge: createEventCoverSvg({
    bg1: '#FFE9E6',
    bg2: '#FFF5DB',
    accent1: '#EA4335',
    accent2: '#FF9A0D',
    accent3: '#0061FF',
    scene: 'hackathon',
  }),
  coreKickoff: createEventCoverSvg({
    bg1: '#E7F8EF',
    bg2: '#FFF4D5',
    accent1: '#109D58',
    accent2: '#FBBC05',
    accent3: '#EA4335',
    scene: 'crowd',
  }),
};

export function createFallbackAlbumCover(_title: string, category: string): string {
  const cat = category.toLowerCase();
  if (cat.includes('study')) return EVENT_COVERS.flutterStudyJam;
  if (cat.includes('info')) return EVENT_COVERS.infoSession;
  if (cat.includes('hack') || cat.includes('work')) return EVENT_COVERS.solutionChallenge;
  if (cat.includes('comm')) return EVENT_COVERS.coreKickoff;
  return EVENT_COVERS.buildWithAi;
}
