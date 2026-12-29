export interface CurrencyMeta {
  code: string;
  name: string;
  englishName: string;
  symbol: string;
  flagCode: string;
  keywords: string;
}

export const DEFAULT_CURRENCY_CODES: string[] = [
  'CNY',
  'USD',
  'GBP',
  'EUR',
  'JPY',
  'AUD',
  'CAD',
  'HKD',
  'SGD',
];

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'CNY', name: '人民币', englishName: 'Chinese Yuan', symbol: '¥', flagCode: 'CN', keywords: 'rmb renminbi zhongguo china yuan' },
  { code: 'USD', name: '美元', englishName: 'US Dollar', symbol: '$', flagCode: 'US', keywords: 'meiyuan meijin meiguo usa dollar' },
  { code: 'GBP', name: '英镑', englishName: 'British Pound', symbol: '£', flagCode: 'GB', keywords: 'yingbang yingguo uk pound sterling' },
  { code: 'EUR', name: '欧元', englishName: 'Euro', symbol: '€', flagCode: 'EU', keywords: 'ouyuan ouzhou europe euro' },
  { code: 'JPY', name: '日元', englishName: 'Japanese Yen', symbol: '¥', flagCode: 'JP', keywords: 'riyuan riben japan yen' },
  { code: 'AUD', name: '澳大利亚元', englishName: 'Australian Dollar', symbol: '$A.', flagCode: 'AU', keywords: 'aoyuan aodaliya australia aud' },
  { code: 'CAD', name: '加元', englishName: 'Canadian Dollar', symbol: 'Can.$', flagCode: 'CA', keywords: 'jiayuan jianada canada cad' },
  { code: 'HKD', name: '港币', englishName: 'Hong Kong Dollar', symbol: 'HK$', flagCode: 'HK', keywords: 'gangbi xianggang hongkong hkd' },
  { code: 'SGD', name: '新加坡元', englishName: 'Singapore Dollar', symbol: 'S.$', flagCode: 'SG', keywords: 'xinbi xinjiapo singapore sgd' },
  { code: 'TWD', name: '新台币', englishName: 'New Taiwan Dollar', symbol: 'NT$', flagCode: 'TW', keywords: 'taibi taiwan twd' },
  { code: 'KRW', name: '韩元', englishName: 'South Korean Won', symbol: '₩', flagCode: 'KR', keywords: 'hanyuan hanguo korea won krw' },
  { code: 'CHF', name: '瑞士法郎', englishName: 'Swiss Franc', symbol: 'CHF', flagCode: 'CH', keywords: 'ruishi falang switzerland franc chf' },
  { code: 'NZD', name: '新西兰元', englishName: 'New Zealand Dollar', symbol: 'NZ$', flagCode: 'NZ', keywords: 'xinxilan newzealand nzd' },
  { code: 'MOP', name: '澳门元', englishName: 'Macanese Pataca', symbol: 'MOP$', flagCode: 'MO', keywords: 'aomen macau pataca mop' },
  { code: 'THB', name: '泰铢', englishName: 'Thai Baht', symbol: '฿', flagCode: 'TH', keywords: 'taizhu taiguo thailand baht thb' },
  { code: 'MYR', name: '马来西亚林吉特', englishName: 'Malaysian Ringgit', symbol: 'RM', flagCode: 'MY', keywords: 'mabi malaixiya linjite malaysia ringgit myr' },
  { code: 'IDR', name: '印尼盾', englishName: 'Indonesian Rupiah', symbol: 'Rp', flagCode: 'ID', keywords: 'yinnidun yindunixiya indonesia rupiah idr' },
  { code: 'PHP', name: '菲律宾比索', englishName: 'Philippine Peso', symbol: '₱', flagCode: 'PH', keywords: 'feilvbin bisuo philippines peso php' },
  { code: 'VND', name: '越南盾', englishName: 'Vietnamese Dong', symbol: '₫', flagCode: 'VN', keywords: 'yuenandun yuenan vietnam dong vnd' },
  { code: 'INR', name: '印度卢比', englishName: 'Indian Rupee', symbol: '₹', flagCode: 'IN', keywords: 'yindu lubi india rupee inr' },
  { code: 'AED', name: '阿联酋迪拉姆', englishName: 'UAE Dirham', symbol: 'د.إ', flagCode: 'AE', keywords: 'alianqiu dilamu dubai uae dirham aed' },
  { code: 'SAR', name: '沙特里亚尔', englishName: 'Saudi Riyal', symbol: '﷼', flagCode: 'SA', keywords: 'shate liyaer saudi riyal sar' },
  { code: 'RUB', name: '俄罗斯卢布', englishName: 'Russian Ruble', symbol: '₽', flagCode: 'RU', keywords: 'eluosi lubu russia ruble rub' },
  { code: 'TRY', name: '土耳其里拉', englishName: 'Turkish Lira', symbol: '₺', flagCode: 'TR', keywords: 'tuerqi lila turkey lira try' },
  { code: 'BRL', name: '巴西雷亚尔', englishName: 'Brazilian Real', symbol: 'R$', flagCode: 'BR', keywords: 'baxi leiyaer brazil real brl' },
  { code: 'MXN', name: '墨西哥比索', englishName: 'Mexican Peso', symbol: 'Mex$', flagCode: 'MX', keywords: 'moxige bisuo mexico peso mxn' },
  { code: 'SEK', name: '瑞典克朗', englishName: 'Swedish Krona', symbol: 'kr', flagCode: 'SE', keywords: 'ruidian kelang sweden krona sek' },
  { code: 'NOK', name: '挪威克朗', englishName: 'Norwegian Krone', symbol: 'kr', flagCode: 'NO', keywords: 'nuowei kelang norway krone nok' },
  { code: 'DKK', name: '丹麦克朗', englishName: 'Danish Krone', symbol: 'kr', flagCode: 'DK', keywords: 'danmai kelang denmark krone dkk' },
  { code: 'PLN', name: '波兰兹罗提', englishName: 'Polish Zloty', symbol: 'zł', flagCode: 'PL', keywords: 'bolan ziluoti poland zloty pln' },
  { code: 'CZK', name: '捷克克朗', englishName: 'Czech Koruna', symbol: 'Kč', flagCode: 'CZ', keywords: 'jieke kelang czech koruna czk' },
  { code: 'HUF', name: '匈牙利福林', englishName: 'Hungarian Forint', symbol: 'Ft', flagCode: 'HU', keywords: 'xiongyali fulin hungary forint huf' },
  { code: 'ZAR', name: '南非兰特', englishName: 'South African Rand', symbol: 'R', flagCode: 'ZA', keywords: 'nanfei lante southafrica rand zar' },
  { code: 'ILS', name: '以色列新谢克尔', englishName: 'Israeli New Shekel', symbol: '₪', flagCode: 'IL', keywords: 'yiselie xiekeer israel shekel ils' },
  { code: 'CLP', name: '智利比索', englishName: 'Chilean Peso', symbol: 'CLP$', flagCode: 'CL', keywords: 'zhili bisuo chile peso clp' },
  { code: 'COP', name: '哥伦比亚比索', englishName: 'Colombian Peso', symbol: 'COL$', flagCode: 'CO', keywords: 'gelunbiya bisuo colombia peso cop' },
];

export const CURRENCY_MAP: Record<string, CurrencyMeta> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c])
);

export const SUPPORTED_CURRENCY_CODES: string[] = CURRENCIES.map((c) => c.code);
