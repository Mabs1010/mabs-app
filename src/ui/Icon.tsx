import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import {
  AlarmClock, ArrowLeft, ArrowRight, ArrowUpRight, ArrowDownLeft, Award, Banknote, Bell, Briefcase,
  Bus, Calendar, CalendarDays, Camera, Car, CarFront, ChartColumn, Check, ChevronDown, ChevronRight,
  CircleCheck, CircleX, ClipboardList, Clock, Copy, CreditCard, Crosshair, FileText, Flag, Flame, Fuel,
  Gem, Gift, Globe, Hand, HandCoins, Headset, House, IdCard, Info, LayoutDashboard, Lightbulb,
  LogOut, LucideIcon, Map as MapIcon, MapPin, Medal, Megaphone, Menu, MessageCircle, Minus,
  Moon, Navigation, NotebookPen, PartyPopper, Pencil, Phone, Plane, Plus, RefreshCw, Route,
  Search, SendHorizontal, Settings, Share2, Shield, ShieldCheck, Siren, Smartphone, Sparkles,
  Star, ThumbsUp, Ticket, Timer, Trash2, TrendingUp, Trophy, Truck, Upload, User, Users, Van,
  Wallet, X, Zap, CircleDot, Lock, Sun,
} from 'lucide-react-native';
import { colors } from './theme';

/**
 * Every icon the app uses, by a stable name. Data (vehicle types, menu items,
 * notifications) stores these names instead of emoji, which render differently
 * per platform and not at all for flags on Windows/web.
 */
const ICONS = {
  // vehicles
  saloon: Car, suv: CarFront, pickup: Truck, minivan: Van, bus: Bus, car: Car, plane: Plane,
  // navigation / actions
  back: ArrowLeft, forward: ArrowRight, chevron: ChevronRight, 'chevron-down': ChevronDown,
  close: X, check: Check, 'check-circle': CircleCheck, 'x-circle': CircleX, menu: Menu,
  send: SendHorizontal, edit: Pencil, camera: Camera, logout: LogOut, refresh: RefreshCw,
  search: Search, plus: Plus, minus: Minus, trash: Trash2, copy: Copy, share: Share2,
  upload: Upload, 'arrow-up-right': ArrowUpRight, 'arrow-down-left': ArrowDownLeft,
  // places / trips
  home: House, work: Briefcase, pin: MapPin, map: MapIcon, flag: Flag, route: Route,
  navigation: Navigation, locate: Crosshair, dot: CircleDot, globe: Globe,
  // time
  clock: Clock, timer: Timer, alarm: AlarmClock, calendar: Calendar, 'calendar-days': CalendarDays,
  // money
  card: CreditCard, wallet: Wallet, cash: Banknote, money: HandCoins, phone: Smartphone,
  // people / comms
  user: User, users: Users, call: Phone, chat: MessageCircle, bell: Bell, megaphone: Megaphone,
  wave: Hand, support: Headset,
  // status / misc
  zap: Zap, flame: Flame, trending: TrendingUp, star: Star, gift: Gift, ticket: Ticket,
  party: PartyPopper, sparkles: Sparkles, shield: Shield, 'shield-check': ShieldCheck, siren: Siren,
  settings: Settings, chart: ChartColumn, dashboard: LayoutDashboard, clipboard: ClipboardList,
  file: FileText, 'id-card': IdCard, notes: NotebookPen, lightbulb: Lightbulb, moon: Moon, sun: Sun, fuel: Fuel,
  info: Info, lock: Lock, 'thumbs-up': ThumbsUp,
  // loyalty tiers
  award: Award, medal: Medal, trophy: Trophy, gem: Gem,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  /** Fill the shape (stars). Pass a colour, or true to use `color`. */
  fill?: string | boolean;
  style?: StyleProp<ViewStyle>;
}

export function Icon({ name, size = 20, color = colors.ink, strokeWidth = 2, fill, style }: IconProps) {
  const Cmp = ICONS[name];
  const f = fill === true ? color : fill || 'none';
  const glyph = <Cmp size={size} color={color} strokeWidth={strokeWidth} fill={f} />;
  return style ? <View style={style}>{glyph}</View> : glyph;
}

/** Ghana flag. Lucide has no flags, and the flag emoji shows as "GH" on Windows/web. */
export function GhanaFlag({ width = 20, style }: { width?: number; style?: StyleProp<ViewStyle> }) {
  const h = Math.round((width * 2) / 3);
  return (
    <View style={[{ width, height: h, borderRadius: 3, overflow: 'hidden' }, style]}>
      <Svg width={width} height={h} viewBox="0 0 30 20">
        <Rect x="0" y="0" width="30" height="6.67" fill="#CE1126" />
        <Rect x="0" y="6.67" width="30" height="6.67" fill="#FCD116" />
        <Rect x="0" y="13.33" width="30" height="6.67" fill="#006B3F" />
        <Path d="M15 6.9l0.95 2.9h3.05l-2.47 1.8 0.94 2.9-2.47-1.8-2.47 1.8 0.94-2.9-2.47-1.8h3.05z" fill="#000" />
      </Svg>
    </View>
  );
}

/** Five stars filled up to `rating` (rounded). */
export function Stars({ rating, size = 14, color = colors.star }: { rating: number; size?: number; color?: string }) {
  const full = Math.round(rating);
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} color={i <= full ? color : colors.borderStrong} fill={i <= full ? color : 'none'} strokeWidth={2} />
      ))}
    </View>
  );
}
