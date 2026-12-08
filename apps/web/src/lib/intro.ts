export const INTRO_SEEN_KEY = 'knust-intro-seen';

export interface IntroEnv {
  reducedMotion: boolean;
  webgl: boolean;
  seen: boolean;
}

export function shouldShowIntro({ reducedMotion, webgl, seen }: IntroEnv): boolean {
  return webgl && !reducedMotion && !seen;
}
