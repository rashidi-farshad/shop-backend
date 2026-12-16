import * as addressesRepository from "./addresses.repository.js";
import { transaction } from "../../database/transaction.js";
import { AppError } from "../../errors/AppError.js";

export const listMyAddresses = async (userId) =>
  addressesRepository.findAllByUserId(userId);

export const getMyAddress = async (userId, addressId) => {
  const address = await addressesRepository.findById(addressId, userId);
  if (!address) throw new AppError("Address not found.", 404);
  return address;
};

export const createAddress = async (userId, data) => {
  return transaction(async (db) => {
    await addressesRepository.lockUserForAddressWrite(userId, db);
    const existing = await addressesRepository.findAllByUserId(userId, db);
    const shouldBeDefault = data.isDefault === true || existing.length === 0;

    if (shouldBeDefault) {
      await addressesRepository.clearDefault(userId, db);
    }
    return addressesRepository.create(
      userId,
      { ...data, isDefault: shouldBeDefault },
      db,
    );
  });
};

export const updateAddress = async (userId, addressId, data) => {
  const address = await addressesRepository.update(addressId, userId, data);
  if (!address) throw new AppError("Address not found.", 404);
  return address;
};

export const deleteAddress = async (userId, addressId) =>
  transaction(async (db) => {
    await addressesRepository.lockUserForAddressWrite(userId, db);
    const address = await addressesRepository.findById(addressId, userId, db);
    if (!address) throw new AppError("Address not found.", 404);

    await addressesRepository.deleteById(addressId, userId, db);

    if (address.is_default) {
      const remaining = await addressesRepository.findAllByUserId(userId, db);
      if (remaining.length > 0) {
        await addressesRepository.setDefault(remaining[0].id, userId, db);
      }
    }

    return { id: Number(addressId) };
  });

export const makeDefaultAddress = async (userId, addressId) =>
  transaction(async (db) => {
    await addressesRepository.lockUserForAddressWrite(userId, db);
    const exists = await addressesRepository.exists(addressId, userId, db);
    if (!exists) throw new AppError("Address not found.", 404);

    await addressesRepository.clearDefault(userId, db);
    return addressesRepository.setDefault(addressId, userId, db);
  });
