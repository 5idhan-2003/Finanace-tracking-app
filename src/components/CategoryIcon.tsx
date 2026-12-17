import React from 'react';
import {
  Activity,
  Banknote,
  Bus,
  CircleEllipsis,
  Code2,
  Coffee,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  Tag,
  Utensils,
} from 'lucide-react-native';

interface Props {
  category: string;
  color: string;
  size?: number;
}

export function CategoryIcon({ category, color, size = 17 }: Props) {
  const props = { color, size, strokeWidth: 1.8 };
  switch (category) {
    case 'Food':
      return <Utensils {...props} />;
    case 'Groceries':
      return <ShoppingBag {...props} />;
    case 'Coffee':
      return <Coffee {...props} />;
    case 'Transport':
      return <Bus {...props} />;
    case 'Bills':
      return <ReceiptText {...props} />;
    case 'Shopping':
      return <Tag {...props} />;
    case 'Health':
      return <Activity {...props} />;
    case 'Salary':
      return <Banknote {...props} />;
    case 'Freelance':
      return <Code2 {...props} />;
    case 'Refund':
      return <RotateCcw {...props} />;
    default:
      return <CircleEllipsis {...props} />;
  }
}
