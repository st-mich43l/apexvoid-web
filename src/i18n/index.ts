export type Locale = 'en' | 'vi';
export type Page = 'home' | 'products' | 'about' | 'contact' | 'notFound';
export const locales: Locale[] = ['en', 'vi'];
export function localePath(locale: Locale, path = '/'): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return locale === 'vi' ? `/vi${normalized}` : normalized;
}
export function currentLocale(path: string): Locale {
  return path === '/vi' || path.startsWith('/vi/') ? 'vi' : 'en';
}
export function switchLocale(path: string, locale: Locale): string {
  if (
    path === '/404.html' ||
    path === '/vi/404/' ||
    path === '/vi/404/index.html'
  )
    return locale === 'vi' ? '/vi/404/' : '/404.html';
  const withoutLocale = path.replace(/^\/vi(?=\/|$)/, '') || '/';
  return localePath(locale, withoutLocale);
}
interface Dictionary {
  nav: {
    home: string;
    products: string;
    about: string;
    contact: string;
    updates: string;
    language: string;
    skip: string;
    menu: string;
    homeLabel: string;
    explore: string;
    connect: string;
  };
  theme: { label: string; light: string; dark: string; system: string };
  metadata: Record<Page, { title: string; description: string }>;
  hero: {
    kicker: string;
    label: string;
    headline: string;
    second: string;
    description: string;
    primary: string;
    secondary: string;
    scroll: string;
  };
  ecosystem: {
    eyebrow: string;
    line1: string;
    line2: string;
    description: string;
    all: string;
    ourProducts: string;
    explore: string;
  };
  approach: {
    eyebrow: string;
    line1: string;
    line2: string;
    description: string;
    link: string;
    principles: { title: string; text: string }[];
  };
  statement: {
    eyebrow: string;
    first: string;
    second: string;
    third: string;
    link: string;
  };
  cta: {
    eyebrow: string;
    first: string;
    second: string;
    text: string;
    primary: string;
    secondary: string;
  };
  about: {
    eyebrow: string;
    first: string;
    second: string;
    intro: string;
    vision: string;
    visionFirst: string;
    visionSecond: string;
    paragraph1: string;
    paragraph2: string;
    valuesLabel: string;
    values: { title: string; text: string }[];
  };
  productsPage: { first: string; second: string; intro: string };
  contact: {
    eyebrow: string;
    first: string;
    second: string;
    intro: string;
    unavailable: string;
  };
  error: {
    eyebrow: string;
    first: string;
    second: string;
    text: string;
    back: string;
  };
  footer: { description: string; tagline: string; note: string };
  product: {
    details: string;
    website: string;
    features: string;
    platform: string;
    official: string;
    back: string;
    documentation: string;
    download: string;
    repository: string;
    screenshots: string;
    status: Record<
      'Development' | 'Preview' | 'Available' | 'Archived',
      string
    >;
  };
}
export const dictionaries: Record<Locale, Dictionary> = {
  en: {
    nav: {
      home: 'Home',
      products: 'Products',
      about: 'About',
      contact: 'Contact',
      updates: 'Updates',
      language: 'Language',
      skip: 'Skip to content',
      menu: 'Menu',
      homeLabel: 'ApexVoid home',
      explore: 'Explore',
      connect: 'Connect',
    },
    theme: {
      label: 'Color theme',
      light: 'Cosmic Dawn, light theme',
      dark: 'Cosmic Void, dark theme',
      system: 'Follow system theme',
    },
    metadata: {
      home: {
        title: 'Home',
        description:
          'ApexVoid builds purposeful software, creative applications, and automation systems.',
      },
      products: {
        title: 'Products',
        description:
          'Discover ApexVoid Photobooth and the ApexVoid product ecosystem.',
      },
      about: {
        title: 'About',
        description:
          'Discover the vision, values, and engineering philosophy behind ApexVoid.',
      },
      contact: {
        title: 'Contact',
        description:
          'Connect with ApexVoid and explore the technology behind the brand.',
      },
      notFound: {
        title: 'Page not found',
        description: 'The page you are looking for could not be found.',
      },
    },
    hero: {
      kicker: 'Independent by design',
      label: 'BUILT FOR WHAT’S NEXT',
      headline: 'Beyond Boundaries.',
      second: 'Into the Void.',
      description:
        'Independent technology, engineered with purpose. Building software, creative applications, and automation that turn ideas into meaningful experiences.',
      primary: 'Explore products',
      secondary: 'Discover ApexVoid',
      scroll: 'SCROLL TO EXPLORE ↓',
    },
    ecosystem: {
      eyebrow: 'The ecosystem',
      line1: 'Ideas with',
      line2: 'room to grow.',
      description:
        'Different disciplines. One shared ambition: make technology more purposeful, useful, and human.',
      all: 'All products',
      ourProducts: 'Our products',
      explore: 'EXPLORE THE ECOSYSTEM ↓',
    },
    approach: {
      eyebrow: 'Our approach',
      line1: 'Built with',
      line2: 'intention.',
      description:
        'We believe the best technology starts with a reason and earns its place in the real world.',
      link: 'The ApexVoid philosophy',
      principles: [
        {
          title: 'Engineered with purpose',
          text: 'Every decision starts with a problem worth solving.',
        },
        {
          title: 'Designed for real-world use',
          text: 'Thoughtful experiences shaped around practical needs.',
        },
        {
          title: 'Reliability by design',
          text: 'Careful foundations for software people can depend on.',
        },
        {
          title: 'Continuous innovation',
          text: 'Curiosity and iteration keep good ideas moving forward.',
        },
      ],
    },
    statement: {
      eyebrow: 'This is ApexVoid',
      first: 'Independent thinking.',
      second: 'Purposeful engineering.',
      third: 'Possibility without a ceiling.',
      link: 'Get to know us',
    },
    cta: {
      eyebrow: 'The next chapter',
      first: 'Good ideas deserve',
      second: 'to go further.',
      text: 'Explore the ecosystem or get to know the thinking behind it.',
      primary: 'Explore products',
      secondary: 'Get in touch',
    },
    about: {
      eyebrow: 'About ApexVoid',
      first: 'Independent',
      second: 'by design.',
      intro:
        'ApexVoid is an independent technology brand exploring what software can be when purpose and imagination work together.',
      vision: 'Our vision',
      visionFirst: 'Build beyond',
      visionSecond: 'the expected.',
      paragraph1:
        'We create software products, automation systems, and creative applications for real needs. Our approach begins with a question: how can technology make an idea more useful, expressive, or accessible?',
      paragraph2:
        'From first concept to ongoing improvement, we value considered design, dependable engineering, and the freedom to explore new possibilities.',
      valuesLabel: 'What guides us',
      values: [
        {
          title: 'Purpose',
          text: 'Build with a clear reason and focus on what matters.',
        },
        {
          title: 'Craft',
          text: 'Care about the details, from foundations to experience.',
        },
        {
          title: 'Independence',
          text: 'Think openly and make deliberate choices.',
        },
        {
          title: 'Progress',
          text: 'Keep learning, refining, and moving forward.',
        },
      ],
    },
    productsPage: {
      first: 'Ideas made',
      second: 'useful.',
      intro:
        'A collection of independent products, connected by a belief that technology should have a clear purpose.',
    },
    contact: {
      eyebrow: 'Contact',
      first: 'Let’s make',
      second: 'something matter.',
      intro:
        'Interested in the ideas behind ApexVoid? Explore the ecosystem and learn more about our approach.',
      unavailable:
        'Public contact channels will be shared here when available.',
    },
    error: {
      eyebrow: '404 / Signal lost',
      first: 'Off the',
      second: 'map.',
      text: 'This page couldn’t be found. Let’s get you back to familiar space.',
      back: 'Return home',
    },
    footer: {
      description: 'Independent technology, engineered with purpose.',
      tagline: 'Beyond boundaries. Into the void.',
      note: 'Ideas move further when purpose leads.',
    },
    product: {
      details: 'Discover product',
      website: 'Official website',
      features: 'What it does',
      platform: 'Platform',
      official: 'Visit the official website',
      back: 'All products',
      documentation: 'Documentation',
      download: 'Download',
      repository: 'Source code',
      screenshots: 'Screenshots',
      status: {
        Development: 'In development',
        Preview: 'Preview',
        Available: 'Available',
        Archived: 'Archived',
      },
    },
  },
  vi: {
    nav: {
      home: 'Trang chủ',
      products: 'Sản phẩm',
      about: 'Giới thiệu',
      contact: 'Liên hệ',
      updates: 'Tin mới',
      language: 'Ngôn ngữ',
      skip: 'Chuyển đến nội dung',
      menu: 'Menu',
      homeLabel: 'Trang chủ ApexVoid',
      explore: 'Khám phá',
      connect: 'Kết nối',
    },
    theme: {
      label: 'Giao diện màu',
      light: 'Cosmic Dawn, giao diện sáng',
      dark: 'Cosmic Void, giao diện tối',
      system: 'Theo giao diện thiết bị',
    },
    metadata: {
      home: {
        title: 'Trang chủ',
        description:
          'ApexVoid phát triển phần mềm, ứng dụng sáng tạo và hệ thống tự động hóa có mục đích.',
      },
      products: {
        title: 'Sản phẩm',
        description:
          'Khám phá ApexVoid Photobooth và hệ sinh thái sản phẩm ApexVoid.',
      },
      about: {
        title: 'Giới thiệu',
        description:
          'Tìm hiểu tầm nhìn, giá trị và triết lý kỹ thuật của ApexVoid.',
      },
      contact: {
        title: 'Liên hệ',
        description:
          'Kết nối với ApexVoid và tìm hiểu công nghệ đằng sau thương hiệu.',
      },
      notFound: {
        title: 'Không tìm thấy trang',
        description: 'Không tìm thấy trang bạn đang tìm kiếm.',
      },
    },
    hero: {
      kicker: 'Độc lập trong tư duy',
      label: 'HƯỚNG ĐẾN TƯƠNG LAI',
      headline: 'Vượt mọi giới hạn.',
      second: 'Bước vào khoảng không.',
      description:
        'Công nghệ độc lập, được xây dựng có mục đích. Chúng tôi phát triển phần mềm, ứng dụng sáng tạo và hệ thống tự động hóa để biến ý tưởng thành trải nghiệm ý nghĩa.',
      primary: 'Khám phá sản phẩm',
      secondary: 'Tìm hiểu ApexVoid',
      scroll: 'CUỘN ĐỂ KHÁM PHÁ ↓',
    },
    ecosystem: {
      eyebrow: 'Hệ sinh thái',
      line1: 'Ý tưởng luôn',
      line2: 'có chỗ để phát triển.',
      description:
        'Nhiều lĩnh vực, chung một mục tiêu: tạo ra công nghệ hữu ích, có mục đích và gần gũi hơn.',
      all: 'Tất cả sản phẩm',
      ourProducts: 'Sản phẩm',
      explore: 'KHÁM PHÁ HỆ SINH THÁI ↓',
    },
    approach: {
      eyebrow: 'Cách tiếp cận',
      line1: 'Xây dựng bằng',
      line2: 'sự chủ đích.',
      description:
        'Chúng tôi tin rằng công nghệ tốt bắt đầu từ một mục đích rõ ràng và mang lại giá trị trong thực tế.',
      link: 'Triết lý của ApexVoid',
      principles: [
        {
          title: 'Kỹ thuật có mục đích',
          text: 'Mỗi quyết định bắt đầu từ một vấn đề đáng giải quyết.',
        },
        {
          title: 'Thiết kế cho thực tế',
          text: 'Trải nghiệm được cân nhắc dựa trên nhu cầu thiết thực.',
        },
        {
          title: 'Tin cậy từ nền tảng',
          text: 'Nền tảng vững chắc cho phần mềm có thể tin dùng.',
        },
        {
          title: 'Không ngừng đổi mới',
          text: 'Sự tò mò và cải tiến liên tục giúp ý tưởng tiến xa hơn.',
        },
      ],
    },
    statement: {
      eyebrow: 'Đây là ApexVoid',
      first: 'Tư duy độc lập.',
      second: 'Kỹ thuật có mục đích.',
      third: 'Không ngừng mở rộng khả năng.',
      link: 'Tìm hiểu thêm',
    },
    cta: {
      eyebrow: 'Chặng đường tiếp theo',
      first: 'Ý tưởng hay xứng đáng',
      second: 'được tiến xa hơn.',
      text: 'Khám phá hệ sinh thái hoặc tìm hiểu cách chúng tôi xây dựng sản phẩm.',
      primary: 'Khám phá sản phẩm',
      secondary: 'Liên hệ',
    },
    about: {
      eyebrow: 'Về ApexVoid',
      first: 'Độc lập',
      second: 'từ tư duy.',
      intro:
        'ApexVoid là thương hiệu công nghệ độc lập, khám phá những khả năng mới khi mục đích và trí tưởng tượng cùng song hành.',
      vision: 'Tầm nhìn',
      visionFirst: 'Vượt qua',
      visionSecond: 'những giới hạn.',
      paragraph1:
        'Chúng tôi xây dựng phần mềm, hệ thống tự động hóa và ứng dụng sáng tạo cho những nhu cầu thực tế. Chúng tôi luôn đặt câu hỏi: công nghệ có thể giúp một ý tưởng trở nên hữu ích, giàu tính biểu đạt hoặc dễ tiếp cận hơn như thế nào?',
      paragraph2:
        'Từ ý tưởng ban đầu đến quá trình cải tiến, chúng tôi coi trọng thiết kế thấu đáo, kỹ thuật đáng tin cậy và sự tự do khám phá những khả năng mới.',
      valuesLabel: 'Điều dẫn lối',
      values: [
        {
          title: 'Mục đích',
          text: 'Xây dựng với lý do rõ ràng và tập trung vào điều quan trọng.',
        },
        {
          title: 'Chất lượng',
          text: 'Chú trọng từng chi tiết, từ nền tảng đến trải nghiệm.',
        },
        {
          title: 'Độc lập',
          text: 'Tư duy cởi mở và đưa ra lựa chọn có cân nhắc.',
        },
        {
          title: 'Tiến bộ',
          text: 'Không ngừng học hỏi, hoàn thiện và tiến về phía trước.',
        },
      ],
    },
    productsPage: {
      first: 'Biến ý tưởng',
      second: 'thành giá trị.',
      intro:
        'Các sản phẩm độc lập được kết nối bởi niềm tin rằng công nghệ cần có mục đích rõ ràng.',
    },
    contact: {
      eyebrow: 'Liên hệ',
      first: 'Cùng tạo nên',
      second: 'điều ý nghĩa.',
      intro:
        'Bạn quan tâm đến những ý tưởng của ApexVoid? Hãy khám phá hệ sinh thái và cách chúng tôi xây dựng sản phẩm.',
      unavailable:
        'Các kênh liên hệ công khai sẽ được cập nhật tại đây khi sẵn sàng.',
    },
    error: {
      eyebrow: '404 / Mất tín hiệu',
      first: 'Lạc khỏi',
      second: 'bản đồ.',
      text: 'Không tìm thấy trang này. Hãy trở về nơi quen thuộc.',
      back: 'Về trang chủ',
    },
    footer: {
      description: 'Công nghệ độc lập, được xây dựng có mục đích.',
      tagline: 'Vượt mọi giới hạn. Bước vào khoảng không.',
      note: 'Ý tưởng tiến xa hơn khi có mục đích dẫn đường.',
    },
    product: {
      details: 'Khám phá sản phẩm',
      website: 'Trang web chính thức',
      features: 'Tính năng',
      platform: 'Nền tảng',
      official: 'Truy cập trang web chính thức',
      back: 'Tất cả sản phẩm',
      documentation: 'Tài liệu',
      download: 'Tải xuống',
      repository: 'Mã nguồn',
      screenshots: 'Ảnh chụp màn hình',
      status: {
        Development: 'Đang phát triển',
        Preview: 'Dùng thử',
        Available: 'Đã phát hành',
        Archived: 'Đã lưu trữ',
      },
    },
  },
};
