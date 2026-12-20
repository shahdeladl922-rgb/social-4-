"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const google_auth_library_1 = require("google-auth-library");
const user_repository_1 = require("../../DB/repository/user.repository");
const s3_service_1 = require("../../common/service/s3.service");
const mongoose_1 = require("mongoose");
const globalErrorHandling_1 = require("../../common/utils/globalErrorHandling");
const connectionRadis_1 = __importDefault(require("../../DB/connectionRadis"));
const post_repository_1 = require("../../DB/repository/post.repository");
const node_crypto_1 = require("node:crypto");
const success_response_1 = require("../../common/utils/success.response");
const notification_service_1 = __importDefault(require("../../common/service/notification.service"));
const post_enum_1 = require("../../common/enum/post.enum");
const client = new google_auth_library_1.OAuth2Client();
class PostService {
    _userRepo = new user_repository_1.userRepository();
    _postRepo = new post_repository_1.postRepository();
    s3Service = new s3_service_1.S3Service();
    constructor() { }
    //=========================test ============================//
    createPost = async (req, res, next) => {
        const { content, allowComment, availability, tags } = req.body;
        let fcmTokens = [];
        let mentions = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    id: { $in: tags },
                },
            });
            if (users.length != tags.length) {
                throw new globalErrorHandling_1.AppError("some of id tags not found");
            }
            for (const user of users) {
                if (user._id.toString() == req.user._id.toString())
                    throw new globalErrorHandling_1.AppError("you can not tag your self");
                const tokens = await connectionRadis_1.default.getFCMs(user._id);
                fcmTokens.push(...tokens);
                mentions.push(user._id);
            }
        }
        const folderId = (0, node_crypto_1.randomUUID)();
        let keys = [];
        if (req.files?.length) {
            keys = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${folderId}`,
            }));
        }
        const post = await this._postRepo.create({
            content,
            attachments: keys,
            allowComment,
            createdBy: req.user._id,
            tags: mentions,
            folderId,
            availability,
        });
        if (!post) {
            await this.s3Service.deleteFiles(keys);
            throw new globalErrorHandling_1.AppError("fail to create post");
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 2001,
            data: post,
        });
    };
    //========================= update ============================//
    updatePost = async (req, res, next) => {
        let { content, allowComment, availability, tags, removeTags, removeFiles } = req.body;
        const { postId } = req.params;
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
                createdBy: req.user._id,
            },
        });
        if (!post) {
            throw new globalErrorHandling_1.AppError("post not found or notAuthorized", 400);
        }
        if (removeFiles?.length) {
            const validFiles = removeFiles.filter((file) => {
                return !post.attachments.includes(file);
            });
            if (validFiles.length)
                throw new globalErrorHandling_1.AppError("some of key not exist");
            await this.s3Service.deleteFiles(removeFiles);
            post.attachments = post.attachments.filter((key) => {
                return !removeFiles.includes(key);
            });
        }
        const updatedTags = new Set(post.tags?.map((id) => id.toString()));
        removeTags?.forEach((element) => {
            updatedTags.delete(element);
        });
        let fcmTokens = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    _id: { $in: tags.map((id) => new mongoose_1.Types.ObjectId(id)) },
                },
            });
            if (users.length !== tags.length) {
                throw new globalErrorHandling_1.AppError("some of tag id not exist");
            }
            for (const user of users) {
                if (req.user._id.toString() == user._id.toString()) {
                    throw new globalErrorHandling_1.AppError("you can not tag yourself");
                }
                updatedTags.add(user._id.toString());
                const tokens = await connectionRadis_1.default.getFCMs(user._id);
                fcmTokens.push(...tokens);
            }
        }
        post.tags = [...updatedTags].map((id) => mongoose_1.Types.ObjectId.createFromHexString(id));
        if (req.files?.length) {
            let urls = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${post.folderId}`,
            }));
            post.attachments.push(...urls);
        }
        if (availability != undefined)
            post.availability = availability;
        if (allowComment != undefined)
            post.allowComment = allowComment;
        if (content != undefined)
            post.content = content;
        if (fcmTokens.length) {
            await notification_service_1.default.sendNotification({
                tokens: fcmTokens,
                data: {
                    title: "you have new tag on post",
                    body: "new mention",
                },
            });
        }
        await post.save();
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            data: post,
        });
    };
    //========================= getPosts ============================//
    getPosts = async (req, res, next) => {
        // const posts = await this._postRepo.find({
        //     filter:{
        //         $or:[{availability:AvailabilityEnum.public},
        //             {availability:AvailabilityEnum.onlyMe,createdBy:req.user._id},
        //             {availability:AvailabilityEnum.friends,createdBy:{$in:[...(req.user.friends||[]),req.user._id]}},
        //             {tags:{$in:[req.user._id]}}
        //         ]
        //     }
        // })
        let { page = 1, limit = 2 } = req.query;
        const { data, meta } = await this._postRepo.paginate({
            limit,
            page,
            search: {
                $or: [
                    { availability: post_enum_1.AvailabilityEnum.public },
                    { availability: post_enum_1.AvailabilityEnum.onlyMe, createdBy: req.user._id },
                    {
                        availability: post_enum_1.AvailabilityEnum.friends,
                        createdBy: { $in: [...(req.user.friends || []), req.user._id] },
                    },
                    { tags: { $in: [req.user._id] } },
                ],
            },
        });
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            data,
        });
    };
    //========================= likes post ============================//
    likePost = async (req, res, next) => {
        const { postId } = req.params;
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
            },
        });
        if (!post)
            throw new globalErrorHandling_1.AppError("post not found", 404);
        const isLike = post.likes?.some((id) => id.toString() == req.user._id.toString());
        const updateQuery = isLike
            ? { $pull: { likes: req.user._id } }
            : { $addToSet: { likes: req.user._id } };
        const data = await this._postRepo.findOneAndUpdate({
            filter: { _id: postId },
            update: updateQuery,
        });
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: isLike ? "unlike" : "like",
        });
    };
    //========================= getSinglePost ============================//
    getSinglePost = async (req, res, next) => {
        const { postId } = req.params;
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
                $or: [
                    { availability: post_enum_1.AvailabilityEnum.public },
                    {
                        availability: post_enum_1.AvailabilityEnum.onlyMe,
                        createdBy: req.user._id,
                    },
                    {
                        availability: post_enum_1.AvailabilityEnum.friends,
                        createdBy: {
                            $in: [...(req.user.friends || []), req.user._id],
                        },
                    },
                    {
                        tags: { $in: [req.user._id] },
                    },
                ],
            },
        });
        if (!post) {
            throw new globalErrorHandling_1.AppError("post not found", 404);
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            data: post,
        });
    };
    //========================= deletePost ============================//
    deletePost = async (req, res, next) => {
        const { postId } = req.params;
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
                createdBy: req.user._id,
            },
        });
        if (!post) {
            throw new globalErrorHandling_1.AppError("post not found or notAuthorized", 404);
        }
        await this._postRepo.deleteMany({
            filter: {
                _id: postId,
                createdBy: req.user._id,
            },
        });
        await this.s3Service.deleteFiles(post.attachments);
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "post deleted successfully",
        });
    };
}
exports.default = new PostService();
