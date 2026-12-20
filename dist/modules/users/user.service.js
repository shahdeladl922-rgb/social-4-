"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_repository_1 = require("../../DB/repository/user.repository");
const success_response_1 = require("../../common/utils/success.response");
const encrypt_1 = require("../../common/security/encrypt");
const mongoose_1 = __importDefault(require("mongoose"));
const globalErrorHandling_1 = require("../../common/utils/globalErrorHandling");
class UserService {
    _userRepo = new user_repository_1.userRepository();
    constructor() { }
    //=========================getProfile============================//
    getProfile = async (req, res, next) => {
        const user = req.user;
        if (!user)
            throw new globalErrorHandling_1.AppError("user not found");
        const { password, ...profile } = user.toObject();
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Done",
            data: profile
        });
    };
    //=========================updateProfile============================//
    updateProfile = async (req, res, next) => {
        const user = req.user;
        if (!user)
            throw new globalErrorHandling_1.AppError("user not found");
        const { fName, lName, username, bio, profileImage, coverImage, isPrivate, phone } = req.body;
        let updateQuery = {};
        if (fName !== undefined) {
            updateQuery.fName = fName;
        }
        if (lName !== undefined) {
            updateQuery.lName = lName;
        }
        if (username !== undefined) {
            updateQuery.username = username;
        }
        if (bio !== undefined) {
            updateQuery.bio = bio;
        }
        if (profileImage !== undefined) {
            updateQuery.profileImage = profileImage;
        }
        if (coverImage !== undefined) {
            updateQuery.coverImage = coverImage;
        }
        if (isPrivate !== undefined) {
            updateQuery.isPrivate = isPrivate;
        }
        if (phone !== undefined) {
            updateQuery.phone = (0, encrypt_1.Encrypt)(phone);
        }
        let updateUser = await this._userRepo.findByIdAndUpdate({
            id: user._id,
            update: updateQuery
        });
        if (!updateUser)
            throw new globalErrorHandling_1.AppError("user not found");
        const { password, ...profile } = updateUser.toObject();
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "Done",
            data: profile
        });
    };
    //=========================follow============================//
    follow = async (req, res, next) => {
        const userId = req.params.userId;
        const user = req.user;
        if (!user)
            throw new globalErrorHandling_1.AppError("user not found");
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            throw new globalErrorHandling_1.AppError("Invalid user id");
        }
        if (user._id.toString() === userId) {
            throw new globalErrorHandling_1.AppError("You cannot follow yourself");
        }
        const targetUser = await this._userRepo.findById(new mongoose_1.default.Types.ObjectId(userId));
        if (!targetUser) {
            throw new globalErrorHandling_1.AppError("User not found");
        }
        const existingFollow = user.follow?.find((item) => item.userId.toString() === userId);
        if (existingFollow?.status === "follow") {
            throw new globalErrorHandling_1.AppError("You are already following this user");
        }
        if (existingFollow) {
            existingFollow.status = "follow";
        }
        else {
            user.follow = user.follow || [];
            user.follow.push({
                userId: new mongoose_1.default.Types.ObjectId(userId),
                status: "follow",
            });
        }
        await user.save();
        return (0, success_response_1.success_response)({
            res,
            message: "User followed successfully"
        });
    };
    //=========================unFollow============================//
    unFollow = async (req, res, next) => {
        const userId = req.params.userId;
        const user = req.user;
        if (!user)
            throw new globalErrorHandling_1.AppError("user not found");
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            throw new Error("Invalid user id");
        }
        const existingFollow = user.follow?.find((item) => item.userId.toString() === userId);
        if (!existingFollow || existingFollow?.status === "unfollow") {
            throw new globalErrorHandling_1.AppError("You are not following this user");
        }
        existingFollow.status = "unfollow";
        await user.save();
        return (0, success_response_1.success_response)({
            res,
            message: "User unfollowed successfully"
        });
    };
    //=========================search============================//
    search = async (req, res, next) => {
        const { search } = req.query;
        if (!search || typeof search !== "string")
            throw new globalErrorHandling_1.AppError("search is required");
        const users = await this._userRepo.find({
            filter: {
                $or: [
                    { fName: { $regex: search, $options: "i" } },
                    { lNameName: { $regex: search, $options: "i" } },
                    { username: { $regex: search, $options: "i" } },
                ]
            }
        });
        (0, success_response_1.success_response)({
            res,
            message: "done",
            data: { users }
        });
    };
    //=========================private||public============================//
    changePrivacy = async (req, res, next) => {
        const user = req.user;
        if (!user)
            throw new globalErrorHandling_1.AppError("user not found");
        user.isPrivate = !user.isPrivate;
        await user.save();
        (0, success_response_1.success_response)({
            res,
            message: "done",
            data: { isPrivate: user.isPrivate }
        });
    };
}
exports.default = new UserService();
