import { AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  MAX_USER_ADDRESSES,
  type AddressInput,
  type ProfileUpdateInput,
} from "@/lib/validations/account";
import type {
  AccountAddress,
  AccountProfile,
  AccountSummary,
} from "@/types/account";

function emptyToNull(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function toAccountProfile(user: {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
}): AccountProfile {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
  };
}

function toAccountAddress(address: {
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
}): AccountAddress {
  return {
    id: address.id,
    label: address.label,
    recipientName: address.recipientName,
    phone: address.phone,
    street: address.street,
    city: address.city,
    region: address.region,
    postalCode: address.postalCode,
    country: address.country,
    isDefault: address.isDefault,
  };
}

export async function getAccountSummary(userId: string): Promise<AccountSummary | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  const [ordersCount, addressesCount, favoritesCount, defaultAddress] =
    await Promise.all([
      prisma.order.count({ where: { userId } }),
      prisma.userAddress.count({ where: { userId } }),
      prisma.favorite.count({ where: { userId } }),
      prisma.userAddress.findFirst({
        where: { userId, isDefault: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

  return {
    user: toAccountProfile(user),
    ordersCount,
    addressesCount,
    favoritesCount,
    defaultAddress: defaultAddress ? toAccountAddress(defaultAddress) : null,
  };
}

export async function updateAccountProfile(
  userId: string,
  input: ProfileUpdateInput,
): Promise<AccountProfile> {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      phone: emptyToNull(input.phone),
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
    },
  });

  return toAccountProfile(user);
}

export async function listAccountAddresses(userId: string): Promise<AccountAddress[]> {
  const addresses = await prisma.userAddress.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  return addresses.map(toAccountAddress);
}

async function setDefaultAddress(userId: string, addressId: string) {
  await prisma.$transaction([
    prisma.userAddress.updateMany({
      where: { userId },
      data: { isDefault: false },
    }),
    prisma.userAddress.update({
      where: { id: addressId },
      data: { isDefault: true },
    }),
  ]);
}

export async function createAccountAddress(userId: string, input: AddressInput) {
  const count = await prisma.userAddress.count({ where: { userId } });

  if (count >= MAX_USER_ADDRESSES) {
    throw new AuthError(
      `Solo puedes guardar ${MAX_USER_ADDRESSES} direcciones. Elimina una para agregar otra.`,
      409,
    );
  }

  const makeDefault = input.isDefault || count === 0;

  const address = await prisma.userAddress.create({
    data: {
      userId,
      label: input.label,
      recipientName: input.recipientName,
      phone: emptyToNull(input.phone),
      street: input.street,
      city: input.city,
      region: input.region,
      postalCode: emptyToNull(input.postalCode),
      country: input.country || "Colombia",
      isDefault: makeDefault,
    },
  });

  if (makeDefault) {
    await setDefaultAddress(userId, address.id);
  }

  return toAccountAddress({ ...address, isDefault: makeDefault });
}

export async function updateAccountAddress(
  userId: string,
  addressId: string,
  input: AddressInput,
) {
  const existing = await prisma.userAddress.findFirst({
    where: { id: addressId, userId },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  const address = await prisma.userAddress.update({
    where: { id: addressId },
    data: {
      label: input.label,
      recipientName: input.recipientName,
      phone: emptyToNull(input.phone),
      street: input.street,
      city: input.city,
      region: input.region,
      postalCode: emptyToNull(input.postalCode),
      country: input.country || "Colombia",
    },
  });

  if (input.isDefault) {
    await setDefaultAddress(userId, address.id);
    return toAccountAddress({ ...address, isDefault: true });
  }

  return toAccountAddress(address);
}

export async function deleteAccountAddress(userId: string, addressId: string) {
  const existing = await prisma.userAddress.findFirst({
    where: { id: addressId, userId },
  });

  if (!existing) {
    return { status: "not_found" as const };
  }

  await prisma.userAddress.delete({ where: { id: addressId } });

  if (existing.isDefault) {
    const nextDefault = await prisma.userAddress.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });

    if (nextDefault) {
      await prisma.userAddress.update({
        where: { id: nextDefault.id },
        data: { isDefault: true },
      });
    }
  }

  return { status: "deleted" as const };
}
