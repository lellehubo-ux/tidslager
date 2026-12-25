import { yearText } from '../../arkivet/maps';
import { CARD_IMAGES } from '../../content/cardImages';
import { useCatalogMap } from '../../content/useCatalogMap';
import { useDagensItem, useDagensStory } from '../../content/useDagens';
import { t } from '../../i18n/t';
import { pathFor } from '../../nav/routes';
import { profile } from '../../profile';
import type { DailyStory } from '../../types';
import { Colophon } from './Colophon';
import { HomeHero } from './HomeHero';
import { DetectiveShelf, HereShelf, MineShelf, TonaShelf } from './ShelfCards';
import { MapCarousel } from './MapCarousel';
import { StoryPaper } from './StoryPaper';

// Start screen of the premium look (DESIGN-V2 §3): today's story as the hero, then shelves that show what each
// tab holds. Every shelf appears only when the profile has its branch.
export function HomePremium() {
  const story = useDagensStory();
  const path = (id: string) => pathFor(profile, id);
  const fotter = profile.features.geolocation ? path('kartan-under-fotterna') : undefined;
  const tona = path('tona');
  const kartboken = path('kartboken');
  const detective = path('kartdetektiven');
  const mine = path('mitt-stockholm');
  return (
    <div className="home-premium">
      <div className="home-lead">
        {story ? <StoryCover story={story} /> : <FallbackCover />}
        {fotter && <HereShelf fotter={fotter} pictures={path('bilder-harifran')} />}
      </div>
      {kartboken && <MapCarousel base={kartboken} />}
      <div className="home-pair">
        {tona && <TonaShelf tona={tona} />}
        {detective && <DetectiveShelf detective={detective} />}
      </div>
      {mine && <MineShelf mine={mine} />}
      <Colophon />
    </div>
  );
}

function StoryCover({ story }: { story: DailyStory }) {
  const { state, retry } = useDagensItem(story);
  // One HomeHero in the same place in every state, so the app bar keeps observing the same hero.
  if (state.status !== 'ready') {
    return (
      <div className="home-story">
        <HomeHero content={state.status === 'loading' ? { kind: 'loading' } : { kind: 'error', retry }} />
      </div>
    );
  }
  const item = state.data;
  const year = item.year.label !== '-' ? item.year.label : item.madeAt;
  return (
    <div className="home-story">
      <HomeHero content={{ kind: 'item', item, title: item.title, year, readable: true }} />
      <StoryPaper story={story} item={item} />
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
