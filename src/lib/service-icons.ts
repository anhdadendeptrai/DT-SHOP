import {
  Globe,
  Smartphone,
  BrainCircuit,
  Trophy,
  Code2,
  Sparkles,
  ShieldCheck,
  Zap,
  Target,
  Eye,
  Heart,
  Award,
  type LucideIcon,
} from 'lucide-react'
import type { AboutIconKey, ServiceIconKey } from '@/types'

const SERVICE_ICON_MAP: Record<ServiceIconKey, LucideIcon> = {
  globe: Globe,
  smartphone: Smartphone,
  brain: BrainCircuit,
  trophy: Trophy,
  code: Code2,
  sparkles: Sparkles,
  shield: ShieldCheck,
  zap: Zap,
}

const ABOUT_ICON_MAP: Record<AboutIconKey, LucideIcon> = {
  target: Target,
  eye: Eye,
  heart: Heart,
  award: Award,
  shield: ShieldCheck,
  sparkles: Sparkles,
  zap: Zap,
  code: Code2,
}

export function getServiceIcon(icon?: ServiceIconKey | string): LucideIcon {
  if (icon && icon in SERVICE_ICON_MAP) {
    return SERVICE_ICON_MAP[icon as ServiceIconKey]
  }
  return Globe
}

export function getAboutIcon(icon?: AboutIconKey | string): LucideIcon {
  if (icon && icon in ABOUT_ICON_MAP) {
    return ABOUT_ICON_MAP[icon as AboutIconKey]
  }
  return Target
}
