import {
  LayoutDashboard,
  Users,
  WalletCards,
  CircleDollarSign,
  Settings,
} from 'lucide-react';
import { type MenuConfig } from '../types';

/** Affiliate sidebar — alternate names aligned with merchant (user) menu style */
export const AFFILIATE_MENU: MenuConfig = [
  {
    title: 'Home Hub',
    icon: LayoutDashboard,
    path: '/affiliate/dashboard',
  },
  {
    title: 'Partner Desk',
    icon: Users,
    children: [
      { title: 'Merchant Partners', path: '/affiliate/merchant' },
    ],
  },
  {
    title: 'Money Flow',
    icon: WalletCards,
    children: [
      { title: 'Live Activity', path: '/affiliate/transactions' },
    ],
  },
  {
    title: 'Fund Desk',
    icon: CircleDollarSign,
    path: '/affiliate/reports/settlement',
  },
  {
    title: 'Workspace',
    icon: Settings,
    children: [
      { title: 'Profile', path: '/affiliate/profile' },
    ],
  },
];

export default AFFILIATE_MENU;
