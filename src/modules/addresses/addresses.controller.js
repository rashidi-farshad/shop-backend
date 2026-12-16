import * as addressesService from "./addresses.service.js";
import { successResponse } from "../../shared/apiResponse.js";

const body = (req) => req.validated?.body ?? req.body;
const id = (req) => Number(req.params.addressId);

export const list = async (req, res) =>
  successResponse(res, await addressesService.listMyAddresses(req.user.id));

export const getOne = async (req, res) =>
  successResponse(
    res,
    await addressesService.getMyAddress(req.user.id, id(req)),
  );

export const create = async (req, res) =>
  successResponse(
    res,
    await addressesService.createAddress(req.user.id, body(req)),
    201,
  );

export const update = async (req, res, next) => {
  try {
    const address = await addressesService.updateAddress(
      req.user.id,
      Number(req.params.addressId),
      req.validated?.body ?? req.body,
    );

    return successResponse(res, address);
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res) =>
  successResponse(
    res,
    await addressesService.deleteAddress(req.user.id, id(req)),
  );

export const makeDefault = async (req, res) =>
  successResponse(
    res,
    await addressesService.makeDefaultAddress(req.user.id, id(req)),
  );
