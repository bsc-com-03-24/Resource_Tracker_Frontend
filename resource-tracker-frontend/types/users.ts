export interface ManagedUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
  department: {
    id: number;
    name: string;
  } | null;
  teamIds: number[];
  teamNames: string[];
  active: boolean;
  passwordSet: boolean;
}

export interface UsersPageResponse {
  content: ManagedUser[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface UsersFilters {
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
  direction?: 'asc' | 'desc';
}