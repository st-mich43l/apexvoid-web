import type { Locale } from '../i18n';
export type ProductVisibility = 'public' | 'unlisted' | 'private' | 'archived';
export type ProductStatus =
  'Development' | 'Preview' | 'Available' | 'Archived';
export interface ProductImage {
  src: string;
  alt: Record<Locale, string>;
  width: number;
  height: number;
}
export interface Product {
  id: string;
  slug: string;
  name: string;
  visibility: ProductVisibility;
  status?: ProductStatus;
  featured: boolean;
  order: number;
  content: Record<
    Locale,
    { category: string; short: string; description: string; features: string[] }
  >;
  logo?: ProductImage;
  cover?: ProductImage;
  screenshots?: ProductImage[];
  website?: string;
  documentation?: string;
  download?: string;
  repository?: string;
  platforms?: string[];
  version?: string;
  release?: { date?: string; url?: string };
  seo?: Partial<Record<Locale, { title?: string; description?: string }>>;
}
// Only approved public information belongs in this repository. Visibility is not access control.
export const products: Product[] = [
  {
    id: 'photobooth',
    slug: 'photobooth',
    name: 'ApexVoid Photobooth',
    visibility: 'public',
    featured: true,
    order: 1,
    content: {
      en: {
        category: 'Creative software',
        short: 'Local-first photobooth software for Windows.',
        description:
          'A desktop photobooth for events: guide guests through a photo session, compose a frame, and print or export the result.',
        features: [
          'Camera capture and live preview',
          'Custom frames and photo selection',
          'Local media library',
          'Windows printing and export',
        ],
      },
      vi: {
        category: 'Phần mềm sáng tạo',
        short: 'Phần mềm photobooth ưu tiên lưu trữ tại máy cho Windows.',
        description:
          'Ứng dụng photobooth trên máy tính cho sự kiện: hướng dẫn khách chụp ảnh, ghép khung và in hoặc xuất kết quả.',
        features: [
          'Chụp ảnh và xem trước từ camera',
          'Khung ảnh tùy chỉnh và chọn ảnh',
          'Thư viện ảnh lưu tại máy',
          'In trên Windows và xuất ảnh',
        ],
      },
    },
    cover: {
      src: '/images/photobooth-frames.webp',
      alt: {
        en: 'Simulated Photobooth frame selection screen',
        vi: 'Màn hình chọn khung ảnh Photobooth với dữ liệu mô phỏng',
      },
      width: 1200,
      height: 675,
    },
    website: 'https://photobooth.apexvoid.net',
    platforms: ['Windows 10/11 x64'],
  },
];
export const visibleProducts = (items: Product[]) =>
  items
    .filter((product) => product.visibility === 'public')
    .sort((a, b) => a.order - b.order);
