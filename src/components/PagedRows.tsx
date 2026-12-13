import { LoadState } from '../data/LoadState';
import { useJson } from '../data/useJson';
import { MapRow } from '../screens/arkivet/MapRow';
import type { PagedList } from '../types';

// Shows up to `limit` rows from the first file, then hands what is left of the limit to the next file, so a long
// list split into pages fetches the next page only when the rows reach it. `dir` is the folder of the page files;
// when only the first file is known, the rest come from its `pages`.
export function PagedRows({ dir, files, limit, base }: { dir: string; files: string[]; limit: number; base: string }) {
  const { state, retry } = useJson<PagedList>(`${dir}/${files[0]}`);
  return (
    <LoadState state={state} retry={retry}>
      {(list) => {
        const rest = files.length > 1 ? files.slice(1) : (list.pages ?? []);
        return (
          <>
            <ul className="map-list">
              {list.items.slice(0, limit).map((item) => (
                <MapRow key={item.id} item={item} base={base} showType />
              ))}
            </ul>
            {limit > list.items.length && rest.length > 0 && (
              <PagedRows dir={dir} files={rest} limit={limit - list.items.length} base={base} />
            )}
          </>
        );
      }}
    </LoadState>
  );
}
