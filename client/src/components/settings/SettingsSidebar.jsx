// client/src/components/settings/SettingsSidebar.jsx
import Link from 'next/link';
import {
  UserCircleIcon,
  ShieldCheckIcon,
  Cog8ToothIcon,
  BellIcon,
  LinkIcon,
} from '@heroicons/react/24/outline';

export default function SettingsSidebar({ active = 'profile' }) {
  const navItems = [
    {
      id: 'profile',
      label: 'Profil Saya',
      href: '/settings/profile',
      icon: UserCircleIcon,
    },
    {
      id: 'safety',
      label: 'Keamanan & Password',
      href: '/settings/safety',
      icon: ShieldCheckIcon,
    },
    {
      id: 'preferences',
      label: 'Preferensi',
      href: '/settings/preferences',
      icon: Cog8ToothIcon,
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

  return (
    <nav className="flex flex-col space-y-1">
      {navItems.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-sm transition-colors duration-150 ${
            active === item.id
              ? 'bg-primary/10 text-primary dark:bg-primary/20'
              : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
          }`}
          aria-current={active === item.id ? 'page' : undefined}
        >
          <item.icon className="h-5 w-5 flex-shrink-0" />
          <span className="truncate">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
