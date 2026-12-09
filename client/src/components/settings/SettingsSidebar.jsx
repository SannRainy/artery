// client/src/components/settings/SettingsSidebar.jsx
import Link from 'next/link';
import {
  ShieldCheckIcon,
  Cog8ToothIcon,
  BellIcon,
  LinkIcon,
} from '@heroicons/react/24/outline';

export const SETTINGS_NAV_ITEMS = [
  {
    id: 'preferences',
    label: 'Preferensi',
    href: '/settings/preferences',
    icon: Cog8ToothIcon,
  },
  {
    id: 'safety',
    label: 'Keamanan & Password',
    href: '/settings/safety',
    icon: ShieldCheckIcon,
  },
  {
    id: 'notifications',
    label: 'Notifikasi',
    href: '/settings/notifications',
    icon: BellIcon,
  },
  {
    id: 'linked-accounts',
    label: 'Akun Terhubung',
    href: '/settings/linked-accounts',
    icon: LinkIcon,
  },
];

export default function SettingsSidebar({ active = 'preferences' }) {
  return (
    <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
      {SETTINGS_NAV_ITEMS.map((item) => {
        const isActive = active === item.id;
        return (
          <Link
            key={item.id}
            href={item.href}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-medium text-sm whitespace-nowrap transition-colors ${
              isActive
                ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
            aria-current={isActive ? 'page' : undefined}
          >
            <item.icon className="h-4 w-4 flex-shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
