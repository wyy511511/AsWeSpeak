export const audienceLanguages = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: '简体中文' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'pt', label: 'Português' },
  { code: 'hi', label: 'हिन्दी' },
]

export function initialLanguage() {
  const language = navigator.language.toLowerCase().split('-')[0]
  return audienceLanguages.some((item) => item.code === language) ? language : 'en'
}
