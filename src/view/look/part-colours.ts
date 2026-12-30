// How the colours a child sorts by are drawn: the middle of all their shades, and an edge that shows on any ground.
import type { PartColour } from '../../model/colours/colours.ts';

export const PART_HUES: Record<PartColour, { ground: string; edge: string }> = {
  red: { ground: '#c91a09', edge: '#7d1006' }, orange: { ground: '#fe8a18', edge: '#a85505' }, yellow: { ground: '#f8d12f', edge: '#a07f00' },
  green: { ground: '#2f8f46', edge: '#17552a' }, blue: { ground: '#1f6fd0', edge: '#0b3d7c' }, purple: { ground: '#c25aa8', edge: '#73296a' },
  brown: { ground: '#6b3a1c', edge: '#3a1c0a' }, beige: { ground: '#e4cd9e', edge: '#96793f' }, black: { ground: '#1b2a34', edge: '#7d8b93' },
  grey: { ground: '#9aa1a5', edge: '#5a6165' }, white: { ground: '#ffffff', edge: '#8b969b' }, clear: { ground: '#d8f1f6', edge: '#4f9fb0' },
};
