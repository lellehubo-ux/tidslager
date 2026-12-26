import { yearText } from '../../arkivet/maps';
import { CARD_IMAGES } from '../../content/cardImages';
import { useCatalogMap } from '../../content/useCatalogMap';
import { useDagensSequence } from '../../content/useDagens';
import { t } from '../../i18n/t';
import { pathFor } from '../../nav/routes';
import { profile } from '../../profile';
import { Colophon } from './Colophon';
import { HeroSlides } from './HeroSlides';
import { HomeHero } from './HomeHero';
import { DetectiveShelf, HereShelf, MineShelf, ThenNowShelf } from './ShelfCards';
import { MapCarousel } from './MapCarousel';

// Start screen of the premium look (DESIGN-V2 §3): today's story as the hero, a slideshow on to every story,
// then shelves that show what each tab holds. Every shelf appears only when the profile has its branch.
export function HomePremium() {
  const stories = useDagensSequence();
  const path = (id: string) => pathFor(profile, id);
  const fotter = profile.features.geolocation ? path('kartan-under-fotterna') : undefined;
  const thenNow = (['tidslinje', 'forsvunnet'] as const).flatMap((branch) => {
    const href = path(branch);
    return href ? [{ branch, href }] : [];
  });
  const kartboken = path('kartboken');
  const detective = path('kartdetektiven');
  const mine = path('mitt-stockholm');
  return (
    <div className="home-premium">
      <div className="home-lead">
        {stories.length > 0 ? <HeroSlides stories={stories} /> : <FallbackCover />}
        {fotter && <HereShelf fotter={fotter} pictures={path('bilder-harifran')} />}
      </div>
      {kartboken && <MapCarousel base={kartboken} />}
      <div className="home-pair">
        {thenNow.length > 0 && <ThenNowShelf cards={thenNow} />}
        {detective && <DetectiveShelf detective={detective} />}
        {mine && <MineShelf mine={mine} />}
      </div>
      <Colophon />
    </div>
  );
}

// No approved story yet: a public catalogue map as the cover, with its credit, and the plain "coming" text.
function FallbackCover() {
  const map = useCatalogMap(CARD_IMAGES.arkivet);
  if (!map) return <HomeHero content={{ kind: 'loading' }} />;
  return (
    <HomeHero content={{ kind: 'item', item: map, title: t('home.hero.fallbackTitle'), year: yearText(map),
      text: t('home.dagens.empty'), readable: false, overline: false }} />
  );
}
