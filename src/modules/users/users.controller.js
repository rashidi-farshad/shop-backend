import * as usersService from "./users.service.js";
import { successResponse } from "../../shared/apiResponse.js";

const body = (req) => req.validated?.body ?? req.body;

export const getMyProfile = async (req, res) => {
  const user = await usersService.getMyProfile(req.user.id);
  return successResponse(res, user);
};

export const updateMyProfile = async (req, res) => {
  const user = await usersService.updateMyProfile(req.user.id, body(req));
  return successResponse(res, user);
};
