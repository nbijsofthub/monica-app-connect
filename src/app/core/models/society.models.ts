export type FlatType = '1 BHK' | '2 BHK';
export type VehicleType = '2W' | '4W';
export type UserRole = 'admin' | 'member';

export interface Phase {
  id: string;
  name: string;
}

export interface Wing {
  id: string;
  phaseId: string;
  name: string;
  totalFloors: number;
}

export interface Vehicle {
  id: string;
  type: VehicleType;
  vehicleNumber: string;
  name?: string;
  photoDataUrl?: string;
}

export interface Flat {
  id: string;
  phaseId: string;
  wingId: string;
  floorNumber: number;
  flatNo: string;
  flatType: FlatType;
  ownerName: string;
  ownerPhone: string;
  ownerGender?: string;
  isOwnerLiving: boolean;
  tenantName: string;
  tenantPhone: string;
  tenantGender?: string;
  vehicles: Vehicle[];
}

export interface SocietyData {
  societyName: string;
  phases: Phase[];
  wings: Wing[];
  flats: Flat[];
  memberAccounts: MemberAccount[];
  residentColors: ResidentColors;
  notifications: AppNotification[];
}

export interface AuthUser {
  username: string;
  role: UserRole;
  mustChangePassword?: boolean;
  flatId?: string;
  residentName?: string;
  displayName?: string;
  phone?: string;
}

export interface MemberAccount {
  id: string;
  flatId: string;
  residentType: 'Owner' | 'Tenant';
  residentName: string;
  phone: string;
  username: string;
  active: boolean;
  mustChangePassword?: boolean;
}

export interface ResidentColors {
  owner: string;
  tenant: string;
}

export interface AppNotification {
  id: string;
  targetUsername: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}
