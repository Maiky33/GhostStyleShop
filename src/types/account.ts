export type AccountProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
};

export type AccountSummary = {
  user: AccountProfile;
  ordersCount: number;
  addressesCount: number;
  favoritesCount: number;
  defaultAddress: AccountAddress | null;
};

export type AccountAddress = {
  id: string;
  label: string;
  recipientName: string;
  phone: string | null;
  street: string;
  city: string;
  region: string;
  postalCode: string | null;
  country: string;
  isDefault: boolean;
};
