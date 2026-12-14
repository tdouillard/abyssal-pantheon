// CSS classes for the boss entrance cinematic and the top phase banner, kept apart from `Cls` to keep that file short.
export const BOSS_INTRO_CLASSES = {
  /** Game root while the entrance plays: hides the DOM HUD and dock until the board fades in. */
  GameIntro: 'game--intro',
  IntroOverlay: 'boss-intro',
  IntroOverlayOn: 'boss-intro--on',
  IntroBarTop: 'boss-intro__bar--top',
  IntroBarBottom: 'boss-intro__bar--bottom',
  IntroCard: 'boss-intro__card',
  IntroName: 'boss-intro__name',
  IntroTitle: 'boss-intro__title',
  IntroWhisper: 'boss-intro__whisper',
  IntroSkip: 'boss-intro__skip',
  PhaseBanner: 'phase-banner',
  PhaseBannerOn: 'phase-banner--on',
} as const;
