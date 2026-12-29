import { VirtualTour } from '@/types/tour';

export const MOCK_TOUR: VirtualTour = {
  id: 'demo',
  title: 'سوئیت ساحلی با ویو ابدی دریا',
  subtitle: 'پلان باز با نورگیری مستقیم و تراس رو به افق',
  neighborhood: 'ساحلی نور · منطقه ویلایی',
  area: 168,
  rooms: 2,
  floor: 'طبقه ۳ از ۴',
  priceText: '۱۸٫۵ میلیارد تومان',
  agentName: 'سامان راد',
  agentRole: 'مشاور ارشد املاک لوکس و ساحلی',
  agentPhone: '۰۹۱۲۳۴۵۶۷۸۹',
  scenes: [
    {
      id: 'living-room',
      title: 'سالن پذیرایی و نشیمن',
      subtitle: 'سقف چوبی قوسی و درب‌های شیشه‌ای رو به تراس',
      panoramaUrl: '/panoramas/cayley_interior.jpg',
      floorPlanPos: { x: 32, y: 55 },
      northOffset: 0,
      hotspots: [
        {
          id: 'hs-living-to-master',
          type: 'navigation',
          label: 'ورود به اتاق مستر',
          targetSceneId: 'master-bedroom',
          yaw: 0.9,
          pitch: -0.1,
        },
        {
          id: 'hs-living-window',
          type: 'info',
          label: 'نورگیر جنوبی',
          description: 'پنجره‌های قدی دوجداره با نور مستقیم روز و چشم‌انداز باز به تراس و دریاچه.',
          yaw: -0.6,
          pitch: 0.15,
        },
      ],
    },
    {
      id: 'master-bedroom',
      title: 'اتاق خواب مستر با ویو دریا',
      subtitle: 'تراس خصوصی، فضای استراحت و کمد سرتاسری',
      panoramaUrl: '/panoramas/relax_inn_seaview_suite.jpg',
      floorPlanPos: { x: 72, y: 42 },
      northOffset: 90,
      hotspots: [
        {
          id: 'hs-master-to-living',
          type: 'navigation',
          label: 'بازگشت به پذیرایی',
          targetSceneId: 'living-room',
          yaw: -2.0,
          pitch: -0.05,
        },
        {
          id: 'hs-master-terrace',
          type: 'info',
          label: 'تراس مشرف به دریا',
          description: 'تراس عریض با درب کشویی عایق صدا و دید بدون مانع به خط افق در تمام ساعات روز.',
          yaw: 0.35,
          pitch: 0.08,
        },
      ],
    },
  ],
};

export const DEMO_TOUR_ID = MOCK_TOUR.id;
