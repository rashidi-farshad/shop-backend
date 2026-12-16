import * as usersRepository from "./users.repository.js";
import { AppError } from "../../errors/AppError.js";

export const getMyProfile = async (userId) => {
  const user = await usersRepository.findById(userId);
  if (!user) throw new AppError("User not found.", 404);
  return user;
};

export const updateMyProfile = async (userId, data) => {
  const user = await usersRepository.updateProfile(userId, data);
  if (!user) throw new AppError("User not found.", 404);
  return user;
};
