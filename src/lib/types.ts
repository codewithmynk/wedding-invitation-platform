export interface TemplateRecord {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  price_inr: number;
  accent_color: string;
  is_active: boolean;
  sort_order: number;
}

export interface PlatformSettings {
  id: number;
  site_name: string;
  support_email: string;
  support_whatsapp: string;
  expiry_days_after_wedding: number;
  storage_bucket_photos: string;
  storage_bucket_audio: string;
  max_photos_per_invite: number;
  max_photo_mb: number;
  allow_custom_audio: boolean;
}

export interface EventItem {
  nameGu: string;
  nameEn: string;
  dateGu: string;
  dateEn: string;
  timeGu: string;
  timeEn: string;
  venue: string;
  descriptionGu: string;
  descriptionEn: string;
}

export interface InvitationConfig {
  invocationGu: string;
  invocationEn: string;
  groomGu: string;
  groomEn: string;
  groomParentsGu: string;
  groomParentsEn: string;
  brideGu: string;
  brideEn: string;
  brideParentsGu: string;
  brideParentsEn: string;
  inviteMessageGu: string;
  inviteMessageEn: string;
  fromSignatureGu: string;
  fromSignatureEn: string;
  tahukoGu?: string;
  venueNameGu: string;
  venueNameEn: string;
  mapUrl: string;
  phones: string[];
  hashtag: string;
  photos: string[];
  events: EventItem[];
}

export interface InvitationRecord {
  id: string;
  user_id: string | null;
  slug: string;
  template_id: string;
  groom_name: string;
  bride_name: string;
  wedding_date: string;
  expires_at: string;
  config_json: InvitationConfig;
  status: 'draft' | 'paid' | 'expired' | 'disabled';
  amount_paid_inr: number;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  created_at: string;
}
