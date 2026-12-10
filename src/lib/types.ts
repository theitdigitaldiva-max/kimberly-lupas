import type { SocialLink } from '@/lib/social'

export type AdminRole = 'super_admin' | 'admin'

export interface AdminUser {
  user_id: string
  email: string
  role: AdminRole
  created_by: string | null
  created_at: string
}

export type PropertyType = string

export type PropertyStatus = 'for-sale' | 'for-rent' | 'pending' | 'sold'

export type InquiryStatus = 'new' | 'contacted' | 'closed'

export interface PropertyTypeOption {
  value: string
  label: string
}

export interface PropertyTypeRecord extends PropertyTypeOption {
  id: string
  archived_at: string | null
  property_count?: number
}

export const DEFAULT_PROPERTY_TYPES: PropertyTypeOption[] = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'condominium', label: 'Condominium' },
  { value: 'house', label: 'House' },
  { value: 'lot', label: 'Lot' },
  { value: 'townhouse', label: 'Townhouse' },
]

export const PROPERTY_STATUSES = [
  { value: 'for-sale', label: 'For Sale' },
  { value: 'for-rent', label: 'For Rent' },
  { value: 'pending', label: 'Pending' },
  { value: 'sold', label: 'Sold' },
] as const satisfies ReadonlyArray<{ value: PropertyStatus; label: string }>

export const INQUIRY_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
] as const satisfies ReadonlyArray<{ value: InquiryStatus; label: string }>

export interface Property {
  id: string
  slug: string
  title: string
  description: string
  location: string
  address: string
  property_type: PropertyType
  property_type_label?: string | null
  status: PropertyStatus
  price: number
  currency: string
  bedrooms: number | null
  bathrooms: number | null
  floor_area: number | null
  lot_area: number | null
  amenities: string[]
  featured: boolean
  published: boolean
  archived_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface PropertyWithImages extends Property {
  images: PropertyImageWithUrl[]
  videos: PropertyVideoWithUrl[]
}

export interface PropertyImage {
  id: string
  property_id: string
  storage_path: string
  alt_text: string
  sort_order: number
  is_cover: boolean
  archived_at: string | null
  created_at: string
}

export interface PropertyImageWithUrl extends PropertyImage {
  url: string
}

export interface PropertyVideo {
  id: string
  property_id: string
  storage_path: string
  title: string
  mime_type: string
  sort_order: number
  archived_at: string | null
  created_at: string
}

export interface PropertyVideoWithUrl extends PropertyVideo {
  url: string
}

export interface Inquiry {
  id: string
  property_id: string | null
  name: string
  email: string
  phone: string
  message: string
  status: InquiryStatus
  website: string
  created_at: string
}

export type HeroSlideKind = 'image' | 'video'

export interface HeroSlide {
  id: string
  kind: HeroSlideKind
  path: string
  alt: string
  seconds: number
}

export interface HeroSlideWithUrl extends HeroSlide {
  url: string
}

export interface ListingHeroPhoto {
  id: string
  url: string
  storage_path: string
  alt_text: string
  sort_order: number
  is_cover: boolean
  created_at: string
  property_id: string
  property_title: string
  property_slug: string
}

export interface SiteSettings {
  brand_name: string
  brand_tagline: string
  show_brokerage_badge: boolean
  brokerage_name: string
  brokerage_logo_path: string
  agent_name: string
  agent_role: string
  agent_license_no: string
  agent_languages: string
  hero_eyebrow: string
  hero_title: string
  hero_description: string
  about_eyebrow: string
  about_heading: string
  about_text: string
  contact_heading: string
  contact_text: string
  contact_email: string
  contact_phone: string
  office_address: string
  office_hours: string
  social_links: SocialLink[]
  hero_slides: HeroSlide[]
  hero_auto_enabled: boolean
  hero_auto_seconds: number
  hero_auto_limit: number
  hero_auto_first_image_id: string
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brand_name: 'Kimberly Lupas',
  brand_tagline: 'Commercial, office & residential real estate.',
  show_brokerage_badge: true,
  brokerage_name: 'Realty ONE Group Upgrade',
  brokerage_logo_path: '/images/realty-one-group-upgrade-powered.png',
  agent_name: 'Kimberly Mikko Lupas',
  agent_role: 'Salesperson',
  agent_license_no: '15149',
  agent_languages: 'English, Filipino',
  hero_eyebrow: 'Commercial · Office · Residential',
  hero_title: 'Find a place that feels distinctly yours.',
  hero_description:
    'Discover thoughtfully selected homes, guided by local insight and a commitment to exceptional service.',
  about_eyebrow: 'Meet Kimberly',
  about_heading: 'Real estate, handled with care.',
  about_text:
    'With a passion for connecting people with the right spaces, I specialize in commercial, office, and residential properties, matching clients with properties that align with their needs, goals, and future plans. My approach to real estate is built on trust, understanding, and a genuine commitment to helping clients find the right place for their next chapter.\n\nBeyond real estate, I express my creativity through jewelry design and gemstone crafting, creating meaningful pieces inspired by life\'s experiences, its ups and downs, and the milestones that shape who we become. My passion for traveling, wellness, and personal growth deepens my appreciation for life\'s journey and the stories behind every meaningful creation.',
  contact_heading: 'Let’s find your next chapter.',
  contact_text:
    'Whether you’re looking for a commercial space, office, or home, Kimberly will help you find a property that fits your needs, goals, and future plans.',
  contact_email: '',
  contact_phone: '+639454813678',
  office_address: 'Realty ONE Group Upgrade',
  office_hours: 'Monday–Saturday, 9:00 AM–6:00 PM',
  social_links: [],
  hero_auto_enabled: true,
  hero_auto_seconds: 5,
  hero_auto_limit: 12,
  hero_auto_first_image_id: '',
  hero_slides: [
    {
      id: 'bundled-hero-house',
      kind: 'image',
      path: '/images/hero-house.jpg',
      alt: 'Contemporary luxury home with warm stone accents',
      seconds: 6,
    },
  ],
}
