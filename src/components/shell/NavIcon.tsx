import {
  LayoutGrid,
  Package,
  Truck,
  Layers,
  MessageSquare,
  ShoppingCart,
  CheckSquare,
  Phone,
  Inbox,
  TrendingUp,
  Megaphone,
  Users,
  Briefcase,
  Wallet,
  Store,
  FileBarChart2,
  Settings,
  HelpCircle,
  Bell,
  Search,
  Circle,
} from 'lucide-react';

interface NavIconProps {
  name: string;
  className?: string;
}

export function NavIcon({ name, className = 'w-[18px] h-[18px]' }: NavIconProps) {
  const props = { className, strokeWidth: 1.85, 'aria-hidden': true as const };

  switch (name) {
    case 'grid':
      return <LayoutGrid {...props} />;
    case 'box':
    case 'order':
      return <Package {...props} />;
    case 'truck':
    case 'delivery':
      return <Truck {...props} />;
    case 'layers':
    case 'stock':
      return <Layers {...props} />;
    case 'chat':
      return <MessageSquare {...props} />;
    case 'cart':
      return <ShoppingCart {...props} />;
    case 'check':
    case 'task':
      return <CheckSquare {...props} />;
    case 'phone':
      return <Phone {...props} />;
    case 'inbox':
      return <Inbox {...props} />;
    case 'chart':
      return <TrendingUp {...props} />;
    case 'megaphone':
      return <Megaphone {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
    case 'store':
      return <Store {...props} />;
    case 'report':
      return <FileBarChart2 {...props} />;
    case 'gear':
      return <Settings {...props} />;
    case 'help':
      return <HelpCircle {...props} />;
    case 'bell':
    case 'info':
      return <Bell {...props} />;
    case 'search':
      return <Search {...props} />;
    default:
      return <Circle {...props} />;
  }
}
