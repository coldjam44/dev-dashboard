"use client";

import classes from "./Pagination.module.css";

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  loading = false
}) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Generate page numbers to show
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show pages with ellipsis logic
      if (currentPage <= 3) {
        // Near the start
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        // Near the end
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        // In the middle
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }

    return pages;
  };

  const handlePageClick = (page) => {
    if (page === '...' || page === currentPage || loading) return;
    onPageChange(page);
  };

  const handlePrevClick = () => {
    if (currentPage > 1 && !loading) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNextClick = () => {
    if (currentPage < totalPages && !loading) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <div className={classes.pagination}>
      <div className={classes.info}>
        <span className={classes.itemsInfo}>
          Showing {startItem}-{endItem} of {totalItems} auctions
        </span>
      </div>

      <div className={classes.controls}>
        <button
          className={`${classes.pageButton} ${classes.navButton}`}
          onClick={handlePrevClick}
          disabled={currentPage <= 1 || loading}
          aria-label="Previous page"
        >
          ‹ Previous
        </button>

        <div className={classes.pageNumbers}>
          {getPageNumbers().map((page, index) => (
            <button
              key={index}
              className={`${classes.pageButton} ${
                page === currentPage ? classes.active : ''
              } ${page === '...' ? classes.ellipsis : ''}`}
              onClick={() => handlePageClick(page)}
              disabled={page === '...' || loading}
              aria-label={page === '...' ? 'More pages' : `Page ${page}`}
              aria-current={page === currentPage ? 'page' : undefined}
            >
              {page}
            </button>
          ))}
        </div>

        <button
          className={`${classes.pageButton} ${classes.navButton}`}
          onClick={handleNextClick}
          disabled={currentPage >= totalPages || loading}
          aria-label="Next page"
        >
          Next ›
        </button>
      </div>
    </div>
  );
}