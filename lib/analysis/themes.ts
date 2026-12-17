export type ThemeDefinition = { name: string; keywords: string[] };

/** 분석 대상 테마 목록과 검색 키워드. 유망 테마는 이 목록 안에서만 고른다. */
export const THEME_LIST: ThemeDefinition[] = [
  { name: "AI 반도체·HBM", keywords: ["HBM", "AI 반도체", "엔비디아"] },
  { name: "반도체 소부장", keywords: ["반도체 장비", "반도체 소재", "후공정"] },
  { name: "2차전지·ESS", keywords: ["2차전지", "배터리", "ESS", "양극재"] },
  { name: "전기차·자율주행", keywords: ["전기차", "자율주행", "로보택시"] },
  { name: "로봇·피지컬 AI", keywords: ["휴머노이드", "로봇", "피지컬 AI"] },
  { name: "AI 소프트웨어·데이터센터", keywords: ["생성형 AI", "AI 데이터센터", "AI 에이전트"] },
  { name: "전력기기·전력망", keywords: ["변압기", "전력망", "전력기기"] },
  { name: "원전·SMR", keywords: ["원전", "SMR", "소형모듈원자로"] },
  { name: "신재생에너지·수소", keywords: ["태양광", "풍력", "수소"] },
  { name: "방산", keywords: ["방산", "방위산업", "무기 수출"] },
  { name: "조선", keywords: ["조선", "LNG선", "함정 MRO"] },
  { name: "우주항공", keywords: ["우주", "위성", "발사체"] },
  { name: "바이오·제약", keywords: ["신약", "임상", "FDA 승인", "바이오시밀러"] },
  { name: "비만치료제", keywords: ["비만치료제", "GLP-1"] },
  { name: "사이버보안", keywords: ["해킹", "개인정보 유출", "랜섬웨어", "정보보안"] },
  { name: "양자컴퓨터", keywords: ["양자컴퓨터", "양자암호"] },
  { name: "K-콘텐츠·엔터", keywords: ["K팝", "엔터테인먼트", "콘서트", "OTT"] },
  { name: "게임", keywords: ["게임 신작", "게임업계"] },
  { name: "K-뷰티", keywords: ["화장품 수출", "K뷰티"] },
  { name: "금융·밸류업", keywords: ["밸류업", "자사주 소각", "배당 확대"] },
];
