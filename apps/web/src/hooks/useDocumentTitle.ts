import { useEffect } from 'react';

export const SITE_NAME = 'Knust Labs';

/** Sets `document.title` to "<page> | Knust Labs" and restores the previous title on unmount. */
export function useDocumentTitle(page: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${page} | ${SITE_NAME}`;
    return () => {
      document.title = previous;
    };
  }, [page]);
}
