import type React from 'react';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Info,
  MessageCircle,
  Package,
  Phone,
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
  { id: 'eye', label: 'Detail' },
  { id: 'external-link', label: 'Tautan' },
  { id: 'phone', label: 'Telepon' },
  { id: 'info', label: 'Info' },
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
  color,
  size,
}: {
  icon?: OrderButtonIconId;
  className?: string;
  style?: React.CSSProperties;
  color?: string;
  size?: number;
}) {
  const mergedStyle: React.CSSProperties | undefined =
    color || size || style
      ? {
          ...(color ? { color } : {}),
          ...(size ? { width: size, height: size } : {}),
          ...style,
        }
      : undefined;
  const effectiveClass = size ? 'shrink-0' : className;
  switch (icon) {
    case 'none':
      return null;
    case 'shopping-cart':
      return <ShoppingCart className={effectiveClass} style={mergedStyle} />;
    case 'message-circle':
      return <MessageCircle className={effectiveClass} style={mergedStyle} />;
    case 'utensils':
      return <Utensils className={effectiveClass} style={mergedStyle} />;
    case 'package':
      return <Package className={effectiveClass} style={mergedStyle} />;
    case 'calendar':
      return <Calendar className={effectiveClass} style={mergedStyle} />;
    case 'zap':
      return <Zap className={effectiveClass} style={mergedStyle} />;
    case 'plus':
      return <Plus className={effectiveClass} style={mergedStyle} />;
    case 'check-circle':
      return <CheckCircle2 className={effectiveClass} style={mergedStyle} />;
    case 'eye':
      return <Eye className={effectiveClass} style={mergedStyle} />;
    case 'external-link':
      return <ExternalLink className={effectiveClass} style={mergedStyle} />;
    case 'phone':
      return <Phone className={effectiveClass} style={mergedStyle} />;
    case 'info':
      return <Info className={effectiveClass} style={mergedStyle} />;
    case 'shopping-bag':
    default:
      return <ShoppingBag className={effectiveClass} style={mergedStyle} />;
  }
}
