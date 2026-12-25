import { useEffect } from 'react';

export const SITE_NAME = 'Knust Labs';

/** Sets `document.title` to "<page> | Knust Labs" and restores the previous title on unmount. */
export function useDocumentTitle(page: string, withSite = true) {
  useEffect(() => {
    const previous = document.title;
    document.title = withSite ? `${page} | ${SITE_NAME}` : page;
    return () => {
      document.title = previous;
    };
  }, [page, withSite]);
}
