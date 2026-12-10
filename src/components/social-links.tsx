import { SOCIAL_BRAND_PATHS, SOCIAL_PLATFORM_LABELS, type SocialLink } from '@/lib/social'

const toneStyles = {
  'on-dark': 'border-white/25 text-white/75 hover:border-gold-light hover:text-gold-light',
  'on-light': 'border-navy/20 text-navy/70 hover:border-gold hover:text-gold',
} as const

export default function SocialLinks({
  links,
  tone,
  className = '',
}: {
  links: SocialLink[]
  tone: keyof typeof toneStyles
  className?: string
}) {
  if (links.length === 0) return null

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {links.map((link) => (
        <a
          key={`${link.platform}-${link.url}`}
          href={link.url}
          target="_blank"
          rel="noreferrer"
          aria-label={SOCIAL_PLATFORM_LABELS[link.platform]}
          className={`grid size-10 place-items-center rounded-full border transition-colors ${toneStyles[tone]}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-4" fill="currentColor">
            <path d={SOCIAL_BRAND_PATHS[link.platform]} />
          </svg>
        </a>
      ))}
    </div>
  )
}
