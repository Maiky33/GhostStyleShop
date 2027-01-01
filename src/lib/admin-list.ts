export const ADMIN_PAGE_SIZE = 10;

export function paginate(total: number, page: number, pageSize = ADMIN_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const from = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, total);

  return {
    page: currentPage,
    pageSize,
    total,
    totalPages,
    from,
    to,
    skip: (currentPage - 1) * pageSize,
  };
}
