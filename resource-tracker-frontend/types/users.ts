export interface ManagedUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  position: string | null;
  phone: string | null;
  address: string | null;
  title: string | null;
  role: 'ADMIN' | 'MEMBER' | 'TEAM_LEAD' | 'DEPARTMENT_MANAGER' | 'MANAGING_DIRECTOR';
  department: {
    id: number;
    name: string;
  } | null;
  teamIds: number[];
  teamNames: string[];
  active: boolean | null;
  passwordSet: boolean | null;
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
  sort?: 'username' | 'email' | 'fullName' | 'role' | 'department' | 'active';
  direction?: 'asc' | 'desc';
}
