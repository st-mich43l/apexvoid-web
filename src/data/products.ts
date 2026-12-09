export type ProductStatus =
  'Development' | 'Preview' | 'Available' | 'Archived';
export interface ProductImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}
export interface Product {
  name: string;
  category: string;
  description: string;
  visible: boolean;
  status?: ProductStatus;
  logo?: ProductImage;
  screenshot?: ProductImage;
  website?: string;
  documentation?: string;
  download?: string;
}
export const products: Product[] = [
  {
    name: 'ApexVoid Studio',
    category: 'Creative software',
    description:
      'Photobooth and creative software for turning moments into experiences.',
    visible: true,
  },
  {
    name: 'ApexVoid Trading',
    category: 'Trading technology',
    description:
      'Technology and automation built for thoughtful trading workflows.',
    visible: true,
  },
  {
    name: 'ApexVoid Ledger',
    category: 'Personal finance',
    description:
      'Tools for a clearer view of personal finance and financial management.',
    visible: true,
  },
];
export const visibleProducts = (items: Product[]) =>
  items.filter((product) => product.visible);
