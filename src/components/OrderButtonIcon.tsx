import type React from 'react';
import {
  Calendar,
  CheckCircle2,
  MessageCircle,
  Package,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Utensils,
  Zap,
} from 'lucide-react';
import type { OrderButtonIconId } from '../types/builder';

export interface OrderButtonIconOption {
  id: OrderButtonIconId;
  label: string;
}

export const ORDER_BUTTON_ICON_OPTIONS: OrderButtonIconOption[] = [
  { id: 'shopping-bag', label: 'Tas' },
  { id: 'shopping-cart', label: 'Keranjang' },
  { id: 'message-circle', label: 'WhatsApp' },
  { id: 'utensils', label: 'Kuliner' },
  { id: 'package', label: 'Paket' },
  { id: 'calendar', label: 'Booking' },
  { id: 'zap', label: 'Cepat' },
  { id: 'plus', label: 'Tambah' },
  { id: 'check-circle', label: 'Pilih' },
  { id: 'none', label: 'Tanpa Ikon' },
];

export const ORDER_BUTTON_COLOR_PRESETS: Array<{ label: string; hex: string }> = [
  { label: 'Emerald', hex: '#00C98A' },
  { label: 'Navy', hex: '#17243D' },
  { label: 'Hijau WA', hex: '#059669' },
  { label: 'Oranye', hex: '#EA580C' },
  { label: 'Biru', hex: '#2563EB' },
  { label: 'Merah', hex: '#DC2626' },
];

export const ORDER_BUTTON_FG_COLOR_PRESETS: Array<{ label: string; hex: string }> = [
  { label: 'Putih', hex: '#FFFFFF' },
  { label: 'Navy', hex: '#17243D' },
  { label: 'Kuning', hex: '#FACC15' },
  { label: 'Emerald', hex: '#00C98A' },
  { label: 'Oranye', hex: '#FB923C' },
  { label: 'Hitam', hex: '#0F172A' },
];

export function OrderButtonIcon({
  icon,
  className = 'w-3.5 h-3.5 shrink-0',
  style,
}: {
  icon?: OrderButtonIconId;
  className?: string;
  style?: React.CSSProperties;
}) {
  switch (icon) {
    case 'none':
      return null;
    case 'shopping-cart':
      return <ShoppingCart className={className} style={style} />;
    case 'message-circle':
      return <MessageCircle className={className} style={style} />;
    case 'utensils':
      return <Utensils className={className} style={style} />;
    case 'package':
      return <Package className={className} style={style} />;
    case 'calendar':
      return <Calendar className={className} style={style} />;
    case 'zap':
      return <Zap className={className} style={style} />;
    case 'plus':
      return <Plus className={className} style={style} />;
    case 'check-circle':
      return <CheckCircle2 className={className} style={style} />;
    case 'shopping-bag':
    default:
      return <ShoppingBag className={className} style={style} />;
  }
}
