// Ícones SVG simples (traço), sem dependência externa.
type P = { className?: string };
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export const IconeSacola = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <path d="M6 7h12l1 13H5L6 7Z" />
    <path d="M9 7a3 3 0 0 1 6 0" />
  </svg>
);
export const IconeVoltar = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
);
export const IconeMais = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconeMenos = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M5 12h14" />
  </svg>
);
export const IconeLixeira = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
);
export const IconeCheck = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <path d="M5 12l5 5L20 7" />
  </svg>
);
export const IconeRelogio = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
export const IconeCopiar = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a2 2 0 0 1 2-2h8" />
  </svg>
);
export const IconePix = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <path d="M12 3l9 9-9 9-9-9 9-9Z" />
    <path d="M8 12h8" />
  </svg>
);
export const IconeCartao = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 10h18M7 15h3" />
  </svg>
);
export const IconeBusca = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </svg>
);
export const IconeImagem = ({ className = "h-8 w-8" }: P) => (
  <svg {...base} className={className}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="2" />
    <path d="M21 16l-5-5-9 9" />
  </svg>
);
export const IconeLua = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
  </svg>
);
export const IconeSol = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
export const IconeCasa = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M3 11l9-7 9 7M5 10v10h14V10" />
  </svg>
);
export const IconeLista = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </svg>
);
export const IconeEtiqueta = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M3 12V4h8l10 10-8 8L3 12Z" />
    <circle cx="7.5" cy="8.5" r="1.5" />
  </svg>
);
export const IconeCaixa = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M3 7l9-4 9 4-9 4-9-4ZM3 7v10l9 4 9-4V7M12 11v10" />
  </svg>
);
export const IconeMenu = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);
export const IconeSair = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3" />
  </svg>
);
export const IconeLoja = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M4 9l1-5h14l1 5M4 9h16v11H4V9ZM9 20v-6h6v6" />
  </svg>
);
export const IconeFechar = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const IconeSoma = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M18 5H6l6 7-6 7h12" />
  </svg>
);
export const IconeCheckLista = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M9 6h12M9 12h12M9 18h12M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" />
  </svg>
);
export const IconeDownload = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </svg>
);
export const IconeUpload = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M12 20V9M7 14l5-5 5 5M5 4h14" />
  </svg>
);
