import { NextFunction, Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import { userRepository } from "../../DB/repository/user.repository";
import { S3Service } from "../../common/service/s3.service";
import { Types } from "mongoose";
import { AppError } from "../../common/utils/globalErrorHandling";
import RedisService from "../../DB/connectionRadis";
import { randomUUID } from "node:crypto";
import { success_response } from "../../common/utils/success.response";
import firebaseNotificationService from "../../common/service/notification.service";
import notificationService from "../notification/notification.service";
import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum";
import { commentRepository } from "../../DB/repository/comment.repository";
import { postRepository } from "../../DB/repository/post.repository";
import { postAvailability } from "../../common/utils/post.availability";

const client = new OAuth2Client();

class CommentService {
  private readonly _userRepo = new userRepository();
  private readonly _postRepo = new postRepository();
  private readonly _commentRepo = new commentRepository();
  private readonly s3Service = new S3Service();

  constructor() {}

  //=========================create ============================//
  createComment = async (req: Request, res: Response, next: NextFunction) => {
    const { content, tags, postId } = req.body;

    const post = await this._postRepo.findOne({
      filter: {
        _id: new Types.ObjectId(postId),
        $or: [...postAvailability(req)],
        allowComment: AllowEnum.allow,
      },
    });

    if (!post)
      throw new AppError(
        "post not found or you can not comment on this post ",
        404,
      );

    let fcmTokens: string[] = [];
    let mentions: Types.ObjectId[] = [];

    if (tags?.length) {
      const users = await this._userRepo.find({
        filter: {
          _id: { $in: tags.map((id: string) => new Types.ObjectId(id)) },
        },
      });

      if (users.length != tags.length) {
        throw new AppError("some of id tags not found");
      }

      for (const user of users) {
        if (user._id.toString() == req.user._id.toString())
          throw new AppError("you can not tag your self");
        mentions.push(user._id);
        const tokens = await RedisService.getFCMs(user._id);
        fcmTokens.push(...tokens);
      }
    }

    const folderId = randomUUID();
    let urls: string[] = [];
    if (req.files?.length) {
      urls = (await this.s3Service.uploadFiles({
        files: req.files as Express.Multer.File[],
        path: `users/${req.user._id}/posts/${post.folderId}/comments/${folderId}`,
      })) as string[];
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
      throw new AppError("fail to create", 500);
    }

    await notificationService.createNotification({
      senderId: req.user._id,
      recipientId: post.createdBy,
      commentId: comment._id,
    });

    if (fcmTokens.length) {
      await firebaseNotificationService.sendNotification({
        tokens: fcmTokens,
        data: {
          title: "you have new tag on comment",
          body: "new mention",
        },
      });
    }

    success_response({
      res,
      statusCode: 201,
      data: comment,
    });
  };

  //=========================reply comment ============================//
  createReplyComment = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    const { content, tags, postId } = req.body;

    const { commentId } = req.params as { commentId: string };

    const comment = await this._commentRepo.findOne({
      filter: {
        _id: new Types.ObjectId(commentId),
      },
      options: {
        populate: [
          {
            path: "postId",
            match: {
              _id: new Types.ObjectId(postId),
              $or: [...postAvailability(req)],
              allowComment: AllowEnum.allow,
            },
          },
        ],
      },
    });

    if (!comment?.postId)
      throw new AppError("comment not found or invalid post ", 404);

    let fcmTokens: string[] = [];
    let mentions: Types.ObjectId[] = [];

    if (tags?.length) {
      const users = await this._userRepo.find({
        filter: {
          _id: { $in: tags.map((id: string) => new Types.ObjectId(id)) },
        },
      });

      if (users.length != tags.length) {
        throw new AppError("some of id tags not found");
      }

      for (const user of users) {
        if (user._id.toString() == req.user._id.toString())
          throw new AppError("you can not tag your self");
        mentions.push(user._id);
        const tokens = await RedisService.getFCMs(user._id);
        fcmTokens.push(...tokens);
      }
    }

    const folderId = randomUUID();
    let urls: string[] = [];
    if (req.files?.length) {
      urls = (await this.s3Service.uploadFiles({
        files: req.files as Express.Multer.File[],
        path: `users/${req.user._id}/posts/${(comment.postId as any).folderId}/comments/${folderId}`,
      })) as string[];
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
      throw new AppError("fail to create", 500);
    }

    if (fcmTokens.length) {
      await firebaseNotificationService.sendNotification({
        tokens: fcmTokens,
        data: {
          title: "you have new tag on comment",
          body: "new mention",
        },
      });
    }

    success_response({
      res,
      statusCode: 201,
      data: Comment,
    });
  };

  //=========================getPostComments ============================//
  getPostComments = async (req: Request, res: Response, next: NextFunction) => {
    const { postId } = req.params as { postId: string };

    const comments = await this._commentRepo.find({
      filter: {
        postId: new Types.ObjectId(postId),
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

      (comment as any).replies = replies;
    }
    success_response({
      res,
      statusCode: 200,
      data: comments,
    });
  };

  //=========================getSingleComment ============================//
  getSingleComment = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    const { commentId } = req.params as { commentId: string };

    const comment = await this._commentRepo.findOne({
      filter: {
        _id: new Types.ObjectId(commentId),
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

    if (!comment) throw new AppError("comment not found", 404);

    success_response({
      res,
      statusCode: 200,
      data: comment,
    });
  };

  //=========================updateComment ============================//
  updateComment = async (req: Request, res: Response, next: NextFunction) => {
    let { content, tags, removeTags, removeFiles } = req.body;

    const { commentId } = req.params as { commentId: string };

    const comment = await this._commentRepo.findOne({
      filter: {
        _id: new Types.ObjectId(commentId),
        createdBy: req.user._id,
      },
    });

    if (!comment) throw new AppError("comment not found or notAuthorized", 404);

    if (removeFiles?.length) {
      const uniqueFiles = new Set(removeFiles);

      if (uniqueFiles.size !== removeFiles.length) {
        throw new AppError("Duplicate files");
      }

      for (const file of removeFiles) {
        if (!comment.attachments.includes(file)) {
          throw new AppError("file not found");
        }
      }

      await this.s3Service.deleteFiles(removeFiles);

      comment.attachments = comment.attachments.filter(
        (file) => !removeFiles.includes(file),
      );
    }

    let userTags = new Set(comment.tags?.map((id) => id.toString()) || []);

    if (removeTags?.length) {
      for (const id of removeTags) {
        userTags.delete(id);
      }
    }

    let fcmTokens: string[] = [];

    if (tags?.length) {
      const users = await this._userRepo.find({
        filter: {
          _id: { $in: tags.map((id: string) => new Types.ObjectId(id)) },
        },
      });

      if (users.length != tags.length) {
        throw new AppError("some of id tags not found");
      }

      for (const user of users) {
        if (user._id.toString() == req.user._id.toString())
          throw new AppError("you can not tag your self");

        userTags.add(user._id.toString());

        const tokens = await RedisService.getFCMs(user._id);
        fcmTokens.push(...tokens);
      }
    }

    comment.tags = [...userTags].map((id) => new Types.ObjectId(id));

    if (req.files?.length) {
      const post = await this._postRepo.findOne({
        filter: {
          _id: comment.postId,
        },
      });

      if (!post) throw new AppError("post not found", 404);

      const urls = (await this.s3Service.uploadFiles({
        files: req.files as Express.Multer.File[],
        path: `users/${req.user._id}/posts/${post.folderId}/comments/${comment.folderId}`,
      })) as string[];

      comment.attachments.push(...urls);
    }

    if (content !== undefined) {
      comment.content = content;
    }

    await comment.save();

    if (fcmTokens.length) {
      await firebaseNotificationService.sendNotification({
        tokens: fcmTokens,
        data: {
          title: "you have new tag on comment",
          body: "new mention",
        },
      });
    }

    success_response({
      res,
      statusCode: 200,
      data: comment,
    });
  };

  //=========================deleteComment ============================//
  deleteComment = async (req: Request, res: Response, next: NextFunction) => {
    const { commentId } = req.params as { commentId: string };

    const comment = await this._commentRepo.findOne({
      filter: {
        _id: new Types.ObjectId(commentId),
      },
    });

    if (!comment) throw new AppError("comment not found", 404);

    const post = await this._postRepo.findOne({
      filter: {
        _id: comment.postId,
      },
    });

    if (
      comment.createdBy.toString() != req.user._id.toString() &&
      post?.createdBy.toString() != req.user._id.toString()
    )
      throw new AppError("comment not found or notAuthorized", 404);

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

    await notificationService.deleteNotificationsByCommentIds({
      commentIds,
    });

    const comments = await this._commentRepo.find({
      filter: {
        _id: { $in: commentIds },
      },
    });

    let urls: string[] = [];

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

    success_response({
      res,
      statusCode: 200,
      message: "comment deleted successfully",
    });
  };
}

export default new CommentService();
