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
const node_crypto_1 = require("node:crypto");
const success_response_1 = require("../../common/utils/success.response");
const notification_service_1 = __importDefault(require("../../common/service/notification.service"));
const notification_service_2 = __importDefault(require("../notification/notification.service"));
const post_enum_1 = require("../../common/enum/post.enum");
const comment_repository_1 = require("../../DB/repository/comment.repository");
const post_repository_1 = require("../../DB/repository/post.repository");
const post_availability_1 = require("../../common/utils/post.availability");
const client = new google_auth_library_1.OAuth2Client();
class CommentService {
    _userRepo = new user_repository_1.userRepository();
    _postRepo = new post_repository_1.postRepository();
    _commentRepo = new comment_repository_1.commentRepository();
    s3Service = new s3_service_1.S3Service();
    constructor() { }
    //=========================create ============================//
    createComment = async (req, res, next) => {
        const { content, tags, postId } = req.body;
        const post = await this._postRepo.findOne({
            filter: {
                _id: new mongoose_1.Types.ObjectId(postId),
                $or: [...(0, post_availability_1.postAvailability)(req)],
                allowComment: post_enum_1.AllowEnum.allow,
            },
        });
        if (!post)
            throw new globalErrorHandling_1.AppError("post not found or you can not comment on this post ", 404);
        let fcmTokens = [];
        let mentions = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    _id: { $in: tags.map((id) => new mongoose_1.Types.ObjectId(id)) },
                },
            });
            if (users.length != tags.length) {
                throw new globalErrorHandling_1.AppError("some of id tags not found");
            }
            for (const user of users) {
                if (user._id.toString() == req.user._id.toString())
                    throw new globalErrorHandling_1.AppError("you can not tag your self");
                mentions.push(user._id);
                const tokens = await connectionRadis_1.default.getFCMs(user._id);
                fcmTokens.push(...tokens);
            }
        }
        const folderId = (0, node_crypto_1.randomUUID)();
        let urls = [];
        if (req.files?.length) {
            urls = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${post.folderId}/comments/${folderId}`,
            }));
        }
        const comment = await this._commentRepo.create({
            content,
            attachments: urls,
            createdBy: req.user._id,
            tags: mentions,
            folderId,
            postId: post._id,
        });
        if (!comment) {
            await this.s3Service.deleteFiles(urls);
            throw new globalErrorHandling_1.AppError("fail to create", 500);
        }
        await notification_service_2.default.createNotification({
            senderId: req.user._id,
            recipientId: post.createdBy,
            commentId: comment._id,
        });
        if (fcmTokens.length) {
            await notification_service_1.default.sendNotification({
                tokens: fcmTokens,
                data: {
                    title: "you have new tag on comment",
                    body: "new mention",
                },
            });
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 201,
            data: comment,
        });
    };
    //=========================reply comment ============================//
    createReplyComment = async (req, res, next) => {
        const { content, tags, postId } = req.body;
        const { commentId } = req.params;
        const comment = await this._commentRepo.findOne({
            filter: {
                _id: new mongoose_1.Types.ObjectId(commentId),
            },
            options: {
                populate: [
                    {
                        path: "postId",
                        match: {
                            _id: new mongoose_1.Types.ObjectId(postId),
                            $or: [...(0, post_availability_1.postAvailability)(req)],
                            allowComment: post_enum_1.AllowEnum.allow,
                        },
                    },
                ],
            },
        });
        if (!comment?.postId)
            throw new globalErrorHandling_1.AppError("comment not found or invalid post ", 404);
        let fcmTokens = [];
        let mentions = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    _id: { $in: tags.map((id) => new mongoose_1.Types.ObjectId(id)) },
                },
            });
            if (users.length != tags.length) {
                throw new globalErrorHandling_1.AppError("some of id tags not found");
            }
            for (const user of users) {
                if (user._id.toString() == req.user._id.toString())
                    throw new globalErrorHandling_1.AppError("you can not tag your self");
                mentions.push(user._id);
                const tokens = await connectionRadis_1.default.getFCMs(user._id);
                fcmTokens.push(...tokens);
            }
        }
        const folderId = (0, node_crypto_1.randomUUID)();
        let urls = [];
        if (req.files?.length) {
            urls = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${comment.postId.folderId}/comments/${folderId}`,
            }));
        }
        const Comment = await this._commentRepo.create({
            content,
            attachments: urls,
            createdBy: req.user._id,
            tags: mentions,
            folderId,
            postId: comment.postId,
            commentId: comment._id,
        });
        if (!Comment) {
            await this.s3Service.deleteFiles(urls);
            throw new globalErrorHandling_1.AppError("fail to create", 500);
        }
        if (fcmTokens.length) {
            await notification_service_1.default.sendNotification({
                tokens: fcmTokens,
                data: {
                    title: "you have new tag on comment",
                    body: "new mention",
                },
            });
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 201,
            data: Comment,
        });
    };
    //=========================getPostComments ============================//
    getPostComments = async (req, res, next) => {
        const { postId } = req.params;
        const comments = await this._commentRepo.find({
            filter: {
                postId: new mongoose_1.Types.ObjectId(postId),
                commentId: { $exists: false },
            },
            options: {
                populate: [
                    {
                        path: "createdBy",
                    },
                    {
                        path: "tags",
                    },
                ],
            },
        });
        for (const comment of comments) {
            const replies = await this._commentRepo.find({
                filter: {
                    commentId: comment._id,
                },
                options: {
                    populate: [
                        {
                            path: "createdBy",
                        },
                        {
                            path: "tags",
                        },
                    ],
                },
            });
            comment.replies = replies;
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            data: comments,
        });
    };
    //=========================getSingleComment ============================//
    getSingleComment = async (req, res, next) => {
        const { commentId } = req.params;
        const comment = await this._commentRepo.findOne({
            filter: {
                _id: new mongoose_1.Types.ObjectId(commentId),
            },
            options: {
                populate: [
                    {
                        path: "createdBy",
                    },
                    {
                        path: "tags",
                    },
                ],
            },
        });
        if (!comment)
            throw new globalErrorHandling_1.AppError("comment not found", 404);
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            data: comment,
        });
    };
    //=========================updateComment ============================//
    updateComment = async (req, res, next) => {
        let { content, tags, removeTags, removeFiles } = req.body;
        const { commentId } = req.params;
        const comment = await this._commentRepo.findOne({
            filter: {
                _id: new mongoose_1.Types.ObjectId(commentId),
                createdBy: req.user._id,
            },
        });
        if (!comment)
            throw new globalErrorHandling_1.AppError("comment not found or notAuthorized", 404);
        if (removeFiles?.length) {
            const uniqueFiles = new Set(removeFiles);
            if (uniqueFiles.size !== removeFiles.length) {
                throw new globalErrorHandling_1.AppError("Duplicate files");
            }
            for (const file of removeFiles) {
                if (!comment.attachments.includes(file)) {
                    throw new globalErrorHandling_1.AppError("file not found");
                }
            }
            await this.s3Service.deleteFiles(removeFiles);
            comment.attachments = comment.attachments.filter((file) => !removeFiles.includes(file));
        }
        let userTags = new Set(comment.tags?.map((id) => id.toString()) || []);
        if (removeTags?.length) {
            for (const id of removeTags) {
                userTags.delete(id);
            }
        }
        let fcmTokens = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    _id: { $in: tags.map((id) => new mongoose_1.Types.ObjectId(id)) },
                },
            });
            if (users.length != tags.length) {
                throw new globalErrorHandling_1.AppError("some of id tags not found");
            }
            for (const user of users) {
                if (user._id.toString() == req.user._id.toString())
                    throw new globalErrorHandling_1.AppError("you can not tag your self");
                userTags.add(user._id.toString());
                const tokens = await connectionRadis_1.default.getFCMs(user._id);
                fcmTokens.push(...tokens);
            }
        }
        comment.tags = [...userTags].map((id) => new mongoose_1.Types.ObjectId(id));
        if (req.files?.length) {
            const post = await this._postRepo.findOne({
                filter: {
                    _id: comment.postId,
                },
            });
            if (!post)
                throw new globalErrorHandling_1.AppError("post not found", 404);
            const urls = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${post.folderId}/comments/${comment.folderId}`,
            }));
            comment.attachments.push(...urls);
        }
        if (content !== undefined) {
            comment.content = content;
        }
        await comment.save();
        if (fcmTokens.length) {
            await notification_service_1.default.sendNotification({
                tokens: fcmTokens,
                data: {
                    title: "you have new tag on comment",
                    body: "new mention",
                },
            });
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            data: comment,
        });
    };
    //=========================deleteComment ============================//
    deleteComment = async (req, res, next) => {
        const { commentId } = req.params;
        const comment = await this._commentRepo.findOne({
            filter: {
                _id: new mongoose_1.Types.ObjectId(commentId),
            },
        });
        if (!comment)
            throw new globalErrorHandling_1.AppError("comment not found", 404);
        const post = await this._postRepo.findOne({
            filter: {
                _id: comment.postId,
            },
        });
        if (comment.createdBy.toString() != req.user._id.toString() &&
            post?.createdBy.toString() != req.user._id.toString())
            throw new globalErrorHandling_1.AppError("comment not found or notAuthorized", 404);
        let commentIds = [comment._id];
        let parentIds = [comment._id];
        while (parentIds.length) {
            const replies = await this._commentRepo.find({
                filter: {
                    commentId: { $in: parentIds },
                },
            });
            parentIds = replies.map((reply) => reply._id);
            commentIds.push(...parentIds);
        }
        await notification_service_2.default.deleteNotificationsByCommentIds({
            commentIds,
        });
        const comments = await this._commentRepo.find({
            filter: {
                _id: { $in: commentIds },
            },
        });
        let urls = [];
        for (const item of comments) {
            urls.push(...item.attachments);
        }
        await this._commentRepo.deleteMany({
            filter: {
                _id: { $in: commentIds },
            },
        });
        if (urls.length) {
            await this.s3Service.deleteFiles(urls);
        }
        (0, success_response_1.success_response)({
            res,
            statusCode: 200,
            message: "comment deleted successfully",
        });
    };
}
exports.default = new CommentService();
