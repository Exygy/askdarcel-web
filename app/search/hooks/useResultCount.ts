import { useEffect, useState } from "react";
import { useSearchContext } from "../context";

/** A query plus search parameters, such as filters and geo settings. */
export type ResultCountParams = { query: string } & Record<string, unknown>;

/** Pass null to skip the request. */
export function useResultCount(params: ResultCountParams | null) {
  const { provider } = useSearchContext();
  const [count, setCount] = useState<number | null>(null);
  const key = params ? JSON.stringify(params) : null;

  useEffect(() => {
    if (!params) {
      setCount(null);
      return undefined;
    }
    let isCurrent = true;
    provider
      .getLiteClient()
      .search([
        {
          indexName: provider.getIndexName(),
          params: { ...params, hitsPerPage: 0, page: 0 },
        },
      ])
      .then((response: { results: { nbHits: number }[] }) => {
        if (isCurrent) setCount(response.results[0]?.nbHits ?? null);
      })
      .catch(() => {
        if (isCurrent) setCount(null);
      });
    return () => {
      isCurrent = false;
    };
    // params is compared by value through key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, key]);

  return count;
}
