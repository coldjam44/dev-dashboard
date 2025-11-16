"use client";

import { useEffect, useState } from "react";

function InfiniteScroller({
  children,
  loaderRef,
  pagination,
  onGetNextPage,
  ads,
}) {
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!loaderRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          if (
            parseInt(pagination.current_page) >= parseInt(pagination.last_page)
          )
            return;

          let nextPage;

          if (pagination.current_page == 1) {
            nextPage = 2;
          } else {
            nextPage = page + 1;
          }

          if (nextPage > 1) {
            onGetNextPage(nextPage);
          }

          setPage(nextPage); // load next page when the loader becomes visible
        }
      },
      {
        threshold: 1.0,
      }
    );

    observer.observe(loaderRef.current);

    return () => {
      observer.disconnect();
    };
  }, [loaderRef.current, ads, pagination]);

  return children;
}

export default InfiniteScroller;
