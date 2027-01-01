import {
  UtensilsCrossed, Plane, Laptop, Briefcase, MoreHorizontal,
} from 'lucide-vue-next';

export const CATEGORY_META = {
  Food: { icon: UtensilsCrossed, color: '#D98E5F', bg: '#F9E9DA', chart: '#E8A87C' },
  Travel: { icon: Plane, color: '#5B7FB8', bg: '#E3EBFA', chart: '#8FA8D8' },
  Software: { icon: Laptop, color: '#7665BD', bg: '#E8E3F8', chart: '#7665BD' },
  Office: { icon: Briefcase, color: '#B98A3E', bg: '#F7ECD4', chart: '#E3C08F' },
  Other: { icon: MoreHorizontal, color: '#74748A', bg: '#ECEAF3', chart: '#B9B4CC' },
};
