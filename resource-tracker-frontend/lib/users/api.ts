import type {
  ManagedUser,
  UsersFilters,
  UsersPageResponse,
} from '../../types/users';

export async function getUsers(
  filters: UsersFilters = {},
): Promise<UsersPageResponse> {
  const params = new URLSearchParams();

  params.set('page', String(filters.page ?? 0));
  params.set('size', String(filters.size ?? 100));
  params.set('sort', filters.sort ?? 'username');
  params.set('direction', filters.direction ?? 'asc');

  if (filters.search?.trim()) {
    params.set('search', filters.search.trim());
  }

  const response = await fetch(`/api/users?${params.toString()}`, {
    method: 'GET',
    cache: 'no-store',
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.message || `Failed to load users (${response.status}).`,
    );
  }

  return data as UsersPageResponse;
}

export async function getAllUsers(): Promise<ManagedUser[]> {
  const firstPage = await getUsers({
    page: 0,
    size: 100,
  });

  if (firstPage.totalPages <= 1) {
    return firstPage.content;
  }

  const remainingPages = await Promise.all(
    Array.from(
      { length: firstPage.totalPages - 1 },
      (_, index) =>
        getUsers({
          page: index + 1,
          size: 100,
        }),
    ),
  );

  return [
    ...firstPage.content,
    ...remainingPages.flatMap((page: UsersPageResponse) => page.content),
  ];
}